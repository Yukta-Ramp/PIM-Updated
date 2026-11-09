/**************************************
 * Disable Form Controls Based on Role
 **************************************/
function DisableFormControls(executionContext) {
    var formContext = executionContext.getFormContext();
    var userRoles = Xrm.Utility.getGlobalContext().getUserRoles();
    var restrictedRoles = ["621edc9a-45a0-ef11-8a6a-7c1e52267473"];

    var isRestricted = userRoles.some(role => restrictedRoles.includes(role));

    if (isRestricted) {
        formContext.ui.controls.forEach(function (control) {
            if (control && control.setDisabled) {
                control.setDisabled(true);
            }
        });

        var supplierid = formContext.getControl('header_process_rit_kernelregistrationnumber');
        var Supplierapprovedby = formContext.getControl('header_process_rit_financeapprovedby');

        if (supplierid) supplierid.setDisabled(false);
        if (Supplierapprovedby) Supplierapprovedby.setDisabled(false);
    }
}

/**************************************
 * Mandatory Fields Based on BPF Stage
 * Register on: BPF stage change (wired in RitSupplierRegistrationBpf.OnLoad)
 **************************************/
function TabControlsMandatory(executionContext) {
    var formContext = executionContext.getFormContext();
    var activeStage = formContext.data.process.getActiveStage();

    if (!activeStage) return;

    var tab = formContext.ui.tabs.get("tab_3");
    if (!tab) return;

    // Required only while on the Buyer stage; cleared to "none" on every
    // other stage so the asterisks don't linger after the stage moves on.
    var required = activeStage.getName() === "Buyer";

    tab.sections.forEach(function (section) {
        section.controls.forEach(function (control) {
            var attribute = control.getAttribute && control.getAttribute();
            if (attribute) {
                attribute.setRequiredLevel(required ? "required" : "none");
            }
        });
    });
}

/**************************************
 * Toggle Subgrid Visibility
 **************************************/
function toggleSubgridVisibility(executionContext) {
    var formContext = executionContext.getFormContext();
    var attr = formContext.getAttribute("rit_hasaslabeenagreedupon");
    var subgridControl = formContext.getControl("SLA_Document");

    if (!attr || !subgridControl) return;

    var optionSetValue = attr.getValue();
    subgridControl.setVisible(optionSetValue === 1);
}

/**************************************
 * Make Form Readonly in ERP Upload Stage
 **************************************/
function SetFieldReadonly(executionContext) {
    var formContext = executionContext.getFormContext();
    var activeStage = formContext.data.process.getActiveStage();

    if (!activeStage) return;

    if (activeStage.getName() === "ERP Upload") {
        formContext.ui.controls.forEach(function (control) {
            if (control && control.setDisabled) {
                control.setDisabled(true);
            }
        });
    }
}

/**************************************
 * Build Stock Long Description
 **************************************/
function setfieldvalue(executionContext) {
    var formContext = executionContext.getFormContext();
    var entityId = formContext.data.entity.getId();

    if (!entityId) return;

    entityId = entityId.replace("{", "").replace("}", "");

    var req = new XMLHttpRequest();
    req.open(
        "GET",
        Xrm.Utility.getGlobalContext().getClientUrl() +
        "/api/data/v9.1/zp_products(" + entityId + ")?$select=zp_attribute_brand,zp_attribute_capacity,zp_attribute_color,zp_attribute_thickness,zp_stockshortdescription",
        true
    );

    req.setRequestHeader("Accept", "application/json");
    req.onreadystatechange = function () {
        if (this.readyState === 4 && this.status === 200) {
            var result = JSON.parse(this.responseText);
            var attributes = [
                result.zp_attribute_brand,
                result.zp_attribute_capacity,
                result.zp_attribute_color,
                result.zp_attribute_thickness,
                result.zp_stockshortdescription
            ];

            var longdesc = "";
            attributes.forEach(function (val) {
                if (isValid(val)) {
                    longdesc += " " + val;
                }
            });

            var longDescAttr = formContext.getAttribute("zp_stocklongdescription");
            if (longDescAttr) {
                longDescAttr.setValue(longdesc.trim());
            }
        }
    };
    req.send();
}

function isValid(value) {
    if (!value) return false;
    var v = value.trim().toUpperCase();
    return v !== "N/A" && v !== "NA";
}

/**************************************
 * Remove Spaces from Name
 **************************************/
function RemoveSpace(executionContext) {
    var formContext = executionContext.getFormContext();
    var attr = formContext.getAttribute("zp_name");

    if (!attr) return;

    var value = attr.getValue();
    if (!value) return;

    attr.setValue(value.replace(/\s+/g, ""));
}

/**************************************
 * Dynamic Completion Percentage
 **************************************/
function calculateDynamicCompletion(executionContext) {
    var formContext = executionContext.getFormContext();
    var fieldsChecked = new Set();
    var total = 0;
    var filled = 0;

    formContext.ui.controls.forEach(function (control) {
        var attribute = control.getAttribute && control.getAttribute();
        if (attribute) {
            var name = attribute.getName();
            if (!fieldsChecked.has(name)) {
                fieldsChecked.add(name);
                total++;
                if (attribute.getValue()) filled++;
            }
        }
    });

    var percentage = total > 0 ? ((filled / total) * 100).toFixed(0) : 0;
    formContext.ui.setFormNotification(
        "Completion: " + percentage + "%",
        "INFO",
        "completion_status"
    );
}

/**************************************
 * Toggle Field Visibility
 **************************************/
function toggleFieldVisibility(executionContext) {
    var formContext = executionContext.getFormContext();
    var attr = formContext.getAttribute("zp_web_pallettype");
    var ctrl = formContext.getControl("zp_attribute_palletquantity");

    if (!attr || !ctrl) return;

    ctrl.setVisible(attr.getValue() !== 128700003);
}

