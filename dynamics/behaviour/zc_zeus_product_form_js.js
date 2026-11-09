var ZeusForm = ZeusForm || {};

ZeusForm.onLoad = function (executionContext) {
    var formContext = executionContext.getFormContext();

    // 1. Disable autosave completely
    formContext.data.entity.addOnSave(ZeusForm.preventAutoSave);

    /* 2. Warn while the user is still looking at the field, and gate the business-process-flow
          "Next Stage" / "Finish" buttons BEFORE they issue their save.

          Registered from here rather than in the form designer for two different reasons:
            - the OnChange warnings would otherwise be 25 hand-made registrations, and this
              handler is already on the form's OnLoad with passExecutionContext ticked;
            - BPF events have NO declarative registration surface at all. addOnPreStageChange /
              addOnPreProcessStatusChange can only be called from script.

          Wrapped: this also installs the autosave guard above, and a form whose OnLoad died
          halfway is a worse outcome than a BPF path that falls back to today's hard dialog. */
    try {
        ZeusForm.SpecRevision.attach(formContext);
    } catch (e) {
        console.error("ZeusForm.onLoad: SpecRevision.attach failed. The OnSave gate still works; "
            + "the edit-time warning and the BPF gate do not.", e);
    }
};

ZeusForm.preventAutoSave = function (executionContext) {
    var eventArgs = executionContext.getEventArgs();

    // Save modes that indicate autosave or navigation save
    // 70 = autosave
    // 2  = save on close
    if (eventArgs.getSaveMode() === 70 ) {
        eventArgs.preventDefault();
    }
};

// ─── Supplier Lookup ──────────────────────────────────────────────────────────