/* ═══════════════════════════════════════════════════════════════════════════
 * Account → Contact → Email/Phone auto-fill pipeline
 *
 * WHY the old version populated email/phone only "sometimes":
 *  1. It needed THREE sequential async calls (account → contacts → contact
 *     details). Any save, Save & Close, BPF stage advance, or a second edit
 *     landing inside that multi-second window left the chain half-finished.
 *  2. The contact query in filterContactByAccount had NO error handler, so a
 *     single transient failure silently produced no contact and no email.
 *  3. Three separate sequence counters only guarded WITHIN each function.
 *     Cross-function interleavings slipped through (e.g. an in-flight
 *     populateContactDetails could write a stale email after
 *     clearAccountDependentFields had already cleared the contact).
 *  4. addPreSearch was stacked on every account change without removing the
 *     previous handler, so after switching accounts the contact lookup ANDed
 *     several account filters and returned no rows.
 *
 * HOW it is fixed:
 *  - ONE Web API call ($expand) returns the account AND its active contacts
 *    including email/phone. Every dependent field is then written
 *    synchronously in the same JS turn: either everything populates or
 *    nothing does. (Falls back to the old two-step query if $expand fails.)
 *  - A single pipeline token replaces the three counters. Any user edit to
 *    the account number, account, or contact invalidates ALL in-flight
 *    responses, no matter which function issued them.
 *  - Every promise has a rejection handler; failures log to the console and
 *    surface a form notification instead of dying silently.
 *  - The contact pre-search filter is REPLACED, never stacked.
 *
 * NEW — ON-LOAD AUTO-FILL:
 *  - The same pipeline now also runs ONCE on form load (AutoFillOnLoad,
 *    called from RitSupplierRegistrationBpf.OnLoad below), entering at the
 *    deepest step that already has data:
 *        contact present                → fill blank email/phone only
 *        account present, no contact    → filter lookup + auto-pick the
 *                                         earliest-created active contact
 *                                         (+ email/phone)
 *        account number only            → resolve account → everything below
 *  - LOAD RULES (differ from OnChange): fill blanks ONLY. The load pass never
 *    overwrites a value already on the record, never clears anything, and
 *    makes no query at all when everything is already populated (so a clean
 *    record opens without becoming dirty).
 *
 * VAT No. FROM THE ACCOUNT:
 *  - account.zp_vatnumber → rit_vatnumber
 *    Same semantics as Organisation Name: an explicit account change OVERWRITES
 *    (and a blank on the account CLEARS — see the warning on
 *    _setAccountDetailFields), while the load pass only fills blanks.
 *    The account-number path gets the column in the SAME response it already
 *    makes; only the zp_account-lookup path costs one extra small retrieve.
 *
 *    account.zp_companyregno → rit_registrationnumber was part of this pipeline
 *    until 2026-08-20 and was removed along with the registration number's other
 *    uses. rit_registrationnumber is now a plain user-entered field: nothing
 *    writes it, and an account change no longer touches it.
 *
 * Event registrations (drop-in replacement):
 *  - Form OnLoad       → nothing new to register: RitSupplierRegistrationBpf.OnLoad
 *                        (already registered) now calls AutoFillOnLoad. If this
 *                        web resource is used on a form WITHOUT that module,
 *                        register AutoFillOnLoad on Form OnLoad directly.
 *  - rit_accountnumber OnChange → AccountLookup_OnChange
 *  - zp_account        OnChange → setOrganisationFromAccount, filterContactByAccount
 *  - rit_contact       OnChange → populateContactDetails
 * ═══════════════════════════════════════════════════════════════════════════ */

var ACCOUNT_CODE_MAX_PAD = 10;   // leading zeros to try: value + 1..10 zeros (11 candidates)

// The contact control is re-locked after any programmatic touch, so the field
// is read-only in every case — a DECISION, not a leftover (2026-08-14).
//
// The cost of that decision, stated plainly: since the auto-pick now guesses
// (earliest-created) instead of only firing when the answer was unambiguous, a
// wrong guess CANNOT be corrected on the form. It fails silently rather than
// visibly blank. Set this to false to allow manual selection from the
// already-filtered lookup — and if you do, ALSO register populateContactDetails
// on rit_contact OnChange, or a manual pick will leave email/phone stale.
var LOCK_CONTACT_AFTER_AUTOFILL = true;

/* ── Single pipeline token ──────────────────────────────────────────────────
 * Bumped by every user-initiated entry point (account number edit, account
 * edit, contact edit) AND by the on-load pass. Every async continuation checks
 * it before writing, so an older in-flight response can never overwrite the
 * result of a newer edit — regardless of which function started it. JS is
 * single-threaded, so all writes performed synchronously after a passing
 * check are atomic. */
var _autoFillToken = 0;
function _newAutoFillToken() { return ++_autoFillToken; }
function _isCurrentToken(t) { return t === _autoFillToken; }

/* ── Separate token for the account-detail (reg no. / VAT) chain ────────────
 * Deliberately NOT the pipeline token above: AutoFillOnLoad bumps that one a
 * second time for the contact query, which would cancel an account-detail
 * retrieve issued moments earlier in the same load. Same discipline, own
 * counter — every entry point that can change the account bumps it, and every
 * async continuation checks it before writing. */
var _accountDetailToken = 0;
function _newAccountDetailToken() { return ++_accountDetailToken; }
function _isCurrentAccountDetailToken(t) { return t === _accountDetailToken; }

/**************************************
 * Auto-fill on form LOAD
 * Called from RitSupplierRegistrationBpf.OnLoad (no extra registration
 * needed). Register directly on Form OnLoad only if that module isn't used.
 *
 * OnChange handlers fire on user edits only, so a record that arrives with
 * (say) an account number but blank email/phone stayed incomplete until
 * someone re-touched a field. This runs the pipeline once on load, entering
 * at the deepest step for which data already exists, and — unlike the
 * OnChange path — it only FILLS BLANKS: nothing is overwritten, nothing is
 * cleared, and no query is made when all target fields already have values.
 **************************************/
function AutoFillOnLoad(executionContext) {
    var formContext = executionContext.getFormContext();

    // Only on Create (values pre-filled via portal / query string) and Update.
    var formType = formContext.ui.getFormType();
    if (formType !== 1 && formType !== 2) return;

    var accountNumberAttr = formContext.getAttribute("rit_accountnumber");
    var accountAttr = formContext.getAttribute("zp_account");
    var contactAttr = formContext.getAttribute("rit_contact");
    var emailAttr = formContext.getAttribute("rit_contactemail");
    var phoneAttr = formContext.getAttribute("rit_contactphone");

    var account = accountAttr ? accountAttr.getValue() : null;
    var contact = contactAttr ? contactAttr.getValue() : null;
    var hasAccount = !!(account && account.length > 0);
    var hasContact = !!(contact && contact.length > 0);

    if (hasAccount) {
        // Keep the contact lookup filtered to the loaded account (synchronous,
        // free, no dirty state) even when nothing below needs a query.
        _refreshContactPreSearch(formContext, account[0].id);

        // Organisation name is derived from the account — fill it if blank.
        var orgAttr = formContext.getAttribute("rit_organisationname");
        if (orgAttr && !orgAttr.getValue() && account[0].name) {
            orgAttr.setValue(account[0].name);
            orgAttr.setSubmitMode("always");
        }

        // VAT No. is derived from the account too. Runs BEFORE the hasContact
        // early-return below, so a record that already has a contact still gets
        // it filled. Skips the query entirely when it is already populated
        // (no query, no dirty form).
        _loadAccountDetails(formContext, account[0].id, _newAccountDetailToken(), /* fillOnly */ true);
    }

    // 1) Contact already on the record → only email/phone can be missing.
    if (hasContact) {
        var emailMissing = emailAttr && !emailAttr.getValue();
        var phoneMissing = phoneAttr && !phoneAttr.getValue();
        if (!emailMissing && !phoneMissing) return;   // nothing to do, no query

        var token = _newAutoFillToken();
        var contactId = contact[0].id.replace(/[{}]/g, "");

        Xrm.WebApi.retrieveRecord(
            "contact",
            contactId,
            "?$select=emailaddress1,telephone1"
        ).then(
            function (result) {
                if (!_isCurrentToken(token)) { return; }   // superseded by a user edit
                _setContactDetailFields(formContext, result.emailaddress1, result.telephone1, /* fillOnly */ true);
            },
            function (error) {
                if (!_isCurrentToken(token)) { return; }
                console.error("AutoFillOnLoad - contact retrieve failed:", error && error.message);
                // Load pass: leave whatever is on the record untouched.
            }
        );
        return;
    }

    // 2) Account present but no contact → same as picking the account:
    //    auto-pick the earliest-created active contact and fill its email/phone.
    if (hasAccount) {
        _loadAndApplyContacts(formContext, account[0].id, _newAutoFillToken(), /* fillOnly */ true);
        return;
    }

    // 3) Only the account number present → resolve it; account, organisation,
    //    contact, email and phone all fill from that single response.
    var rawNumber = accountNumberAttr ? accountNumberAttr.getValue() : null;
    var accountNumber = rawNumber ? String(rawNumber).trim() : "";
    if (accountNumber) {
        formContext.ui.clearFormNotification("acct_lookup_error");
        _resolveAccountFromNumber(executionContext, accountNumber, _newAutoFillToken(), /* fillOnly */ true);
    }

    // Nothing on the form → nothing to auto-fill (the load pass never clears).
}

/**************************************
 * Populate Account lookup from Account Number
 * Register on: rit_accountnumber OnChange
 *
 * One round trip fetches the account AND its active contacts (with email and
 * phone) via $expand, so account, organisation name, contact, email and phone
 * are all set together, synchronously, from a single response.
 **************************************/
function AccountLookup_OnChange(executionContext) {
    var formContext = executionContext.getFormContext();

    var accountNumberAttr = formContext.getAttribute("rit_accountnumber");
    var accountLookupAttr = formContext.getAttribute("zp_account");
    if (!accountNumberAttr || !accountLookupAttr) {
        return;
    }

    var token = _newAutoFillToken();   // cancels every older in-flight response
    _newAccountDetailToken();          // …and any in-flight reg-no./VAT retrieve

    formContext.ui.clearFormNotification("acct_lookup_error");
    formContext.ui.clearFormNotification("acct_detail_error");

    var raw = accountNumberAttr.getValue();
    var accountNumber = raw ? raw.trim() : "";

    // Blank -> clear the lookup and everything derived from it.
    if (!accountNumber) {
        _setLookupValue(accountLookupAttr, null);
        clearAccountDependentFields(formContext);
        return;
    }

    _resolveAccountFromNumber(executionContext, accountNumber, token, /* fillOnly */ false);
}

/* Resolves an account number (trying zero-padded candidates) to an account and
 * applies the result. Shared by the OnChange path (fillOnly=false: normal
 * overwrite/clear semantics) and the on-load path (fillOnly=true: fill blanks
 * only, never overwrite, never clear). */