ZeusForm.SupplierLookup = (function () {

    const CONFIG = {
        triggerField:            "zc_supplieraccountnumber",
        lookupField:             "zp_supplieraccount",
        targetTable:             "account",
        matchField:              "rit_accountcode",
        displayField:            "name",
        accountTypeField:        "zp_zaccounttype",
        accountTypeValue:        "911490000",
        entityMasterField:       "_rit_zeusentitymaster_value",
        entityMasterSourceField: "zp_zeusentity"
    };

    async function onAccountNumberChange(executionContext) {
        const formContext = executionContext.getFormContext();
        const accountNumberValue = formContext.getAttribute(CONFIG.triggerField)?.getValue()?.trim();

        const entityMasterAttr  = formContext.getAttribute(CONFIG.entityMasterSourceField);
        const entityMasterValue = formContext.getAttribute("zp_zeusentity")?.getValue();
        const entityMasterGuid  = entityMasterValue?.[0]?.id?.replace(/[{}]/g, "");

        if (!entityMasterGuid) {
            return;
        }

        try {
            const matchedAccount = await fetchAccountByNumber(accountNumberValue, entityMasterGuid);

            if (matchedAccount) {
                setLookup(formContext, matchedAccount);
            }

        } catch (error) {
            console.error("ZeusForm.SupplierLookup error:", error);
        }
    }

    async function fetchAccountByNumber(accountNumber, entityMasterGuid) {
        const encodedValue = encodeURIComponent(accountNumber.replace(/'/g, "''"));

        const filter = `${CONFIG.matchField} eq '${encodedValue}'`
                     + ` and ${CONFIG.accountTypeField} eq '${CONFIG.accountTypeValue}'`
                     + ` and ${CONFIG.entityMasterField} eq '${entityMasterGuid}'`;

        const query = `?$select=${CONFIG.matchField},${CONFIG.displayField}`
                    + `&$filter=${filter}`
                    + `&$top=1`;

        const result = await Xrm.WebApi.retrieveMultipleRecords(CONFIG.targetTable, query);

        return result?.entities?.length > 0 ? result.entities[0] : null;
    }

    function setLookup(formContext, account) {
        formContext.getAttribute(CONFIG.lookupField).setValue([{
            id:         account["accountid"],
            name:       account[CONFIG.displayField],
            entityType: "account"
        }]);
    }

    function clearLookup(formContext) {
        formContext.getAttribute(CONFIG.lookupField).setValue(null);
    }

    return { onAccountNumberChange };

})();

ZeusForm.PackagingType = (function () {

    /**
     * OnChange handler for cr744_erpbaseumshortdescription lookup.
     * Register this function on the field's OnChange event.
     * Pass execution context as first parameter (enable "Pass execution context as first parameter").
     *
     * @param {Xrm.Events.EventContext} executionContext
     */
    function onERPBaseUOMChange(executionContext) {
        var formContext = executionContext.getFormContext();

        var lookupField = formContext.getAttribute("cr744_erpbaseumshortdescription");
        var packagingTypeField = formContext.getAttribute("cr744_packagingtype");

        if (!lookupField || !packagingTypeField) {
            console.error("ZeusForm: One or more fields not found on the form.");
            return;
        }

        var lookupValue = lookupField.getValue();

        // If lookup is cleared, clear the packaging type field too
        if (!lookupValue || lookupValue.length === 0) {
            packagingTypeField.setValue(null);
            // cr744_packagingtype is a WATCHED spec column and setValue fires no OnChange, so the
            // edit-time warning would never hear about this. Tell it directly.
            ZeusForm.SpecRevision.refresh(formContext);
            return;
        }

        var selectedRecordId = lookupValue[0].id;

        // Clean the GUID (remove curly braces if present)
        selectedRecordId = selectedRecordId.replace(/[{}]/g, "");

        // Retrieve cr744_description from cr744_productuommaster using the selected record ID
        Xrm.WebApi.retrieveRecord(
            "cr744_productuommaster",
            selectedRecordId,
            "?$select=cr744_description"
        ).then(
            function success(record) {
                var description = record["cr744_description"] || "";
                packagingTypeField.setValue(description);
                // See the note above: a programmatic write to a watched column must re-evaluate the
                // spec-revision warning itself, because setValue raises no OnChange.
                ZeusForm.SpecRevision.refresh(formContext);
            },
            function error(err) {
                console.error("ZeusForm: Failed to retrieve UOM record. " + err.message);
                packagingTypeField.setValue(null);
            }
        );
    }

    return {
        onERPBaseUOMChange: onERPBaseUOMChange
    };

})();

// ─── Specification revision justification ─────────────────────────────────────

/*
 * A save that INCREMENTS the specification revision must carry a NEW Revision
 * Justification — "new" meaning different from the one that earned the current
 * revision. Leaving the previous reason in the box does not count.
 *
 * A product is created at revision 0, so nothing is demanded on create. The first
 * edit to a watched spec column takes it 0 -> 1, and that is the first save gated.
 *
 * WHY IT LIVES HERE AND NOT IN THE PCF
 * The columns that trigger the increment are on the General and Attributes tabs.
 * The Specification tab is the 6th of 6, and Dataverse does not instantiate controls
 * on tabs the user has not visited — so the Specification Documents PCF frequently
 * does not exist when the save happens. Only a form OnSave handler sees every save.
 *
 * HOW IT READS THE JUSTIFICATION
 * zp_infosheetrevreason is on this form as a hidden cell, and the PCF writes it THROUGH the
 * form attribute, so this handler simply reads it - value plus getIsDirty().
 *
 * It did not always work that way. The first attempt had the PCF publish a window.Zeus bridge
 * for this handler to call, assuming code components and form scripts share a global scope.
 * THEY DO NOT in this environment: the lookup always failed, so every save of a spec column was
 * blocked no matter what the user typed. Do not reintroduce such a bridge - route the value
 * through the form instead.
 *
 * SCOPE — a UX guard, not enforcement. Only this form. The Web API, the ERP
 * integration, cloud flows (including Auto Generate Product Dimensions) and imports
 * all still increment the revision with no justification. Making it a guarantee would
 * mean throwing from IncrementRevisionNumber, which would break those flows and every
 * bulk import — considered and deliberately not done.
 *
 * Register (with "Pass execution context as first parameter" TICKED — preventDefault
 * is unreachable without it):
 *   Form OnSave  ->  ZeusForm.SpecRevision.onSave
 *   Form OnLoad  ->  ZeusForm.onLoad   (already registered; it calls SpecRevision.attach, which
 *                    wires the edit-time warnings and the two BPF gates. BPF events have no
 *                    form-designer registration surface - script is the only route.)
 */

ZeusForm.SpecRevision = (function () {

    const JUSTIFICATION_COLUMN = "zp_infosheetrevreason";
    const NOTIFICATION_ID = "zeus_spec_revision_justification";

    /* Autosave. ZeusForm.preventAutoSave already cancels this mode, so evaluating the
       rule here would raise a blocking error for a save that was never going to happen
       — which reads as the form complaining at random. */
    const SAVE_MODE_AUTOSAVE = 70;

    /*
     * The columns whose change bumps the revision. This MUST mirror the filtering
     * attributes on the Zeus.Plugins.RevisionNumber.IncrementRevisionNumber step, or the
     * form nags on saves that increment nothing and waves through saves that do.
     *
     * Taken from the LIVE registration on 2026-08-10 (25 columns). This differs from the
     * list in RevisionNumberPlugin/README.md, which had drifted. To re-read the truth:
     *   pac org fetch -> sdkmessageprocessingstep, attribute "filteringattributes",
     *                    linked to plugintype where typename contains IncrementRevisionNumber
     */
    const WATCHED_COLUMNS = [
        "zp_name",
        "zp_productdescription",
        "zc_materialtype",
        "zc_packagingtypeumdescription",
        "cr744_packagingtype",
        "zp_packaging_primary_material",
        "zp_packaging_primary_materialbreakdown",
        "zp_packaging_secondary_material",
        "zp_packaging_secondary_materialbreakdown",
        "zp_packaging_tertiary_material",
        "zp_packaging_tertiary_materialbreakdown",
        "zp_attribute_application",
        "zp_attribute_brand",
        "zp_attribute_capacity",
        "zp_attribute_casedimh",
        "zp_attribute_casediml",
        "zp_attribute_casedimw",
        "zp_attribute_casequantity",
        "zp_attribute_certifications",
        "zp_attribute_color",
        "zp_attribute_countryoforigin",
        "zp_attribute_productdimensions",
        "zp_attribute_productweight",
        "zp_web_recycledpercentage",
        "zp_web_storagecondition"
    ];

    const MESSAGE =
        "This change raises the specification revision, so a NEW Revision Justification is "
        + "required. Open the Specification tab and REPLACE the text in the Revision "
        + "Justification box - the previous wording cannot be reused.";

    /* The Specification tab. This is the ONLY user-reachable place the justification can be typed:
       zp_infosheetrevreason IS on this form, but its cell sits on the HIDDEN document_generator tab,
       so getControl(JUSTIFICATION_COLUMN).setFocus() has nothing to focus. The user types into the
       Specification Documents PCF, which is the single cell on tab_6. Verified live 2026-08-12:
       tab_6, label "Specification", visible. Every use is null-guarded - if the form is ever
       re-laid-out this convenience stops working silently instead of throwing. */
    const SPEC_TAB = "tab_6";

    const FIELD_NOTICE_ID = "zeus_spec_revision_field";
    const DIALOG_TITLE = "A new Revision Justification is required";

    /* Kill switches. Every surface added here is advisory or presentational; if one misbehaves in
       the wild, flip a boolean and re-upload the web resource. The GATE is not switchable - it is
       preventDefault in onSave/onPreStageChange/onPreProcessStatusChange and nothing else. */
    const SURFACES = {
        fieldNotice: true,   // inline red message at each dirty watched field
        dialog: true,        // one modal per blocked attempt
        bpfGate: true        // pre-empt the BPF save so 0x80060369 is never raised
    };

    /* Which watched columns currently carry an inline notice, so they can be cleared again. */
    var noticedColumns = [];

    /* One modal at a time, however many times the user retries. */
    var dialogOpen = false;

    /* Which watched columns this save actually changes. Attributes absent from the form
       are skipped rather than assumed dirty: a column not on the layout cannot have been
       edited here. */
    function dirtyWatchedColumns(formContext) {
        var dirty = [];
        for (var i = 0; i < WATCHED_COLUMNS.length; i++) {
            var attribute = formContext.getAttribute(WATCHED_COLUMNS[i]);
            if (attribute && attribute.getIsDirty()) { dirty.push(WATCHED_COLUMNS[i]); }
        }
        return dirty;
    }

    /*
     * Has a NEW justification been written for the revision this save would create?
     *
     * Reads the FORM ATTRIBUTE. The PCF writes zp_infosheetrevreason through the form
     * (Xrm setValue) rather than out-of-band via the Web API, so the value is here, the platform
     * dirty-tracks it, and it is discarded if this save is cancelled.
     *
     * getIsDirty() is exactly the question being asked - "changed since this form loaded" - and it
     * resets itself when a save succeeds, so the next revision needs fresh wording with no
     * bookkeeping. Leaving the previous revision's text in place dirties nothing and therefore
     * does not satisfy the rule.
     *
     * FAILS OPEN. If the column is not on the form there is nothing to read, and a guard that
     * cannot evaluate must not brick the form - it warns loudly instead. That is deliberately the
     * opposite of the first attempt: an unverifiable mechanism silently blocking every save is
     * worse than a rule that visibly is not running.
     */
    function hasNewJustification(formContext) {
        var attribute = formContext.getAttribute(JUSTIFICATION_COLUMN);
        if (!attribute) {
            console.warn("ZeusForm.SpecRevision: '" + JUSTIFICATION_COLUMN + "' is not on this " +
                "form, so the rule cannot be evaluated and the save is being allowed. Add the " +
                "column to the form (a hidden cell is fine) to switch the rule back on.");
            return true;
        }

        return attribute.getIsDirty()
            && String(attribute.getValue() || "").trim() !== "";
    }

    /*
     * THE one predicate. All three gates ask this and none of them owns it, because two copies of
     * this rule drifting apart is how you get a form that blocks the ribbon Save and waves the BPF
     * through - or the reverse.
     *
     * Byte-for-byte the same decision the shipped onSave made: create exemption, then "no watched
     * column dirty", then "no new justification". Save mode is deliberately NOT part of it - that
     * is an OnSave-only concern, and the BPF events have no save mode to read.
     *
     * getFormType() === 1 is kept exactly as shipped rather than tightened to !== 2. The warning
     * surfaces use the stricter test (see canWarn); the ENFORCEMENT predicate is left alone so this
     * change cannot possibly alter which saves are blocked.
     */
    function isBlocked(formContext) {
        /* Create: the product is about to become revision 0. Nothing has been revised. */
        if (formContext.ui.getFormType() === 1) { return false; }

        /* No watched column changed => the plugin will not increment => the rule does not
           apply. This keeps ordinary saves (an image choice, a review date) unblocked. */
        if (dirtyWatchedColumns(formContext).length === 0) { return false; }

        return !hasNewJustification(formContext);
    }

    /* Only paint warnings on a real update form. Bulk edit (6), read-only (3), disabled (4) and
       read-optimized (11) must not sprout red field messages - and on any host where a bulk-edit
       form does run this library, a nag across many records would be indefensible. */
    function canWarn(formContext) {
        try { return formContext.ui.getFormType() === 2; } catch (e) { return false; }
    }

    /* The label the user actually sees, falling back to the logical name. A control on a tab the
       user has never opened is not instantiated, so there may be no label to read - hence the
       fallback rather than an assumption. */
    function labelFor(formContext, column) {
        try {
            var controls = formContext.getAttribute(column).controls;
            if (controls && controls.getLength && controls.getLength() > 0) {
                return controls.get(0).getLabel() || column;
            }
        } catch (e) { /* the logical name is a perfectly good fallback */ }
        return column;
    }

    function labelsFor(formContext, columns) {
        var labels = [];
        for (var i = 0; i < columns.length; i++) { labels.push(labelFor(formContext, columns[i])); }
        return labels;
    }

    // ---- surface: the inline notice at the field --------------------------------------------

    /*
     * A red message under each watched field this edit session changed.
     *
     * This is the surface the collapse cannot bury. The form notification bar folds into "You have
     * N notifications. Select to view." as soon as there is more than one - and this form already
     * carries two from other handlers - which is why the single actionable sentence has been
     * invisible. A control notification renders at the control, on the tab the user is working on.
     *
     * MUST BE NON-BLOCKING, and that is not a preference - it is what keeps the rest of this file
     * working. The first version used control.setNotification, on the stated premise that it is
     * advisory. It is not: Microsoft documents setNotification as marking the control INVALID, and
     * an invalid control makes UCI reject the save during form validation - which happens BEFORE
     * the OnSave pipeline runs. Since evaluate() paints these at EDIT time, the very first Save
     * press died with the platform's own "Cannot save due to invalid form", onSave never ran, and
     * the modal that explains what to do could never open. The surface meant to explain the block
     * had disabled the gate and replaced a useful sentence with an unexplained error.
     *
     * addNotification at RECOMMENDATION level is the documented non-blocking channel (ERROR level
     * blocks exactly like setNotification, so it must not be used here either). If a host does not
     * support it the field is simply left unannotated - the modal and the notification bar are the
     * channels that carry the instruction, and neither of them can stop a save.
     */
    function setFieldNotices(formContext, columns, message) {
        clearFieldNotices(formContext);
        if (!SURFACES.fieldNotice) { return; }
        for (var i = 0; i < columns.length; i++) {
            var attribute = formContext.getAttribute(columns[i]);
            if (!attribute || !attribute.controls) { continue; }
            attribute.controls.forEach(function (control) {
                if (typeof control.addNotification !== "function") { return; }
                try {
                    control.addNotification({
                        messages: [message],
                        notificationLevel: "RECOMMENDATION",
                        uniqueId: FIELD_NOTICE_ID
                    });
                } catch (e) { /* control not instantiated - nothing on screen to annotate */ }
            });
            noticedColumns.push(columns[i]);
        }
    }

    function clearFieldNotices(formContext) {
        for (var i = 0; i < noticedColumns.length; i++) {
            var attribute = formContext.getAttribute(noticedColumns[i]);
            if (!attribute || !attribute.controls) { continue; }
            attribute.controls.forEach(function (control) {
                try { control.clearNotification(FIELD_NOTICE_ID); } catch (e) { /* gone */ }
            });
        }
        noticedColumns = [];
    }

    // ---- remedy: put the box on screen ------------------------------------------------------

    /*
     * Focus the Specification TAB, never the justification control - see SPEC_TAB.
     *
     * Called ONLY from the modal's confirm callback, never automatically. Two reasons. Jumping tabs
     * automatically hides the inline notices this same code just painted on General/Attributes. And
     * the box the user lands in is PRE-FILLED with the previous revision's reason (the PCF sets
     * input.value from the record) and shows no inline error of its own, so an unexplained jump
     * lands them in front of something that looks already done. The modal says "replace the text"
     * first; only then is the jump helpful.
     *
     * Mounting the PCF here is safe: every writeFormField call site in index.ts sits behind a user
     * input/change/click listener, so a first render writes no form field and cannot dirty the
     * record or accidentally satisfy the very gate that just fired.
     */
    function focusSpecTab(formContext) {
        try {
            var tab = formContext.ui.tabs.get(SPEC_TAB);
            if (tab && (!tab.getVisible || tab.getVisible())) {
                if (tab.setDisplayState) { tab.setDisplayState("expanded"); }
                tab.setFocus();
            }
        } catch (e) {
            console.warn("ZeusForm.SpecRevision: could not focus '" + SPEC_TAB + "'.", e);
        }
    }

    // ---- the message ------------------------------------------------------------------------

    function blockedText(formContext, dirty) {
        var labels = labelsFor(formContext, dirty);
        return "These fields changed, which raises the specification revision:\n\n    "
             + labels.join("\n    ")
             + "\n\nOpen the Specification tab and REPLACE the text in the Revision Justification "
             + "box with a new reason, then try again. The box already holds the previous "
             + "revision's wording and reusing it does not count.";
    }

    /*
     * One modal per blocked attempt.
     *
     * Why a modal at all: on the ribbon Save path a cancelled save is completely SILENT today, and
     * the form notification that explains it is folded into a collapsed bar. This is the only
     * channel guaranteed to be read. Why not at edit time: an alert on blur of any of 25 fields
     * would make data entry unusable and would train people to dismiss dialogs unread.
     *
     * Raised AFTER preventDefault, never before - preventDefault must be the synchronous first act
     * of a blocking branch, and an OnSave handler that returns a promise is not honoured unless it
     * is registered as async.
     */
    function announce(formContext, dirty) {
        if (!SURFACES.dialog) { return; }
        if (dialogOpen) { return; }
        if (typeof Xrm === "undefined" || !Xrm.Navigation
            || typeof Xrm.Navigation.openAlertDialog !== "function") {
            /* Was a silent return. A missing dialog is indistinguishable from a missing deploy from
               the outside, so say which one it is. */
            console.warn("ZeusForm.SpecRevision: Xrm.Navigation.openAlertDialog is unavailable on "
                + "this host, so the blocked save is explained only by the notification bar and the "
                + "inline field messages.");
            return;
        }

        dialogOpen = true;
        /* Belt and braces: if the promise never settles on some host, one stuck dialog must not
           silence every future one for the rest of the session. */
        var safety = window.setTimeout(function () { dialogOpen = false; }, 30000);
        var release = function () { window.clearTimeout(safety); dialogOpen = false; };

        /*
         * DEFERRED BY ONE TICK, deliberately.
         *
         * This is called from inside OnSave / OnPreStageChange, while the platform is still
         * unwinding the event it owns the modal host for, and a dialog requested in that window can
         * be dropped without an error - the promise simply never appears and nothing is logged.
         * preventDefault has already run SYNCHRONOUSLY above, so nothing about the block depends on
         * this timer; only the explanation does. The dirty list is captured now rather than re-read
         * later so the text cannot describe a form state the user has since moved on from.
         */
        window.setTimeout(function () { openDialog(formContext, dirty, release); }, 0);
    }

    function openDialog(formContext, dirty, release) {
        try {
            var promise = Xrm.Navigation.openAlertDialog({
                title: DIALOG_TITLE,
                text: blockedText(formContext, dirty),
                confirmButtonLabel: "Take me there"
            });
            if (promise && typeof promise.then === "function") {
                promise.then(
                    function () { release(); focusSpecTab(formContext); },
                    function (e) {
                        /* Logged, not swallowed: a refusal here is the difference between "the fix
                           is working" and "the fix silently does nothing", and the inline field
                           notices are what the user is left with. */
                        console.warn("ZeusForm.SpecRevision: the alert dialog was refused. The "
                            + "inline field messages are the remaining channel.", e);
                        release();
                    }
                );
            } else {
                release();
            }
        } catch (e) {
            console.warn("ZeusForm.SpecRevision: alert dialog unavailable.", e);
            release();
        }
    }

    // ---- edit-time evaluation ----------------------------------------------------------------

    /*
     * Re-paint the advisory surfaces from the same two facts the gate uses, so they can never
     * disagree with it. Called on every watched-column OnChange, and by refresh() for the
     * programmatic writes that raise no OnChange at all.
     */
    function evaluate(formContext) {
        if (!canWarn(formContext)) { return; }

        var dirty = dirtyWatchedColumns(formContext);
        if (dirty.length === 0 || hasNewJustification(formContext)) {
            /* Cleared unconditionally, not only when something was painted: this is what takes the
               red messages down again once the justification has been typed. */
            clearFieldNotices(formContext);
            formContext.ui.clearFormNotification(NOTIFICATION_ID);
            stopSatisfiedWatch();
            return;
        }

        setFieldNotices(formContext, dirty, MESSAGE);
        startSatisfiedWatch(formContext);
    }

    /*
     * ---- the satisfied-watch -------------------------------------------------------------------
     *
     * A short poll that runs ONLY while a message is on screen, and only to take it down again.
     *
     * WHY A POLL, when there is an OnChange subscription on the justification. The justification is
     * typed into the Specification Documents PCF, which writes it with attribute.setValue. setValue
     * raises NO OnChange, so the control has to call fireOnChange by hand - and a browser holding a
     * cached older bundle of that control does not. When that happens the notice is correct at the
     * moment it is painted and then never comes down, and the only way anyone found to clear it was
     * to go back and re-edit the field that raised it. That is precisely the round trip this rule
     * is meant to remove, so the surface must not depend on any single component being current.
     *
     * SAFE BY CONSTRUCTION: it starts only after a message is painted, it stops the moment the rule
     * is satisfied or the record is saved, it gives up after MAX_TICKS either way, and evaluate()
     * is the only thing it calls - so a poll that ran forever would still decide nothing. It never
     * blocks a save and never writes a value.
     */
    var satisfiedTimer = null;
    var satisfiedTicks = 0;
    const WATCH_INTERVAL_MS = 700;
    const WATCH_MAX_TICKS = 260;          // ~3 minutes, then the user is on their own OnChange again

    function startSatisfiedWatch(formContext) {
        if (satisfiedTimer !== null) { return; }
        satisfiedTicks = 0;
        satisfiedTimer = window.setInterval(function () {
            satisfiedTicks++;
            if (satisfiedTicks > WATCH_MAX_TICKS) { stopSatisfiedWatch(); return; }
            /* evaluate() clears the surfaces and calls stopSatisfiedWatch() itself once the
               justification is there, so this needs no second copy of the rule. */
            try { evaluate(formContext); }
            catch (e) { console.warn("ZeusForm.SpecRevision: watch tick failed.", e); stopSatisfiedWatch(); }
        }, WATCH_INTERVAL_MS);
    }

    function stopSatisfiedWatch() {
        if (satisfiedTimer === null) { return; }
        window.clearInterval(satisfiedTimer);
        satisfiedTimer = null;
    }

    function onWatchedChange(executionContext) {
        try { evaluate(executionContext.getFormContext()); }
        catch (e) { console.warn("ZeusForm.SpecRevision: evaluate failed.", e); }
    }

    // ---- gate 1: the form's own save (ribbon, Save & Close, code) ----------------------------

    function onSave(executionContext) {
        var formContext = executionContext.getFormContext();
        var eventArgs = executionContext.getEventArgs();

        /* Autosave is already being cancelled by preventAutoSave — do not pile an error
           notification, or a modal, on top of a save that was never going to happen. THIS EARLY
           RETURN IS LOAD-BEARING IN BOTH DIRECTIONS: it is only safe because preventAutoSave
           cancels every mode-70 save unconditionally (org isautosaveenabled = Yes). Never make
           preventAutoSave conditional without revisiting this line. */
        if (eventArgs.getSaveMode() === SAVE_MODE_AUTOSAVE) { return; }

        if (!isBlocked(formContext)) {
            formContext.ui.clearFormNotification(NOTIFICATION_ID);
            clearFieldNotices(formContext);
            stopSatisfiedWatch();
            return;
        }

        var dirty = dirtyWatchedColumns(formContext);

        /* Another handler got there first - this handler is 5th of 5, and validateVolumeWeight
           (4th) calls preventDefault with no save-mode check. Our instruction is still true, so
           paint it; but do NOT escalate it to a modal, because satisfying it would not let the
           save through and a confident half-instruction is worse than none. */
        if (typeof eventArgs.isDefaultPrevented === "function" && eventArgs.isDefaultPrevented()) {
            console.warn("ZeusForm.SpecRevision: another OnSave handler had already cancelled this "
                + "save, so the instruction is shown without a dialog - satisfying this rule alone "
                + "would not let the save through.");
            paintBlocked(formContext, dirty);
            return;
        }

        /* preventDefault FIRST and synchronously. Everything after it is presentation. */
        eventArgs.preventDefault();
        paintBlocked(formContext, dirty);
        announce(formContext, dirty);
    }

    /*
     * The two non-modal surfaces, isolated from each other and from the modal.
     *
     * Painting used to be three bare statements in a row, so a throw from the first - a host that
     * dislikes a notification id, a control mid-teardown - silently cost the user the other two,
     * including the only surface that says what to do next. Each is now independent.
     */
    function paintBlocked(formContext, dirty) {
        try { formContext.ui.setFormNotification(MESSAGE, "ERROR", NOTIFICATION_ID); }
        catch (e) { console.warn("ZeusForm.SpecRevision: form notification failed.", e); }
        try { setFieldNotices(formContext, dirty, MESSAGE); startSatisfiedWatch(formContext); }
        catch (e) { console.warn("ZeusForm.SpecRevision: field notices failed.", e); }
    }

    // ---- gate 2 and 3: the BPF buttons, BEFORE the save they would trigger -------------------

    /*
     * WHY THESE EXIST.
     *
     * Clicking "Next Stage" on a dirty form makes the BPF save the main form and await it. When
     * onSave cancelled that save the platform raised a hard modal —
     *   "Unable to save form data due to web resource registered onSave invoking preventDefault.
     *    Error code: 0x80060369"
     * — naming no field, no rule and no remedy, while the real instruction sat in a collapsed
     * notification bar. Cancelling the STAGE CHANGE instead means that save is never issued, so
     * there is no prevented save for the platform to complain about.
     *
     * Microsoft documents preventDefault on OnPreStageChange as: the stage navigation is not
     * processed; "The save of the main form will not be processed. If the main form was in a dirty
     * state, it would remain in a dirty state."; OnStageChange handlers are not invoked. A save the
     * platform documents as cancellable from this event has not been issued yet - that is the whole
     * design. Unified Interface only, which is what this org runs.
     *
     * TWO events, not one. OnPreStageChange covers Next Stage / Move to previous stage / Set Active
     * Stage. It does NOT cover FINISH, which changes the process INSTANCE STATUS - and on the last
     * stage (ERP Upload) Finish is the flyout's primary button. Its own reference carries the
     * identical sentence about the main form save, so Finish issues a save too and would still
     * raise 0x80060369 if left ungated.
     *
     * Direction is deliberately not checked: a backwards move saves the dirty form as well and
     * would fail in exactly the same way.
     *
     * SAFE UNDER EITHER ORDERING. If the docs are right, the block happens pre-save and the dialog
     * disappears. If this host were actually save-first, the save is blocked by onSave and the
     * stage change aborts - these handlers are then inert, not harmful. Do not upgrade that to a
     * claim that no ordering exists in which the platform dialog and ours both appear.
     */
    function onPreStageChange(executionContext) { gateStageEvent(executionContext); }
    function onPreProcessStatusChange(executionContext) { gateStageEvent(executionContext); }

    function gateStageEvent(executionContext) {
        var formContext = executionContext.getFormContext();
        var eventArgs = executionContext.getEventArgs();

        if (!isBlocked(formContext)) {
            formContext.ui.clearFormNotification(NOTIFICATION_ID);
            clearFieldNotices(formContext);
            stopSatisfiedWatch();
            return;
        }

        var dirty = dirtyWatchedColumns(formContext);

        eventArgs.preventDefault();
        paintBlocked(formContext, dirty);

        /* A modal is right here: the user asked for a stage change and did not get one, and we just
           pre-empted the platform's own dialog so nothing is competing for the modal host. */
        announce(formContext, dirty);
    }

    // ---- registration ------------------------------------------------------------------------

    /*
     * Attach the advisory watchers and the BPF gates.
     *
     * IDEMPOTENT BY REMOVE-THEN-ADD, which is why every handler is a named module function rather
     * than an anonymous closure - remove* matches on reference. Deliberately NOT a "have I
     * registered?" module flag: the script instance survives record navigation while the handler
     * registrations do not, so a latch would silently disable the whole feature on the second
     * record the user opens.
     *
     * NOTE what is NOT here: a closing evaluate() to paint the initial state. Two other OnLoad
     * handlers (calculateDynamicCompletion, setfieldvalue) run BEFORE this one, and if either
     * writes a watched column, that line would paint a red "enter a new justification" message on
     * every load of every product for something the user never did.
     */
    function attach(formContext) {
        noticedColumns = [];
        /* The script instance survives record navigation; a timer pointed at the previous record's
           formContext must not. */
        stopSatisfiedWatch();

        for (var i = 0; i < WATCHED_COLUMNS.length; i++) {
            var attribute = formContext.getAttribute(WATCHED_COLUMNS[i]);
            if (!attribute || typeof attribute.addOnChange !== "function") { continue; }
            if (typeof attribute.removeOnChange === "function") {
                try { attribute.removeOnChange(onWatchedChange); } catch (e) { /* no-op */ }
            }
            attribute.addOnChange(onWatchedChange);
        }

        /* The justification itself. Typing a new reason is the OTHER fact evaluate() reads, so
           without this the red field notices stay up until the user goes back and re-touches the
           column that triggered the block - which is exactly the round trip this listener removes.
           The PCF writes this column with setValue and then calls fireOnChange by hand (setValue
           alone raises nothing), so this handler is what hears it. */
        var justification = formContext.getAttribute(JUSTIFICATION_COLUMN);
        if (justification && typeof justification.addOnChange === "function") {
            if (typeof justification.removeOnChange === "function") {
                try { justification.removeOnChange(onWatchedChange); } catch (e) { /* no-op */ }
            }
            justification.addOnChange(onWatchedChange);
        }

        if (SURFACES.bpfGate) { registerBpfGate(formContext, 0); }
    }

    /*
     * Wire the two BPF gates.
     *
     * RETRIES, because the failure mode is invisible. formContext.data.process may not be populated
     * at OnLoad on a host that renders the process flyout asynchronously, and if registration is
     * skipped the ONLY symptom is that the platform's 0x80060369 dialog is still there - which
     * reads exactly like "the fix was never deployed". A console probe run by hand after load
     * cannot reproduce that timing, so the code has to handle it.
     *
     * Must never throw: attach() is called from the same OnLoad that installs the autosave guard.
     */
    function registerBpfGate(formContext, attempt) {
        var process = formContext && formContext.data && formContext.data.process;

        if (!process || typeof process.addOnPreStageChange !== "function") {
            if (attempt < 5) {
                window.setTimeout(function () {
                    registerBpfGate(formContext, attempt + 1);
                }, 500 * (attempt + 1));
                return;
            }
            console.warn("ZeusForm.SpecRevision: OnPreStageChange is unavailable on this form after "
                + "5 attempts. The BPF path falls back to the OnSave gate, which means a stage "
                + "change on a dirty specification column will still raise the platform's "
                + "0x80060369 dialog.");
            return;
        }

        try {
            if (typeof process.removeOnPreStageChange === "function") {
                process.removeOnPreStageChange(onPreStageChange);
            }
            process.addOnPreStageChange(onPreStageChange);

            /* Finish / Abandon / Reactivate. Registered separately because it is a different event
               with a different availability history - a host that lacks it must still get the
               stage gate. */
            if (typeof process.addOnPreProcessStatusChange === "function") {
                if (typeof process.removeOnPreProcessStatusChange === "function") {
                    process.removeOnPreProcessStatusChange(onPreProcessStatusChange);
                }
                process.addOnPreProcessStatusChange(onPreProcessStatusChange);
            } else {
                console.warn("ZeusForm.SpecRevision: addOnPreProcessStatusChange is unavailable, so "
                    + "the BPF Finish button is ungated and can still raise 0x80060369.");
            }

            console.log("ZeusForm.SpecRevision: BPF gate registered (attempt " + attempt + ").");
        } catch (e) {
            console.warn("ZeusForm.SpecRevision: registering the BPF gate failed; that path is "
                + "ungated and will still raise 0x80060369.", e);
        }
    }

    return {
        onSave: onSave,
        onPreStageChange: onPreStageChange,
        onPreProcessStatusChange: onPreProcessStatusChange,

        /* Called from ZeusForm.onLoad. */
        attach: attach,

        /* Called by any code that writes a WATCHED column with setValue - setValue raises no
           OnChange, so the warning cannot hear about it otherwise. See
           ZeusForm.PackagingType.onERPBaseUOMChange, which writes cr744_packagingtype. Also handy
           from the console. Never load-bearing: it only repaints advisory surfaces. */
        refresh: function (formContext) {
            try { evaluate(formContext); }
            catch (e) { console.warn("ZeusForm.SpecRevision.refresh failed.", e); }
        },

        /* Exposed for the console: which watched columns are currently dirty, and what the gates
           would decide right now. Diagnosing "why did it block me?" otherwise means guessing
           across two tabs of fields.
             ZeusForm.SpecRevision.debugDirtyColumns(Xrm.Page)
             ZeusForm.SpecRevision.debugIsBlocked(Xrm.Page)   */
        debugDirtyColumns: function (formContext) {
            return dirtyWatchedColumns(formContext);
        },
        debugIsBlocked: function (formContext) {
            return isBlocked(formContext);
        }
    };

})();


// ─── AI enrichment flag ───────────────────────────────────────────────────────

/*
 * A HUMAN edit to the Long Description retires the "Is AI Enriched" badge.
 *
 * zc_is_ai_enriched marks a product whose copy was written by the enrichment process, which
 * fills zp_stocklongdescription with an <!-- SEO_META ... --> block plus HTML paragraphs (and
 * zp_stockshortdescription with the one-line summary). Once a person rewrites that text by hand
 * the flag is a lie, so this clears it. The change rides the user's next Save - nothing is
 * written immediately, and cancelling the save discards it like any other edit.
 *
 * FRONT END ONLY, deliberately. A field OnChange fires for a user typing into the control; Xrm
 * setValue does NOT raise it unless the caller also calls fireOnChange(), and nothing in this
 * file does so for this column. Server-side writers - the enrichment process itself, the ERP
 * integration, cloud flows and bulk imports - never load a form at all, so the run that SETS the
 * flag cannot trip the rule that clears it.
 *
 * SCOPE - this form only, the same caveat SpecRevision carries above. A Web API or import update
 * to the long description leaves the flag alone. Making that a guarantee needs a plugin on
 * Update of zp_product, which would also have to whitelist the enrichment process's own write;
 * deliberately not done here.
 *
 * Unlike SpecRevision, this is NOT wired from ZeusForm.onLoad - it is one registration on one
 * field, so it is declared in the form designer where it is visible to whoever opens the form
 * next. Nothing above this line changes.
 *
 * Register (with "Pass execution context as first parameter" TICKED):
 *   zp_stocklongdescription  OnChange  ->  ZeusForm.AiEnrichment.onLongDescriptionChange
 */

ZeusForm.AiEnrichment = (function () {

    const FLAG_COLUMN = "zc_is_ai_enriched";

    /*
     * Clear the flag - but only if it is actually set.
     *
     * The early return matters: without it, editing the long description on a product that was
     * never enriched would dirty zc_is_ai_enriched for nothing, sending a pointless column on
     * every save and leaving an unsaved-changes prompt the user cannot explain.
     */
    function clearFlag(formContext) {
        var flag = formContext.getAttribute(FLAG_COLUMN);

        /* Fails open and loud, deliberately: the flag lives in the form HEADER, and a re-layout
           that drops it should log rather than throw inside an OnChange. */
        if (!flag) {
            console.warn("ZeusForm.AiEnrichment: '" + FLAG_COLUMN + "' is not on this form, so it "
                + "cannot be cleared. Add the column - a header cell or a hidden cell is fine.");
            return;
        }

        if (flag.getValue() !== true) { return; }

        flag.setValue(false);

        /* The header control is editable today, but field security or a business rule that later
           locks it would drop the change from the payload under the default "dirty" submit mode.
           Only reached when the value actually changed, so this never submits a no-op. */
        if (typeof flag.setSubmitMode === "function") { flag.setSubmitMode("always"); }
    }

    /* OnChange handler for zp_stocklongdescription. */
    function onLongDescriptionChange(executionContext) {
        try {
            clearFlag(executionContext.getFormContext());
        } catch (e) {
            /* Never let a cosmetic rule break the field's other handlers. */
            console.error("ZeusForm.AiEnrichment: failed to clear " + FLAG_COLUMN + ".", e);
        }
    }

    return {
        onLongDescriptionChange: onLongDescriptionChange,

        /* Console: ZeusForm.AiEnrichment.debugClear(Xrm.Page) */
        debugClear: function (formContext) { clearFlag(formContext); }
    };

})();