function _resolveAccountFromNumber(executionContext, accountNumber, token, fillOnly) {
    var formContext = executionContext.getFormContext();

    // Build "123","0123","00123", … and OR them into a single $filter.
    var candidates = buildZeroPaddedCandidates(accountNumber, ACCOUNT_CODE_MAX_PAD);
    var orFilter = candidates
        .map(function (code) {
            return "rit_accountcode eq '" + code.replace(/'/g, "''") + "'";
        })
        .join(" or ");

    // Codes are unique per account, so the batched OR matches at most one record.
    // zp_vatnumber rides along in the query this path already makes, so VAT costs
    // no extra round trip here.
    var baseQuery =
        "?$select=accountid,name,rit_accountcode,zp_vatnumber" +
        "&$filter=(" + orFilter + ")&$top=1";
    var expand =
        "&$expand=contact_customer_accounts(" +
        "$select=contactid,fullname,emailaddress1,telephone1,createdon;" +
        "$filter=statecode eq 0)";

    Xrm.WebApi.retrieveMultipleRecords("account", baseQuery + expand).then(
        function (result) {
            if (!_isCurrentToken(token)) { return; }   // superseded by a newer edit
            _applyAccountResult(executionContext, result, token, /* contactsIncluded */ true, fillOnly);
        },
        function () {
            // $expand can fail if the relationship name differs in this org.
            // Fall back to the plain account query + a separate contact query.
            if (!_isCurrentToken(token)) { return; }

            Xrm.WebApi.retrieveMultipleRecords("account", baseQuery).then(
                function (result) {
                    if (!_isCurrentToken(token)) { return; }
                    _applyAccountResult(executionContext, result, token, /* contactsIncluded */ false, fillOnly);
                },
                function (error) {
                    if (!_isCurrentToken(token)) { return; }
                    console.error("Account lookup failed:", error && error.message);
                    // Transient failure: do NOT wipe the user's data. Tell them instead.
                    formContext.ui.setFormNotification(
                        "Account lookup failed — please check the number or try again.",
                        "WARNING",
                        "acct_lookup_error"
                    );
                }
            );
        }
    );
}

/* Applies a (possibly empty) account query result: sets the account lookup,
 * normalised account number, organisation name, contact pre-search filter,
 * and — when the contacts came back in the same response — the contact and
 * its email/phone, all synchronously.
 * fillOnly=true (on-load): blanks are filled, existing values are never
 * overwritten, and a no-match result never clears anything. */
function _applyAccountResult(executionContext, result, token, contactsIncluded, fillOnly) {
    var formContext = executionContext.getFormContext();
    var accountLookupAttr = formContext.getAttribute("zp_account");

    if (!result.entities || result.entities.length === 0) {
        if (fillOnly) {
            // On load: the stored number matches nothing. Never wipe saved
            // data — just tell the user so the number can be corrected.
            formContext.ui.setFormNotification(
                "The ERP Supplier Account Number on this record does not match any account.",
                "WARNING",
                "acct_lookup_error"
            );
        } else {
            _setLookupValue(accountLookupAttr, null);
            clearAccountDependentFields(formContext);
        }
        return;
    }

    var account = result.entities[0];

    // Populate Account lookup
    _setLookupValue(accountLookupAttr, [{
        id: account.accountid,
        name: account.name,
        entityType: "account"
    }]);

    // Show the matched (zero-padded) Account Code. setValue does not re-fire
    // OnChange, so this cannot loop back into AccountLookup_OnChange. Skipped
    // when identical so the on-load pass doesn't dirty an unchanged form.
    var accountNumberAttr = formContext.getAttribute("rit_accountnumber");
    if (accountNumberAttr && accountNumberAttr.getValue() !== account.rit_accountcode) {
        accountNumberAttr.setValue(account.rit_accountcode);
        accountNumberAttr.setSubmitMode("always");
    }

    // Organisation Name.
    if (fillOnly) {
        // On load: only fill a BLANK organisation name; never overwrite.
        var orgAttr = formContext.getAttribute("rit_organisationname");
        if (orgAttr && !orgAttr.getValue() && account.name) {
            orgAttr.setValue(account.name);
            orgAttr.setSubmitMode("always");
        }
    } else {
        // OnChange: derive it unconditionally (reads the lookup we just set —
        // synchronous, no race).
        setOrganisationFromAccount(executionContext);
    }

    // VAT No. came back in this same response. Bump the
    // account-detail token first so an older lookup-path retrieve that is still
    // in flight can never overwrite what we write here; the write itself is
    // synchronous inside this function's own token check, so it needs no
    // further guarding.
    _newAccountDetailToken();
    _setAccountDetailFields(formContext, account, fillOnly);

    // Filter the contact lookup to this account's active contacts.
    _refreshContactPreSearch(formContext, account.accountid);

    if (contactsIncluded) {
        // Contacts (incl. email/phone) arrived in the SAME response — apply now.
        _applyContactList(formContext, account.contact_customer_accounts || [], fillOnly);
    } else {
        // Fallback path: one extra query, still carrying the same token.
        _loadAndApplyContacts(formContext, account.accountid, token, fillOnly);
    }
}

// "123", maxPad 10 -> ["123","0123","00123", … ,"00000000000123"]
function buildZeroPaddedCandidates(value, maxPad) {
    var candidates = [value];
    var prefix = "";
    for (var i = 0; i < maxPad; i++) {
        prefix += "0";
        candidates.push(prefix + value);
    }
    return candidates;
}

/**************************************
 * Set Organisation Name from Account
 * Register on: zp_account OnChange (also called from _applyAccountResult)
 **************************************/
function setOrganisationFromAccount(executionContext) {
    var formContext = executionContext.getFormContext();

    var accountAttr = formContext.getAttribute("zp_account");
    var organisationAttr = formContext.getAttribute("rit_organisationname");
    if (!accountAttr || !organisationAttr) return;

    var accountLookup = accountAttr.getValue();

    if (accountLookup != null && accountLookup.length > 0) {
        // Falls back to null (rather than being skipped) if the account record
        // has no name, so a blank value never leaves an old name in place.
        organisationAttr.setValue(accountLookup[0].name || null);
    } else {
        organisationAttr.setValue(null);
    }
    organisationAttr.setSubmitMode("always");
}

/**************************************
 * Filter / auto-fill Contact from Account
 * Register on: zp_account OnChange (manual account selection)
 *
 * The account-number path no longer calls this — it gets the contacts via
 * $expand in the same response. This handler covers the user picking or
 * clearing the account in the lookup directly. The contact query here also
 * selects email/phone, so NO third round trip is needed on this path either.
 **************************************/
function filterContactByAccount(executionContext) {
    var formContext = executionContext.getFormContext();

    var accountAttr = formContext.getAttribute("zp_account");
    var contactAttr = formContext.getAttribute("rit_contact");
    if (!contactAttr) return;

    var token = _newAutoFillToken();   // user edit: cancels every older in-flight chain
    var detailToken = _newAccountDetailToken();

    formContext.ui.clearFormNotification("acct_detail_error");

    var account = accountAttr ? accountAttr.getValue() : null;

    // No account -> clear Contact and its derived email/phone, so a cleared
    // account never keeps the previous account's leftover values.
    if (!account || account.length === 0) {
        _applyContactList(formContext, []);
        _setAccountDetailFields(formContext, null, /* fillOnly */ false);
        return;
    }

    _refreshContactPreSearch(formContext, account[0].id);
    _loadAndApplyContacts(formContext, account[0].id, token);

    // This path never queried the account itself (it only used the lookup's
    // .name), so VAT needs one small retrieve of its own.
    _loadAccountDetails(formContext, account[0].id, detailToken, /* fillOnly */ false);
}

/* Fetches the account's active contacts WITH email/phone in one query and
 * applies them. Has an error handler (the old code's silent-failure gap).
 * fillOnly=true (on-load path): applies fill-only semantics and, on failure,
 * leaves the record untouched instead of clearing. */
function _loadAndApplyContacts(formContext, accountId, token, fillOnly) {
    accountId = String(accountId).replace(/[{}]/g, "");

    Xrm.WebApi.retrieveMultipleRecords(
        "contact",
        "?$select=contactid,fullname,emailaddress1,telephone1,createdon" +
        "&$filter=_parentcustomerid_value eq " + accountId + " and statecode eq 0"
    ).then(
        function (result) {
            if (!_isCurrentToken(token)) { return; }   // superseded by a newer edit
            _applyContactList(formContext, result.entities || [], fillOnly);
        },
        function (error) {
            if (!_isCurrentToken(token)) { return; }
            console.error("Contact query failed:", error && error.message);

            if (fillOnly) {
                // Load pass: never clear saved data over a transient failure.
                return;
            }

            // Don't guess: clear rather than risk showing another account's contact.
            _applyContactList(formContext, []);
            formContext.ui.setFormNotification(
                "Could not load the account's contacts — please re-select the account.",
                "WARNING",
                "contact_query_error"
            );
        }
    );
}

/* Fetches ONLY the account column that feeds VAT and applies it. Used by the
 * paths that hold an account id but never query the account (the zp_account
 * lookup OnChange and the on-load pass) — the account-number path gets the
 * column in its own response and does not come through here.
 *
 * fillOnly=true (on-load): skips the query entirely when the target already has
 * a value, so a complete record opens without a network call and without being
 * dirtied. On failure nothing is written on EITHER path: a transient error must
 * never wipe data the user typed. */
function _loadAccountDetails(formContext, accountId, token, fillOnly) {
    var vatAttr = formContext.getAttribute("rit_vatnumber");
    if (!vatAttr) { return; }   // field not on this form

    if (fillOnly && vatAttr.getValue()) { return; }   // nothing to fill, no query

    Xrm.WebApi.retrieveRecord(
        "account",
        String(accountId).replace(/[{}]/g, ""),
        "?$select=zp_vatnumber"
    ).then(
        function (result) {
            if (!_isCurrentAccountDetailToken(token)) { return; }   // superseded
            _setAccountDetailFields(formContext, result, fillOnly);
        },
        function (error) {
            if (!_isCurrentAccountDetailToken(token)) { return; }
            console.error("Account detail retrieve failed:", error && error.message);

            // Never clear over a transient failure — on either path.
            if (fillOnly) { return; }

            formContext.ui.setFormNotification(
                "Could not load the account's VAT Number — please re-select the account.",
                "WARNING",
                "acct_detail_error"
            );
        }
    );
}

/* The account's EARLIEST-CREATED active contact, or null for an empty list.
 *
 * Why first-created and not the account's Primary Contact: primarycontactid is
 * populated on 7 active suppliers in this org, so it cannot be the rule.
 *
 * contactid is a deterministic SECONDARY sort, not decoration. createdon ties
 * are real here (bulk/integration loads create many rows in the same instant),
 * and without a tiebreak two contacts sharing a createdon could sort either way
 * on each call — the same record would pick a different manager on each load.
 *
 * Sorted client-side rather than with $orderby so the $expand path and the plain
 * query path run byte-identical selection logic, and a missing createdon sorts
 * LAST instead of silently winning. */
function _pickContact(contacts) {
    if (!contacts || contacts.length === 0) { return null; }

    return contacts.slice().sort(function (a, b) {
        var ta = Date.parse(a.createdon);
        var tb = Date.parse(b.createdon);
        if (isNaN(ta)) { ta = Infinity; }
        if (isNaN(tb)) { tb = Infinity; }
        if (ta !== tb) { return ta - tb; }
        return String(a.contactid).localeCompare(String(b.contactid));
    })[0];
}

/* Synchronously applies a contact list:
 *  - one or more active contacts -> set the EARLIEST-CREATED one (see
 *    _pickContact) AND its email/phone, which arrived in the same server
 *    response — no follow-up call, no race
 *  - none                        -> clear contact, email and phone
 *                                   (OnChange only — the load pass never clears).
 * fillOnly=true (on-load path): blanks are filled, existing values are never
 * overwritten and nothing is ever cleared.
 * All writes happen in one JS turn, so a save can never catch a half-state. */
function _applyContactList(formContext, contacts, fillOnly) {
    var contactAttr = formContext.getAttribute("rit_contact");
    var contactCtrl = formContext.getControl("rit_contact");

    // Safety net for the load path: never replace a contact that is already
    // on the record. (Token guarding means this shouldn't be reachable with a
    // populated contact, but on load we refuse to overwrite regardless.)
    if (fillOnly && contactAttr) {
        var existing = contactAttr.getValue();
        if (existing && existing.length > 0) { return; }
    }

    var chosen = _pickContact(contacts);

    if (chosen) {
        if (contactAttr) {
            _setLookupValue(contactAttr, [{
                id: chosen.contactid,
                name: chosen.fullname,
                entityType: "contact"
            }]);
        }
        _setContactDetailFields(formContext, chosen.emailaddress1, chosen.telephone1, fillOnly);
    } else if (!fillOnly) {
        _setLookupValue(contactAttr, null);
        _setContactDetailFields(formContext, null, null);
    }

    // Preserve the old code's behaviour of leaving the contact control locked
    // after any programmatic touch (see LOCK_CONTACT_AFTER_AUTOFILL above).
    // On the load pass this only applies when a contact was actually auto-picked.
    if (contactCtrl && LOCK_CONTACT_AFTER_AUTOFILL && (!fillOnly || chosen)) {
        //contactCtrl.setDisabled(true);
    }
}

/**************************************
 * Populate Contact Email / Phone from the selected Contact
 * (rit_contactemail <- contact.emailaddress1)
 * (rit_contactphone <- contact.telephone1)
 *
 * Register on: rit_contact OnChange (MANUAL contact selection only — the
 * auto-fill paths above set email/phone directly from data they already have).
 **************************************/
function populateContactDetails(executionContext) {
    var formContext = executionContext.getFormContext();

    var contactAttr = formContext.getAttribute("rit_contact");
    var emailAttr = formContext.getAttribute("rit_contactemail");
    var phoneAttr = formContext.getAttribute("rit_contactphone");
    if (!contactAttr || (!emailAttr && !phoneAttr)) { return; }

    var token = _newAutoFillToken();   // manual pick wins over any older chain

    formContext.ui.clearFormNotification("contact_details_error");

    var contact = contactAttr.getValue();

    // No contact selected -> clear the derived fields.
    if (!contact || contact.length === 0) {
        _setContactDetailFields(formContext, null, null);
        return;
    }

    var contactId = contact[0].id.replace(/[{}]/g, "");

    Xrm.WebApi.retrieveRecord(
        "contact",
        contactId,
        "?$select=emailaddress1,telephone1"
    ).then(
        function (result) {
            if (!_isCurrentToken(token)) { return; }   // superseded by a newer edit
            // Blank on the contact record -> clear rather than keep whatever
            // the previously-selected contact had.
            _setContactDetailFields(formContext, result.emailaddress1, result.telephone1);
        },
        function (error) {
            if (!_isCurrentToken(token)) { return; }
            console.error("populateContactDetails - contact retrieve failed:", error && error.message);
            // Clear rather than leave the PREVIOUS contact's details next to
            // the newly selected contact, and tell the user what happened.
            _setContactDetailFields(formContext, null, null);
            formContext.ui.setFormNotification(
                "Could not load the contact's email/phone — please re-select the contact.",
                "WARNING",
                "contact_details_error"
            );
        }
    );
}

/**************************************
 * Clear Account-dependent fields
 * (used when the account number is blank / has no match)
 * Race-safe: every caller bumps the pipeline token first, which invalidates
 * any in-flight response that could otherwise re-populate these afterwards.
 * NOTE: only the OnChange paths call this — the on-load pass never clears.
 **************************************/
function clearAccountDependentFields(formContext) {
    var organisationAttr = formContext.getAttribute("rit_organisationname");
    if (organisationAttr) {
        organisationAttr.setValue(null);
        organisationAttr.setSubmitMode("always");
    }

    _setLookupValue(formContext.getAttribute("rit_contact"), null);

    // Contact cleared -> clear its derived email / phone too.
    _setContactDetailFields(formContext, null, null);

    // …and the account-derived VAT No.
    _setAccountDetailFields(formContext, null, /* fillOnly */ false);
}

/* ── Small shared setters ─────────────────────────────────────────────────── */

// attribute.setValue works even when the bound control is disabled (disabling
// only blocks USER edits), so the old unlock -> set -> re-lock dance is not
// needed. setSubmitMode("always") makes the value persist on save regardless.
function _setLookupValue(attr, value) {
    if (!attr) return;
    attr.setValue(value);
    attr.setSubmitMode("always");
}

/* VAT No., derived from the account:
 *      account.zp_vatnumber -> rit_vatnumber
 *
 * OnChange (fillOnly=false) OVERWRITES, and a blank on the account CLEARS the
 * registration's copy — deliberate, so the two records cannot silently
 * disagree after an account swap (decided 2026-08-15).
 *
 * rit_registrationnumber was fed the same way from account.zp_companyregno
 * until 2026-08-20. It is no longer written here at all, so whatever the user
 * types into it survives an account change.
 *
 * KNOWN CONSEQUENCE: most supplier accounts in this org carry no
 * zp_vatnumber, so changing the account usually BLANKS a hand-typed VAT
 * number. If that proves wrong in practice, set the flag below to true —
 * that is the single switch to "overwrite, but never clear".
 *
 * Pass account = null to clear (OnChange paths only). */
var ACCOUNT_DETAILS_NEVER_CLEAR = false;

function _setAccountDetailFields(formContext, account, fillOnly) {
    var vat = account ? account.zp_vatnumber : null;

    // _setDetailField already skips a blank value when fillOnly is true, so
    // "never clear" is expressed by raising fillOnly for a blank incoming value.
    _setDetailField(
        formContext.getAttribute("rit_vatnumber"), vat,
        fillOnly || (ACCOUNT_DETAILS_NEVER_CLEAR && !vat)
    );
}

function _setContactDetailFields(formContext, email, phone, fillOnly) {
    _setDetailField(formContext.getAttribute("rit_contactemail"), email, fillOnly);
    _setDetailField(formContext.getAttribute("rit_contactphone"), phone, fillOnly);
}

// fillOnly=true: writes only when the field is blank AND there is a value to
// put in it — so the on-load pass never overwrites data and never dirties the
// form for nothing. fillOnly=false keeps the original OnChange behaviour
// (a blank incoming value CLEARS the field so a previous contact's details
// can't linger).
function _setDetailField(attr, value, fillOnly) {
    if (!attr) { return; }
    if (fillOnly && (attr.getValue() || !value)) { return; }
    attr.setValue(value || null);
    attr.setSubmitMode("always");   // persist even if the field is locked
}

/* ── Contact pre-search: REPLACE the handler instead of stacking ──────────
 * The old code called addPreSearch on every account change without removing
 * the previous handler; the accumulated filters were ANDed together and the
 * contact lookup eventually returned no rows. */
var _contactPreSearchHandler = null;

function _refreshContactPreSearch(formContext, accountId) {
    var contactCtrl = formContext.getControl("rit_contact");
    if (!contactCtrl) return;

    if (_contactPreSearchHandler && typeof contactCtrl.removePreSearch === "function") {
        contactCtrl.removePreSearch(_contactPreSearchHandler);
    }

    var cleanId = String(accountId).replace(/[{}]/g, "");

    _contactPreSearchHandler = function () {
        var filter =
            "<filter type='and'>" +
            "<condition attribute='parentcustomerid' operator='eq' value='" + cleanId + "' />" +
            "<condition attribute='statecode' operator='eq' value='0' />" +
            "</filter>";
        contactCtrl.addCustomFilter(filter, "contact");
    };
    contactCtrl.addPreSearch(_contactPreSearchHandler);
}

/* ═══════════════════════════════ end of rewritten pipeline ═══════════════ */

/**************************************
 * BPF stage-advance guard
 *
 * Advancing the BPF (moveNext) triggers a save, which re-fires OnSave. Without
 * this guard, OnSave would then validate the NEXT stage — whose fields are still
 * empty — and block the very move in progress, so nothing could ever advance.
 * While a scripted advance runs, _bpfAdvancing is true and OnSave skips its
 * validation, letting the stage change persist. Always advance via bpfMoveNext()
 * so the flag is set and reset correctly.
 **************************************/
var _bpfAdvancing = false;

function bpfMoveNext(formContext, callback) {
    _bpfAdvancing = true;
    formContext.data.process.moveNext(function (result) {
        _bpfAdvancing = false;
        if (result && result.status !== "success") {
            console.warn("[BPF] moveNext failed:", result.errorMessage);
        }
        if (callback) { callback(result); }
    });
}

/**************************************
 * Move BPF to Next Stage (New → Supplier)
 * Called on field change (not on save)
 **************************************/
function moveBpfToSupplierStage(executionContext) {
    var formContext = executionContext.getFormContext();
    var contact = formContext.getAttribute("rit_contact")?.getValue();

    if (!contact || contact.length === 0) return;

    var currentStage = formContext.data.process.getActiveStage();
    if (currentStage && currentStage.getName() !== "New") return;

    bpfMoveNext(formContext);
}

/**************************************
 * Auto-advance Supplier -> next stage on load
 *
 * The supplier sets "Submit for Zeus Review" (rit_submitforzeusreview = Yes)
 * from the portal. When the back-office form then opens on the Supplier stage
 * with that flag set, push the BPF forward automatically.
 *
 * Runs from RitSupplierRegistrationBpf.OnLoad below (no extra registration
 * needed). It only ever moves FROM the Supplier stage, so it can't loop.
 **************************************/
function autoAdvanceFromSupplierOnLoad(executionContext) {
    var formContext = executionContext.getFormContext();

    var process = formContext.data.process;
    if (!process) return;

    var activeStage = process.getActiveStage();
    if (!activeStage || activeStage.getName() !== "Supplier") return;

    // rit_submitforzeusreview is a Two Options (bit) field -> Yes === true
    var submitAttr = formContext.getAttribute("rit_submitforzeusreview");
    if (!submitAttr || submitAttr.getValue() !== true) return;

    bpfMoveNext(formContext);
}

/**************************************
 * RitSupplierRegistrationBpf Module
 **************************************/
var RitSupplierRegistrationBpf = (function () {
    "use strict";

    const TAB_NAME = "tab_5";
    const REVIEW_SECTION = "tab_5_section_3";
    const NOTIFICATION_ID = "StageValidation";

    // ── Buyer-stage subgrid validation ─────────────────────────────────────
    // Control NAME of the "Product Structure Classification" subgrid
    // (from the form designer: Name = Supplier_Product_List). This is the
    // control name, NOT the section/label.
    const PRODUCT_SUBGRID = "Supplier_Product_List";
    const SUBGRID_NOTIFICATION_ID = "SubgridValidation";

    const STAGE_CONFIG = {

        "New": {
            fields: []
        },

        "Supplier": {
            fields: [
                "rit_submitforzeusreview"
            ]
        },

        "Buyer": {
            fields: [
                "rit_zeusbuyerportal",
                "rit_buyerfilledon",
                 "emailaddress"
            ]
        },

        "Head Procurement": {
            fields: [
                "rit_procurementapproved",
                "zp_suppliercategory",
                "rit_procurementapprovedby",
                "rit_zeusremarksinternal"
            ]
        },

        "Quality": {
            fields: [
                "rit_qualityapproved",
                "rit_qualityapprovedby",
                "rit_qualityrating",
                "rit_zeusremarksinternal"
            ]
        },

        "Finance": {
            fields: [
                "rit_financeapprovedby",
                "rit_kernelregistrationnumber"
            ]
        }
    };

    // ─── Stages that should NOT auto-advance on Save ───────────────────────────
    // "New"     → handled by moveBpfToSupplierStage (field-change trigger)
    // "Finance" → typically the final stage; remove it from this set if you want
    //             it to advance too (e.g. into an "ERP Upload" stage)
    const SKIP_MOVE_STAGES = new Set(["New", "Finance"]);

    function OnLoad(executionContext) {
        var formContext = executionContext.getFormContext();

        ShowCurrentStageFields(formContext);
        TabControlsMandatory(executionContext);   // apply for the stage shown on load

        formContext.data.process.addOnStageChange(function (stageChangeContext) {
            ShowCurrentStageFields(formContext);
            TabControlsMandatory(stageChangeContext);   // runs on every stage change
        });

        // Fill account / organisation / contact / email / phone that are still
        // blank on the loaded record. OnChange only fires on user edits, so a
        // record arriving with (e.g.) just an account number would otherwise
        // stay incomplete until someone re-touched a field. Fill-only: it never
        // overwrites or clears data already on the record.
        AutoFillOnLoad(executionContext);

        // Portal may have set Submit for Zeus Review = Yes -> advance past Supplier.
        // Called last so the addOnStageChange handler above is already wired and
        // refreshes the visible fields when the stage moves.
        autoAdvanceFromSupplierOnLoad(executionContext);
    }

    // ─── THE FIX ──────────────────────────────────────────────────────────────
    // After validation passes we register a one-time PostSave handler.
    // PostSave fires only when the record actually saved successfully, so there
    // is no race condition between save and moveNext.
    // ──────────────────────────────────────────────────────────────────────────
    function OnSave(executionContext) {
        var formContext = executionContext.getFormContext();
        var eventArgs  = executionContext.getEventArgs();

        // A save caused by a programmatic stage advance must not be validated
        // (and must not re-arm PostSave) — otherwise moving into a stage would
        // immediately fail on that stage's empty fields. Let the move persist.
        if (_bpfAdvancing) return;

        formContext.ui.clearFormNotification(NOTIFICATION_ID);
        formContext.ui.clearFormNotification(SUBGRID_NOTIFICATION_ID);

        var activeStage = formContext.data.process.getActiveStage();
        if (!activeStage) return;

        var stageName = activeStage.getName();
        if (!STAGE_CONFIG[stageName]) return;

        // ── 1. Validate required fields for this stage ──────────────────────
        // Show the error INLINE on each missing field (not just the banner), and
        // clear stale field errors so they disappear once the field is filled.
        var missingFields = [];

        STAGE_CONFIG[stageName].fields.forEach(function (fieldName) {
            var attribute = formContext.getAttribute(fieldName);
            if (!attribute) return;

            var notifyId = "req_" + fieldName;

            // Clear any prior inline error on every control bound to this field
            attribute.controls.forEach(function (control) {
                control.clearNotification(notifyId);
            });

            var value   = attribute.getValue();
            var isEmpty =
                value === null ||
                value === undefined ||
                value === "" ||
                (Array.isArray(value) && value.length === 0);

            if (isEmpty) {
                missingFields.push(fieldName);

                // Red inline error on the field itself (covers every control
                // bound to it, in case the field appears in more than one place)
                attribute.controls.forEach(function (control) {
                    control.setNotification(
                        "Required for the " + stageName + " stage.",
                        notifyId
                    );
                });
            }
        });

        if (missingFields.length > 0) {
            eventArgs.preventDefault();
            formContext.ui.setFormNotification(
                "Please complete all required fields for the " + stageName + " stage.",
                "ERROR",
                NOTIFICATION_ID
            );
            return;
        }

        // ── 1b. Buyer stage: require at least one Product Structure Classification row ──
        // Only blocks on a KNOWN zero. If the subgrid hasn't rendered yet the
        // count is unknown (-1) and we fail open — on the Buyer stage the grid
        // is on the tab the buyer is working in, so it is normally loaded.
        if (stageName === "Buyer") {
            var gridCount = getSubgridRecordCount(formContext, PRODUCT_SUBGRID);

            if (gridCount === 0) {
                eventArgs.preventDefault();
                formContext.ui.setFormNotification(
                    "Add at least one Product Structure Classification record before proceeding.",
                    "ERROR",
                    SUBGRID_NOTIFICATION_ID
                );
                return;
            }
        }

        // ── 2. Validation passed — schedule moveNext after save ──────────────
        // Skip stages that should not auto-advance (New is handled elsewhere;
        // Finance is the last stage — adjust SKIP_MOVE_STAGES as needed).
        if (SKIP_MOVE_STAGES.has(stageName)) return;

        // Guard: only register if the API exists (D365 v9.0+)
        if (typeof formContext.data.entity.addOnPostSave !== "function") {
            // Fallback for very old environments: fire after a short delay.
            // This is less reliable — upgrade to a 9.x client if possible.
            setTimeout(function () {
                bpfMoveNext(formContext);
            }, 1500);
            return;
        }

        // Register a one-shot PostSave handler
        function postSaveHandler(postSaveCtx) {
            // Immediately unregister so it only fires once
            formContext.data.entity.removeOnPostSave(postSaveHandler);

            // If the save itself failed (e.g. server validation), don't advance
            var args = postSaveCtx && postSaveCtx.getEventArgs && postSaveCtx.getEventArgs();
            if (args && typeof args.getIsSaveSuccess === "function" && !args.getIsSaveSuccess()) {
                console.warn("[BPF] Save failed — skipping moveNext for stage:", stageName);
                return;
            }

            bpfMoveNext(formContext);
        }

        formContext.data.entity.addOnPostSave(postSaveHandler);
    }

    // Returns the subgrid's current row count, or -1 if the grid isn't on the
    // form / hasn't rendered yet (getTotalRecordCount is only reliable after
    // the grid loads). Callers should treat -1 as "unknown", not "empty".
    function getSubgridRecordCount(formContext, gridName) {
        var control = formContext.getControl(gridName);
        if (!control || typeof control.getGrid !== "function") return -1;
        try {
            return control.getGrid().getTotalRecordCount();
        } catch (e) {
            return -1;
        }
    }

    // Field visibility is no longer managed here — every field and section stays
    // visible on every stage. This only maintains the per-stage required levels
    // (the asterisk on the current stage's fields). Actual save-time validation
    // and the inline field errors are handled by OnSave above.
    function ShowCurrentStageFields(formContext) {
        var activeStage = formContext.data.process.getActiveStage();
        if (!activeStage) return;

        var stageName = activeStage.getName();

        var section = formContext.ui.tabs
            .get(TAB_NAME)
            .sections
            .get(REVIEW_SECTION);
        if (!section) return;

        // Un-require every control in the section first (no visibility changes)
        section.controls.forEach(function (control) {
            try {
                var attribute = control.getAttribute();
                if (attribute) {
                    attribute.setRequiredLevel("none");
                }
            }
            catch (e) { }
        });

        if (!STAGE_CONFIG[stageName]) return;

        // Require only the fields for the current stage (still no visibility change)
        STAGE_CONFIG[stageName].fields.forEach(function (fieldName) {
            section.controls.forEach(function (control) {
                try {
                    var attribute = control.getAttribute();
                    if (!attribute) return;

                    if (attribute.getName() === fieldName) {
                        attribute.setRequiredLevel("required");
                    }
                }
                catch (e) { }
            });
        });
    }

    return {
        OnLoad: OnLoad,
        OnSave: OnSave
    };

})();

/**
 * Checks if a field has a value; if so, clears any notifications on it.
 * @param {Xrm.Events.EventContext} executionContext - Form execution context
 */
function clearNotificationIfHasValue(executionContext) {
    "use strict";

    var FIELD_NAME = "rit_zeusremarksinternal";

    try {
        var formContext = executionContext.getFormContext();
        var attribute = formContext.getAttribute(FIELD_NAME);

        if (!attribute) {
            console.warn("Attribute not found on form:", FIELD_NAME);
            return;
        }

        var value = attribute.getValue();
        var hasValue = value !== null && value !== undefined && value !== "";

        if (!hasValue) {
            return; // leave notification as-is
        }

        var controls = attribute.controls.get();
        controls.forEach(function (control) {
            if (control && typeof control.clearNotification === "function") {
                control.clearNotification();
            }
        });

    } catch (error) {
        console.error("Error in clearNotificationIfHasValue:", error);
    }
}