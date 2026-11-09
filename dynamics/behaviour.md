# Zeus Product (zp_product) behaviour in Dynamics, for rebuild in the new PIM

Source: forms/scripts/rules/flows exported from Dataverse. Read-only analysis; nothing was run or called.

**Conventions**
- Fields are written `dynamics_name` -> `new_code` where `mapping.json` / `mapping-with-prices.json` has one (e.g. `zp_name` -> `sku`). The mapping swaps the two description fields: `zp_stockshortdescription` -> `name`, `zp_stocklongdescription` -> `short_description`. Dynamics "long description" is the new PIM's `short_description`.
- Price fields (`zp_lastcost`, `zp_invoiceprice`, `zp_attribute_sellprice`, ...) are dropped in `mapping.json` ("pricing out of PIM scope") but exist in `mapping-with-prices.json`; codes below come from the latter.
- `zp_status` (code `zeus_status`) values per `schema.json`: **128700000 Draft, 128700001 Buyer Reviewing, 128700002 QA Reviewing, 128700003 ERP Upload, 128700004 Submitted.** (The brief said 128700001 = Submitted; the schema says otherwise, and the view "Submitted Zeus Products" filters on 128700001. See section 7.)
- "Main form" = form "Main" (39f9fdba, the one with the most scripts). "Zeus Products form" = form abd55dd2. "Portal form" = "Zeus Product-Portal Form" (5696cc5b).

---

## 1. Approval process: "Supplier Stock Registration Process" (business process flow)

- Id `01daf5ce-8db9-4a51-a070-7224e061c193`, table `zp_product`, Activated, **auto-starts on create** (triggeroncreate = true).
- Stage order (single linear path; no branches, no conditions, no gating expressions):
  1. **Draft** (`6e7b831d`) -> Buyer Review
  2. **Buyer Review** (`d466a6ce`) -> QA Review
  3. **QA Review** (`0b954852`) -> ERP Upload
  4. **ERP Upload** (`887fa9e0`) -> last stage (Finish)
- Every stage has exactly one step, labelled "Status", bound to `zp_status` (`zeus_status`), and it is **not required** (`isProcessRequired = false`) in all four stages. The BPF itself requires nothing; it only shows the Status field in each stage.
- **How `zp_status` relates to stages.** The first four status values match the stage names (Draft, Buyer Reviewing, QA Reviewing, ERP Upload) and Submitted (128700004) follows. **Nothing in the export links them**: no plugin, flow, business rule or script on zp_product sets `zp_status` or moves the stage. The only `moveNext` calls are in the Supplier Registration part of `rit_supplierregistration.js`, which is not wired to any zp_product form (section 3). Status is a user-edited picklist; the stage is moved by the user clicking Next Stage / Finish. Treat them as two independent pieces of state that users keep in step by hand.
- **What the process does enforce (all client-side):**
  - Business rule "If Status equal Buyer Review make fields mandatory" (section 2.1): while the active stage is Buyer Review, 10 fields are required.
  - `ZeusForm.SpecRevision` (section 3.3): Next Stage / Finish (`OnPreStageChange`, `OnPreProcessStatusChange`) and Save are cancelled when a revision-driving spec field was edited without a new Revision Justification.
- Rebuild: a `zeus_status` select plus an ordered stage model (Draft, Buyer Review, QA Review, ERP Upload) where entering Buyer Review turns on the required fields and forward moves are blocked by the revision-justification rule. Ambiguity: whether users were meant to keep Status = stage; the export cannot say.

---

## 2. Business rules

Six process rows exist: three distinct business rules (one stored twice, client + server) plus the BPF and the classic workflow (section 6). All Activated unless noted.

### 2.1 "If Status equal Buyer Review make fields mandatory" (client-side, form)
- Trigger: form load and BPF stage change (the condition reads the active process/stage, not a field value).
- Condition: active process id = `01daf5ce-...` (Supplier Stock Registration Process) **and** active stage id = `d466a6ce-...` (Buyer Review). Despite the name it checks the *stage*, not `zp_status`.
- Effect, TRUE: set **required** on the 10 fields below. ELSE: set required level **none** on the same 10 (outside Buyer Review they are never required, even if something else made them so).

| # | Dynamics field | New code | Label |
|---|---|---|---|
| 1 | `zp_supplieraccount` | `supplieraccount` | Supplier Account |
| 2 | `zp_leadperiod` | `leadperiod` | Lead Period |
| 3 | `zp_web_webopenitem` | `web_webopenitem` | Web Open Item |
| 4 | `zp_lastcost` | `lastcost` (price, out of scope) | Last Cost |
| 5 | `zp_stockshortdescription` | `name` | Stock Short Description |
| 6 | `zp_stocklongdescription` | `short_description` | Stock Long Description |
| 7 | `zp_attribute_zeusbarcode` | `zeusbarcode` | Zeus Barcode |
| 8 | `zp_web_sellingasfsc` | `web_sellingasfsc` | Selling As FSC |
| 9 | `zp_attribute_sellingunit` | `sellingunit` | Selling Unit |
| 10 | `zp_invoiceprice` | `invoiceprice` (price, out of scope) | Invoice price |

- Quirk in the generated code: the rule returns without doing anything if **any** of the 10 fields is not on the current form, or if there is no active process/stage. Only the **Zeus Products form** carries all 10 (it has the Pricing section). The **Main form** has no `zp_lastcost` / `zp_invoiceprice`, and the Portal form lacks several, so on those forms the rule is a no-op. Effective behaviour today: required-at-Buyer-Review applies on the Zeus Products form only. If prices stay out of the new PIM, the enforceable list is the 8 non-price fields (product-owner decision).

### 2.2 "Procurement - Auto set Unique Code to Stock Code if blank"
- Stored twice: a Definition row (client, form) and an Activation row (**server-side, real-time, pre-operation**; fires on **create** and on **update of `zp_name`**).
- Condition: `zp_name` (`sku`) is empty.
- Effect: set `zp_name` = `zc_uniquestockcode` (`uniquestockcode`). `uniquestockcode` is read-only on the Main/Portal forms, so it is populated by integration/import. Net rule: **SKU defaults to the Unique Stock Code when blank.**

### 2.3 "Supplier Registration - hide show if Pallet Type is Not Applicable" (client, form)
- Trigger: form load and change of `zp_web_pallettype` (`web_pallettype`).
- Condition: `zp_web_pallettype` = **128700003 (Not Applicable)**. Other values: 128700000 Standard, 128700001 Euro, 128700002 Other.
- Effect: THEN hide these 5 fields; ELSE show them. Show/hide only; values are not cleared: `zp_attribute_palletquantity` (`palletquantity`), `zp_attribute_quantityperlayer` (`quantityperlayer`), `zp_attribute_layerquantity` (`layerquantity`), `zp_attribute_palletgrossweight` (`palletgrossweight`), `zp_attribute_palletheight` (`palletheight`).
- Guard: no effect if any of the 6 fields is missing from the form. All six are on Main, Zeus Products and Portal forms.
- A superseded script `toggleFieldVisibility` in `rit_supplierregistration.js` does the same for `palletquantity` only; it is not registered anywhere.

---

## 3. Form scripts

Libraries per form (formxml): **Main**: `rit_supplierregistration`, `zc_functiontoggleEnvironmentalOtherjs`, `zc_zeus_product_form.js`, `zc_netweightandgross`. **Zeus Products**: `rit_supplierregistration` only. **Portal**: `rit_supplierregistration` loaded, **no handlers registered** (inert).

### 3.1 Registered handlers (what actually runs)

**Main form**
| Event | Order | Handler | Enabled |
|---|---|---|---|
| OnLoad | 1 | `setfieldvalue` | **disabled** |
| OnLoad | 2 | `calculateDynamicCompletion` | yes |
| OnLoad | 3 | `ZeusForm.onLoad` | yes |
| OnSave | 1 | `setfieldvalue` | yes |
| OnSave | 2 | `RemoveSpace` | yes |
| OnSave | 3 | `ZeusForm.preventAutoSave` | yes |
| OnSave | 4 | `validateVolumeWeight` | yes |
| OnSave | 5 | `ZeusForm.SpecRevision.onSave` | yes |
| OnChange brand, capacity, color, thickness | | `setfieldvalue` | yes |
| OnChange `zc_supplieraccountnumber` | | `ZeusForm.SupplierLookup.onAccountNumberChange` | yes |
| OnChange `cr744_erpbaseumshortdescription` | | `ZeusForm.PackagingType.onERPBaseUOMChange` | yes |
| OnChange `zp_stocklongdescription` | | `ZeusForm.AiEnrichment.onLongDescriptionChange` | yes |

**Zeus Products form**
| Event | Handler | Enabled |
|---|---|---|
| OnLoad | `SetFieldReadonly` | **disabled** |
| OnLoad | `setfieldvalue`, `calculateDynamicCompletion` | yes |
| OnChange brand/capacity/color/thickness | `setfieldvalue` | yes |
| OnSave | `setfieldvalue`, `RemoveSpace` | yes |

### 3.2 `rit_supplierregistration.js` (a shared library; most of it belongs to a different "Supplier Registration" table)

Wired to zp_product forms:
1. **`setfieldvalue` - build the Stock Long Description** (`short_description`). Reads the **saved** record from the Web API (`zp_attribute_brand`, `_capacity`, `_color`, `_thickness`, `zp_stockshortdescription`), joins the non-empty values with one space in that order, skipping blank / "N/A" / "NA" (trimmed, case-insensitive), writes the result into the form's `zp_stocklongdescription`. Does nothing for an unsaved record. Runs on change of brand/capacity/color/thickness and on save (disabled on load on Main). Caveat: it reads the saved row, not the in-form values, so the result lags one save behind. Intended rule to re-implement: `short_description = join(' ', [brand, capacity, color, thickness, name] excluding blank/N/A)`. It overwrites any hand-typed value on every save; the AI-enrichment handler (3.3) only clears the `is_ai_enriched` flag on a manual edit.
2. **`RemoveSpace`** (OnSave): `zp_name` (`sku`) has **all whitespace removed** (`\s+` -> ''). SKU must not contain spaces.
3. **`calculateDynamicCompletion`** (OnLoad): counts every distinct bound attribute with a control on the form; percent = non-empty / total * 100, rounded; shows an INFO form notification "Completion: N%". It uses truthiness, so `0` and `false` count as empty. Rebuild as a completeness meter over visible fields.
4. **`SetFieldReadonly`** (Zeus Products OnLoad, **disabled**): disables every control when the active stage name is "ERP Upload". Intent = lock the record at ERP Upload. Not active today.

Present in the file but **not registered on any zp_product form** (they serve the `rit_supplierregistration` table whose BPF stages are New / Supplier / Buyer / Head Procurement / Quality / Finance; do not confuse with the product BPF): `DisableFormControls` (role-based lock-down), `TabControlsMandatory` (tab_3 required at stage "Buyer"), `toggleSubgridVisibility`, `AccountLookup_OnChange`, `setOrganisationFromAccount`, `filterContactByAccount`, `populateContactDetails`, `AutoFillOnLoad` (account -> contact -> email/phone/VAT auto-fill), `moveBpfToSupplierStage`, `autoAdvanceFromSupplierOnLoad`, `RitSupplierRegistrationBpf` (per-stage required fields; Buyer stage needs >= 1 product-structure row), `clearNotificationIfHasValue`, `toggleFieldVisibility`. All [skip].

### 3.3 `zc_zeus_product_form_js.js` (namespace `ZeusForm`, Main form only)
1. **`ZeusForm.onLoad`**: registers `preventAutoSave`; calls `SpecRevision.attach` (try/catch: a failure only loses the edit-time warnings).
2. **`ZeusForm.preventAutoSave`**: cancels any save with save mode 70 (autosave). Users must save explicitly.
3. **`ZeusForm.SupplierLookup.onAccountNumberChange`** (OnChange `zc_supplieraccountnumber` = `supplieraccountnumber`): needs `zp_zeusentity` (`zeusentity`) set, else returns. Looks up an `account` where `rit_accountcode` = the trimmed typed number **and** `zp_zaccounttype` = 911490000 (supplier account type) **and** the account's Zeus entity master = the product's Zeus entity; takes the first match and sets the `zp_supplieraccount` (`supplieraccount`) lookup. No match: lookup left untouched (not cleared). The same logic runs server-side in flow #2 (section 5).
4. **`ZeusForm.PackagingType.onERPBaseUOMChange`** (OnChange `cr744_erpbaseumshortdescription` = `erpbaseumshortdescription`, lookup to the UoM master): sets `cr744_packagingtype` (`packagingtype`, read-only) to the selected UoM record's `cr744_description`; clearing the lookup clears `packagingtype`. Then refreshes the revision warning.
5. **`ZeusForm.SpecRevision`** (revision-justification rule):
   - Watched columns in the script (25): `zp_name, zp_productdescription, zc_materialtype, zc_packagingtypeumdescription, cr744_packagingtype, zp_packaging_primary_material, zp_packaging_primary_materialbreakdown, zp_packaging_secondary_material, zp_packaging_secondary_materialbreakdown, zp_packaging_tertiary_material, zp_packaging_tertiary_materialbreakdown, zp_attribute_application, zp_attribute_brand, zp_attribute_capacity, zp_attribute_casedimh, zp_attribute_casediml, zp_attribute_casedimw, zp_attribute_casequantity, zp_attribute_certifications, zp_attribute_color, zp_attribute_countryoforigin, zp_attribute_productdimensions, zp_attribute_productweight, zp_web_recycledpercentage, zp_web_storagecondition`. The plugin watches 32 (section 4).
   - Rule: on **update** (form type 2; create is exempt because the product starts at revision 0), if **any** watched column is dirty, the save must also carry a **new, non-blank `zp_infosheetrevreason`** (`infosheetrevreason`, "Revision Justification") changed in this session. Re-using the previous text does not count. If the column is not on the form the rule fails open.
   - Gates, all using one predicate: Form OnSave (skips autosave; cancels the save), BPF `OnPreStageChange` (Next/Previous/Set Active stage) and `OnPreProcessStatusChange` (Finish/Abandon/Reactivate), which cancel the move before the platform's own error (0x80060369) appears.
   - Messages: form notification ERROR "This change raises the specification revision, so a NEW Revision Justification is required. Open the Specification tab and REPLACE the text in the Revision Justification box - the previous wording cannot be reused." Alert dialog titled "A new Revision Justification is required", listing the changed field labels, button "Take me there" which expands/focuses the Specification tab (`tab_6`). Non-blocking inline RECOMMENDATION notices on each dirty watched field, cleared by a 700 ms poll (max ~3 min) once the justification is typed.
   - It is a **UX guard, not enforcement**: Web API, ERP integration, flows and imports still increment the revision without a justification.
6. **`ZeusForm.AiEnrichment.onLongDescriptionChange`** (OnChange `zp_stocklongdescription`): if `zc_is_ai_enriched` (`is_ai_enriched`) is true, set it to false (submit mode "always"). Only a human edit through the form triggers it; programmatic writes (the enrichment process) do not. Meaning: hand-editing the description retires the "AI enriched" badge.

### 3.4 `zc_netweightandgross.js` (Main OnSave, `validateVolumeWeight`)
- Reads `zc_VolumeBaseUM` (logical `zc_volumebaseum` = `volumebaseum`, "Volume (Base UM - m3)"), `zp_attribute_netmass` (`netmass`), `zp_attribute_grossweight` (`grossweight`).
- If volume is set: if net > volume * 100 -> cancel save, ERROR notification "Net Weight seems inconsistent with Volume. Please check decimal separator." (id `netWeightError`); else if gross > volume * 100 -> cancel save, "Gross Weight seems inconsistent with Volume. Please check decimal separator." (`grossWeightError`). If both pass, both notifications are cleared. If volume is null nothing is validated and old notifications are not cleared.
- Purpose: catch comma/dot decimal mistakes. The 100-per-unit-volume threshold is a plausibility check, not a physical rule. In the new PIM `netmass`, `grossweight`, `volumebaseum` are text types: parse before comparing.
- Ambiguity: the script asks for `zc_VolumeBaseUM` in mixed case while the logical name is lowercase; the export does not show whether `getAttribute` is case-insensitive. If it is not, the check silently never runs today.
- The brief mentions "calculated net/gross weight": there is **no calculation** in any script, only this validation. The only computed values are `productdimensions` (flow #1) and the long description.

### 3.5 `zc_functiontoggleEnvironmentalOtherjs.js` - `toggleEnvironmentalOther` (not registered, and broken)
- Intent: show `zp_web_enviornmentalbreakdownothers` (`web_enviornmentalbreakdownothers`) only when Environmental Breakdown includes Others (128700007); otherwise hide and clear it.
- Why it cannot work: it reads attribute `zp_web_environmentalbreakdown` (correct spelling) but the real column is `zp_web_enviornmentalbreakdown` (typo), so it returns at once; the column is a multi-select, so `=== 128700007` would never match; and no event handler is registered. Net effect: on the Main form the "Others" text cell is **permanently hidden**; on the Zeus Products form it is always visible. Rebuild the intent as conditional show/clear [ui]; flow #4 still writes the text.

### 3.6 Other form behaviour visible in formxml (Main form)
- **Cascading lookups**: Division -> Class Group -> Category -> Sub-Category (the category tree); Material Type and Application filtered by Class Group; **Buyer (`salesperson`) and Supplier Account filtered by Zeus Entity (`zeusentity`)**.
- Read-only on Main/Portal: `uniquestockcode`, `packagingtype`.
- Custom controls: Specification Documents PCF (on tab "Specification", writes `infosheetrevreason`), canvas app on `zp_canvasapp`, checkbox controls for Quality booleans.
- Header: `is_ai_enriched`, `id`, `productcode`, owner.
- Material breakdown = subgrid of child table `zp_zeusproductmaterialbreakdown` (material, breakdown, virgin/recycled, country of origin, category) on the Attributes tab; Files = SharePoint documents subgrid (tab hidden).

---

## 4. Plugins (Zeus.Plugins.RevisionNumber)

Both steps: table `zp_product`, **synchronous, Pre-operation**.

1. **`SetInitialRevisionNumber`** - message Create, no filtering attributes. Sets the initial revision on a new product; the form script says "a product is created at revision 0". Plugin source is not in the export and the target column is not named. Most likely `zp_infosheetrevno` (`infosheetrevno`, "Info sheet Rev No", a text column); flagged as inference.
2. **`IncrementRevisionNumber`** - message Update, filtering attributes (32 columns below). The revision is incremented **by one on any update whose changed columns include at least one of these** (pre-operation, so written in the same transaction). Updates touching none of them leave the revision alone. Bulk/flow/API writes also increment; no justification is demanded there.

| Dynamics column | New code |
|---|---|
| zp_attribute_application | zeus_application |
| zp_attribute_brand | zeus_brand |
| zp_attribute_capacity | zeus_capacity |
| zp_attribute_casedimh / casediml / casedimw | casedimh / casediml / casedimw |
| zp_attribute_casequantity | casequantity |
| zp_attribute_certifications | zeus_certifications |
| zp_attribute_color | zeus_color |
| zp_attribute_countryoforigin | countryoforigin |
| zc_materialtype | materialtype |
| cr744_packagingtype | packagingtype |
| zc_packagingtypeumdescription | packagingtypeumdescription |
| zp_packaging_primary_material / _materialbreakdown | packaging_primary_material / packaging_primary_materialbreakdown |
| zp_packaging_secondary_material / _materialbreakdown | packaging_secondary_material / packaging_secondary_materialbreakdown |
| zp_packaging_tertiary_material / _materialbreakdown | packaging_tertiary_material / packaging_tertiary_materialbreakdown |
| zp_productdescription | description |
| zp_attribute_productdimensions | productdimensions |
| zp_attribute_productweight | productweight |
| zp_web_recycledpercentage | web_recycledpercentage |
| zp_web_storagecondition | web_storagecondition |
| zp_name | sku |
| zc_application | application |
| zp_web_enviornmentalbreakdown | web_enviornmentalbreakdown |
| zp_attribute_grossweight | grossweight |
| zp_attribute_supplierbarcode | supplierbarcode |
| zp_attribute_applicablelegislations | applicablelegislations |
| zp_cautionstatement | cautionstatement |
| zc_materialbreakdownsummary | materialbreakdownsummary |

- The form script's list is 25 columns. The 7 the plugin adds (`zc_application`, `zp_web_enviornmentalbreakdown`, `zp_attribute_grossweight`, `zp_attribute_supplierbarcode`, `zp_attribute_applicablelegislations`, `zp_cautionstatement`, `zc_materialbreakdownsummary`) do **not** demand a justification on the form. `zp_attribute_thickness` triggers the spec-PDF flow but not the plugin.
- The revision number feeds the spec-sheet flows: file name `<sku>_<infosheetrevno>_specification.docx`, and a change to `zp_infosheetrevno` re-triggers PDF generation (section 5).
- Other steps in the export (ObjectModel Implementation, WorkflowExpansion, External plug-in implementation, "Real-time Workflow execution task") are platform-internal; the real-time workflow steps are the business rule 2.2 and the classic workflow in section 6.

---

## 5. Cloud flows that are ON (14 of 18; 4 are Draft/off)

Off (ignore): `GetSharePointFiles` (old draft copy), `product update`, `[AP-Invoice Processing] 3-Way Matching`, `Prepopulate Opportunity when lead qualified`.
Configuration rows used by several flows live in table `zp_eolasconfigurations` (name/value): "Sharepoint Site Configuration" (JSON with site address, folder, org and template library names), "GeneratePDF Shared Secret", "Nutritics API Auth Keys". Values are not reproduced here.

**1. Auto Generate Product Dimensions**
- Trigger: Dataverse, zp_product created or updated, filtering `zp_attribute_productdimensionl/w/h`.
- Does: if L, W and H are all non-null, set `zp_attribute_productdimensions` (`productdimensions`) = `L` + "x" + `W` + "x" + `H` (plain concatenation, no units, no spaces). Writes back to the same record (the plugin lists `productdimensions` as a watched column, so this bumps the revision).
- External: none. PIM: **derived field, must replicate** (compute on save).

**2. Zeus Product(C/U): Autopopulate the Supplier Name from Account number**
- Trigger: Dataverse create/update of zp_product, filtering `zc_supplieraccountnumber`, `zp_productid`, `zp_zeusentity`.
- Does: finds an `account` with `accountnumber` = typed number, supplier account type 911490000 and matching Zeus entity; if found, sets `zp_supplieraccount` lookup (`supplieraccount`).
- External: none. PIM: **must**; server-side twin of the form script 3.3 #3 (API and imports use this path).

**3. Update Long Description In Stock Code**
- Trigger: manual button. Backfill: products whose `zp_stocklongdescription` is empty get brand + capacity + color + thickness + short description concatenated with **no separator** (each part blank if empty/N/A/NA).
- PIM: backfill only. Differs from the form script (space-joined); standardise on spaces.

**4. Zeus Product - Update Record From Portal**
- Trigger: HTTP POST. Payload: ProductId plus ~70 properties (brand, color, dimensions, weights, case/pallet data, packaging, booleans as 0/1, ids for country / port / commodity-code lookups, shelf life, storage, etc.).
- Does: `UpdateOnlyRecord` on the product; empty strings become null; booleans = (value == 1); returns 200 "success". Known defect: `TertiaryDisposal` is written to `zp_packaging_secondary_disposal` and `SecondaryDisposal` to `zp_packaging_tertiary_disposal` (swapped).
- External: called by the Supplier Portal. PIM: **must** (supplier self-service write-back); fix the swap.

**5. Zeus Products - Autogenerate**
- Trigger: Dataverse zp_product **update** (message 3), 40 filtering columns: the spec fields + `zp_infosheetrevno`, `zp_revisiondate`, `zp_infosheetrevreason`, `zp_lastreviewdate`, `zp_nextreviewdate`, `zp_sharepointfolder`, thickness, barcodes.
- Does: reads the shared secret from config and POSTs {ZeusProductId, SharePointFolder, InfoSheetImageFile, Secret} to flow 7.
- PIM: spec-sheet automation trigger (regenerate when any of those change).

**6. Zeus Product - Provision SharePoint Folder**
- Trigger: Dataverse zp_product create/update (message 4), with a filtering-column list.
- Does: folder name = `<sku sanitised: / \ : * ? " < > | replaced by '-', max 100 chars>_<PRODUCTID uppercase, no hyphens>` (just the id if sku empty) under the configured product folder; creates it via SharePoint REST (continues even if creation fails, i.e. already exists); writes the path to `zp_sharepointfolder`; creates a SharePoint Document Location row linking the folder to the product if none exists.
- External: SharePoint. PIM: object-storage prefix per product (`sharepointfolder`).

**7. GeneratePDF HTTP Trigger**
- Trigger: HTTP POST with a shared-secret check (401 response and terminate on mismatch).
- Does: sets `zc_specsheetgeneratingsince` = now; asks a child flow for the environment (Development / Production); loads the product and its material-breakdown rows (materials and `material:breakdown` strings joined by ", "); outer barcode = supplier barcode if non-blank else Zeus barcode; sheet image = `zp_infosheetimagefile`, else a folder file named `primary.*`, else the first image file (jpg, jpeg, png, gif, bmp, webp); populates a Word template (name, brand, colour, capacity, thickness, weight, product dimensions, case L*W*H, case quantity, gross weight, outer and inner barcodes, packaging type, legislations, caution statement, storage condition, recycled %, revision no/date, last review date, materials, material breakdown, contact fields); saves `<sku>_<rev>_specification.docx` into the product folder; converts to PDF `<sku>_specification.pdf` (SharePoint group/drive chosen by environment); deletes the temp docx; updates the product: `zp_infosheetimagefile`, `zp_specificationsheeturl` (site address + PDF path), clears `zc_specsheetgeneratingsince`. Fails the run if the product id is not found.
- External: SharePoint, Word template population, Word-to-PDF. PIM: the "specification sheet" feature; [must] if spec sheets are a PIM requirement, regenerate on revision change.

**8. GeneratePDF (manual / Power Apps trigger), 9. Generatepdf_onetime (manual), 10. [Procurement]-Get Product and call Generate PDF Flow (manual)**
- 8 and 9 are older variants of flow 7 for one product on demand. 10 is a backfill: products with empty `zp_specificationsheeturl` are sent one by one to the GeneratePDF child flow. [skip] all three (duplicates / backfill).

**11. Get Sharepoint Files**
- Trigger: manual / Power Apps (input: record id).
- Does: lists the files in the product's folder via SharePoint REST and writes the comma-joined names to `zp_sharepointfiles` and the folder to `zp_sharepointfolder`.
- PIM: mirrors file listing onto the record; in the new PIM derive it from storage.

**12. Sharepoint flow (custom Dataverse action `zc_ManageSpecImages`)**
- Trigger: the action, inputs ProductId, Operation (`upload` | `delete`), Role, FileName, FileContent (base64).
- Does: ensures the product folder and document location exist (terminates if more than one location exists); `upload` saves the file as `<role>.<ext>` (e.g. `primary.jpg`), `delete` removes files named `<role>.*`; re-lists files; writes `zp_sharepointfiles` + `zp_sharepointfolder`; fails if an upload leaves the folder empty.
- PIM: image slots named by role (primary etc.) used by sheet generation; [must] for product images.

**13. Nutritics API**
- Trigger: HTTP POST (product_code, from_date, to_date, auth_key, entity_id).
- Does: checks `auth_key` against a comma-separated key list in config (401 otherwise); requires both dates (error "Missing required parameters" otherwise); resolves the Zeus entity by `rit_entityid`; returns `{data:[...]}` of products modified in the window (or one product by code): sku, description, country of origin, product weight, mode of transport, port-of-origin city, environmental breakdown, entity, created/modified, each with its material-breakdown rows (material, breakdown, country of origin, category, virgin/recycled).
- External: Nutritics pulls from it. PIM: authenticated product-export endpoint; [must] only if the Nutritics integration continues.

**14. Sync Report User to DataLake**
- Trigger: Dataverse changes to `rit_datalakereportusers` where `rit_userstatus` = 911490001. Upserts report-user rows (email, supervisor, entity, scope, role, active, modified) into an on-prem SQL "DataLake" table. **Not product PIM; [skip].**

Child flow "Run a Child Flow" returns `environmentvalue` and selects which SharePoint group/drive converts the PDF.

---

## 6. Classic workflow "QSF39 - Send Email to Buyer/salesperson"

- Table `zp_product`; background (asynchronous); Activated (definition `ae9760b5`, activation `db1affea`; a Draft copy `4d1bbb9b` is off).
- Trigger: **record created**, and **update of `zp_salesperson`** (`salesperson`, "Buyer"). No condition step: it fires on every create and every Buyer change (including to blank, when there is no recipient).
- Action: create and send an email regarding the product, from a shared robot/system sender, **to the product's Buyer**.
- Subject: **"New Stock Code Created"**.
- Body (HTML): "Hi <Buyer>, A new Stock code has been registered by supplier <Supplier Account (`supplieraccount`)>. Please follow below link to view the details. <link to the record> Thanks, Zeus admin".
- Rebuild: notify the buyer on product create and on buyer assignment/change, with the product link and supplier name. Ambiguity: `zp_salesperson` targets a portal-buyer view table; whether it resolves to a deliverable email party is not visible in the export.

---

## 7. Views

Table `zp_product`. Default public view = **Active Products**.

| View (type) | Default | Filter | Sort | Columns (new codes) |
|---|---|---|---|---|
| **Active Products** (public) | yes | statecode = Active (0) | sku asc | zeusentity, sku, uniquestockcode, description, Division, Class Group, Category, Sub-Category, salesperson, supplieraccount, Created On |
| **Inactive Products** (public) | no | statecode = Inactive (1) | sku asc | sku, Created On |
| **Draft Zeus Products** (public) | no | `zp_status` = 128700000 (Draft) | Created On desc | sku, supplierstockcode, short_description, name, supplieraccount, zeus_status, Created On |
| **Submitted Zeus Products** (public) | no | `zp_status` = **128700001** | none | supplierstockcode, short_description, name, supplieraccount, zeus_status, Created On |
| **Zeus Products** (public, "everything") | no | none | sku asc | ~140 columns: essentially every field incl. system columns (Created/Modified/Owner/Status) |
| **My Products** (querytype 8192) | yes (its type) | statecode = Active and owner = current user | none | (no layout in export) |
| **Product Lookup View** | yes (lookup) | statecode = Active | none | sku, Created On |
| **Product Associated View** | yes (associated) | statecode = Active | sku asc | sku, Created On |
| **Product Advanced Find View** | yes (advanced find) | none | sku asc | sku, Created On |
| **Quick Find Active Products** | yes (quick find) | statecode = Active and (`zp_name` like {0} or `zp_productdescription` like {0}) | sku asc | sku, description, Created On |

- Inconsistency: "Submitted Zeus Products" filters 128700001, which the schema labels **Buyer Reviewing**; **Submitted** is 128700004. Either the view is mislabelled or it is meant to show "in buyer review". Needs a decision. `statecode` Active/Inactive is the platform record state, not `zp_status`.
- Quick find searches `sku` and `description` only.

---

## 8. Main forms

Notation: codes from the mapping; `(h)` = cell hidden, `(ro)` = read-only. Cell order is formxml order. The two "Information" forms (Card, Quick View) only show `sku`, status, owner and created and are not described further. Forms are not flagged default in the export.

### 8.1 Form "Main (39f9fdba)"

Header: `is_ai_enriched`, `id`, `productcode`, `ownerid`

- **Tab "General"** (`tab_general`)
  - Section "Basic Information": zeusentity, category-tree L1 (zc_division), category-tree L2 (zc_classgroup), category-tree L3 (zc_newcategory), category-tree L4 (zc_subcategory), materialtype, application, sku, uniquestockcode (ro), zeus_category (h), description, short_description, name, locallanguagedescription, supplieraccount, productgroup (h), productsubgroup (h)
  - Section "Section" [section hidden]: stockdepartment (h), innerbarcode, choicestockdepartment (h), sellingunit, web_webcategory (h), web_webopenitem, zeusbarcode, disrequired, stockunit
  - Section "Quality": zeus_certifications, web_enviornmentalbreakdown, web_enviornmentalbreakdownothers (h), applicablelegislations, cautionstatement, web_storagecondition, web_recycledpercentage, productclaims, affectedbysup (h), web_sellingasfsc, web_brccertified, web_foodallergens, complywitheudr (h), web_technicallyrecycledinireland, web_complywitherga, web_complywitheutr, web_fscmcertified, web_fscacertified, web_spacertified, web_acceptedinthemixeddryrecyclablerepak, web_tricertified, eudrinscope, fcmfoodcontactmaterial, supsingleuseplastic, co2footprintkg, zp_web_productclaims (deprecated, dropped), zp_web_abys (deprecated, dropped)
  - Section "Purchase": salesperson, minimumstock, supplierstockcode (h), leadperiod, supplieraccountnumber, deliveryterms, supplieraccount, zeusbarcode, supplierproductcode, innerbarcode, supplierlocation, web_webopenitem, factorylocation
  - Section "Product": zeus_brand, packaging_primary_disposal, zeus_capacity, web_temperature, zeus_color, web_shelflifemon, shape, web_microovenfriendly, thickness, productspecialattribute, productweight, productthicknessunit (h), productdimensionl, productheightdimension (h), productdimensionw, productdimensionh, productdimensions
  - Section "Case" [section hidden]: grossweight, netmass, secondaryport, zeus_application, composability, applicablelegislations
- **Tab "Attributes"** (`tab_attributes`)
  - Section "Transport": erpbaseumshortdescription, web_pallettype, packagingtype (ro), packagingtypeumdescription, casequantity, palletquantity, unitsperinner, layerquantity, innerspercase, quantityperlayer, casediml, palletgrossweight, casedimw, excludefromntrastate, casedimh, palletheight, umvolume (h), intrastatcommcode, volumebaseum, countryoforigin, netmass, portoforigin, grossweight, modeoftransport_v2, zc_erpbaseumshortdescription (deprecated, dropped) (h)
  - Section "New Section": [Subgrid_zeusproductmaterialbreakdown subgrid]
  - Section "Primary Packaging Attributes": packaging_primary_material, packaging_primary_materialbreakdown, packaging_primary_dimensions, packaging_primary_packagingunitweight, packaging_primary_virginorrecycled, packaging_primary_disposal
  - Section "Secondary Packaging Attributes": packaging_secondary_material, packaging_secondary_materialbreakdown, packaging_secondary_dimensions, packaging_secondary_packagingunitweight, packaging_secondaryvirginorrecycled, packaging_secondary_disposal
  - Section "Tertiary Packaging Attributes": packaging_tertiary_material, packaging_tertiary_materialbreakdown, packaging_tertiary_dimensions, packaging_tertiary_packagingunitweight, packaging_tertiaryvirginorrecycled, packaging_tertiary_disposal
- **Tab "Files"** (`tab_4`) - tab hidden by default
  - Section "Product Files": [Subgrid_new_1 subgrid]
- **Tab "Document_Generator"** (`document_generator`) - tab hidden by default
  - Section "Section": sharepointfolder, infosheetimagefile, infosheetrevno, infosheetrevreason, sharepointfiles, revisiondate, nextreviewdate, lastreviewdate, cautionstatement
- **Tab "Specification"** (`tab_6`)
  - Section "New Section": infosheetimagefile
- **Tab "Specification Documents"** (`tab_specificationdocument`) - tab hidden by default
  - Section "Section": canvasapp

### 8.2 Form "Zeus Products (abd55dd2)"

Header: `id`, `productcode`, `ownerid`

- **Tab "General"** (`tab_general`)
  - Section "Basic Information": zeusentity, sku, name, description, short_description, productgroup, productsubgroup
  - Section "Section": zeusbarcode, innerbarcode, stockdepartment, sellingunit, stockunit, web_webopenitem, web_webcategory, disrequired
  - Section "Pricing": currencycode, sellprice, currencycostconversion, lastcost, pricepercase, averagecost, invoiceprice
  - Section "Purchase": salesperson, categorymanager, supplieraccount, supplierlocation, supplierstockcode, supplierbarcode, factorylocation, leadperiod, minimumstock, maximumstock, deliveryterms, salesrepresentative, secondaryport
  - Section "Product" [section hidden]: zeus_brand, zeus_color, zeus_capacity, shape, umvolume, productdimensions, productdimensionl, productlengthdimension, productdimensionw, productwidthdimension, productdimensionh, productheightdimension, thickness, productweight, web_webcategory, web_shelflifemon, web_temperature, web_shelflifeunit, zeus_application, web_microovenfriendly, composability, web_machinewashable
  - Section "Quality": zeus_certifications, web_enviornmentalbreakdown, web_enviornmentalbreakdownothers, applicablelegislations, cautionstatement, web_storagecondition, web_recycledpercentage, productclaims, affectedbysup, web_sellingasfsc, web_brccertified, web_foodallergens, complywitheudr, web_technicallyrecycledinireland, web_complywitherga, web_complywitheutr, web_spacertified, web_acceptedinthemixeddryrecyclablerepak
- **Tab "Attributes"** (`tab_attributes`)
  - Section "Transport" [section hidden]: casediml, casedimh, casedimw, quantityperlayer, casequantity, layerquantity, web_pallettype, palletquantity, palletheight, palletgrossweight, intrastatcommcode, excludefromntrastate, countryoforigin, natureoftransaction, portoforigin, modeoftransport_v2, portoforigincity, grossweight, netmass, unitspercase, zp_attribute_packagingtype_v2, innerspercase, unitsperinner
  - Section "New Section": [Subgrid_zeusproductmaterialbreakdown subgrid]
  - Section "Primary Packaging Attributes": packaging_primary_material, packaging_primary_materialbreakdown, packaging_primary_dimensions, packaging_primary_packagingunitweight, packaging_primary_virginorrecycled, packaging_primary_disposal
  - Section "Secondary Packaging Attributes": packaging_secondary_material, packaging_secondary_materialbreakdown, packaging_secondary_dimensions, packaging_secondary_packagingunitweight, packaging_secondaryvirginorrecycled, packaging_secondary_disposal
  - Section "Tertiary Packaging Attributes": packaging_tertiary_material, packaging_tertiary_materialbreakdown, packaging_tertiary_dimensions, packaging_tertiary_packagingunitweight, packaging_tertiaryvirginorrecycled, packaging_tertiary_disposal
- **Tab "Miscellaneous"** (`tab_miscellaneous`)
  - Section "Ireland": productcategory, productionprocess
- **Tab "Files"** (`tab_4`) - tab hidden by default
  - Section "Product Files": [Subgrid_new_1 subgrid]
- **Tab "Document_Generator"** (`document_generator`) - tab hidden by default
  - Section "Section": sharepointfolder, infosheetimagefile, infosheetrevno, infosheetrevreason, sharepointfiles, revisiondate, nextreviewdate, lastreviewdate
- **Tab "Specification Documents"** (`tab_specificationdocument`)
  - Section "Section": canvasapp

### 8.3 Form "Zeus Product-Portal Form (5696cc5b)"

Header: `sku`, `productcode`, `ownerid`

- **Tab "Stock Details"** (`StockDetails`)
  - Section "Stock Details": uniquestockcode (ro), supplieraccount, supplierstockcode, zeus_status, salesperson
- **Tab "Basic Information"** (`tab_basic_info`)
  - Section "Basic Information": zeusentity (ro), sku (ro), name (ro), locallanguagedescription (ro), short_description (ro), category-tree L1 (zc_division) (ro), category-tree L2 (zc_classgroup) (ro), category-tree L3 (zc_newcategory) (ro), category-tree L4 (zc_subcategory) (ro), materialtype (ro), application (ro)
  - Section "Product Attributes Only": zeus_brand, zeus_color, productdimensionl, productlengthdimension, productdimensionw, productwidthdimension, productdimensionh, productheightdimension, thickness, thickunit, zeus_capacity, productweight, description
  - Section "Product Attributes Cases": unitsperinner, innerbarcode, innerspercase, netmass, casequantity, applicablelegislations, grossweight, supplierbarcode
  - Section "Primary Packaging Attributes": packaging_primary_material, packaging_primary_materialbreakdown, packaging_primary_dimensions, packaging_primary_packagingunitweight, packaging_primary_virginorrecycled, packaging_primary_disposal
  - Section "Secondary Packaging Attributes": packaging_secondary_material, packaging_secondary_materialbreakdown, packaging_secondary_dimensions, packaging_secondary_packagingunitweight, packaging_secondaryvirginorrecycled, packaging_secondary_disposal
  - Section "Tertiary Packaging Attributes": packaging_tertiary_material, packaging_tertiary_materialbreakdown, packaging_tertiary_dimensions, packaging_tertiary_packagingunitweight, packaging_tertiaryvirginorrecycled, packaging_tertiary_disposal
  - Section "purchase": productcode (ro), categorymanager (ro), factorylocation (ro), supplierlocation (ro), minimumstock (ro), leadperiod (ro), deliveryterms (ro), maximumstock (ro), secondaryport (ro), salesrepresentative (ro)
  - Section "Transport": casediml, web_pallettype, casedimw, palletquantity, countryoforigin, quantityperlayer, casedimh, layerquantity, portoforigin, palletheight, intrastatcommcode, palletgrossweight, othercommoditycode
  - Section "Miscellaneous Information": web_storagecondition, web_shelflifeunit, web_shelflifemon, web_recycledpercentage, web_temperature, web_enviornmentalbreakdownothers, web_enviornmentalbreakdown, productionprocess, productclaims, web_foodallergens, web_machinewashable, affectedbysup, web_technicallyrecycledinireland, web_microovenfriendly, web_brccertified, web_acceptedinthemixeddryrecyclablerepak, web_complywitherga, web_complywitheutr, web_fscacertified, web_fscmcertified
  - Section "Material and Breakdowns": [Subgrid_zeusproductmaterialbreakdown subgrid]

---

## 9. Rebuild checklist

Tags: **[must]** affects data correctness or the approval process; **[ui]** layout/visibility only; **[skip]** dead, disabled, or not product-PIM.

1. [must] Approval stages Draft -> Buyer Review -> QA Review -> ERP Upload, linear, each showing `zeus_status`; process auto-starts on create. Decide whether Status and stage are one state (Dynamics kept them as two, hand-synced).
2. [must] `zeus_status` choices: Draft, Buyer Reviewing, QA Reviewing, ERP Upload, Submitted (add Submitted = last). Fix the view/label mismatch (the "Submitted" view filtered Buyer Reviewing).
3. [must] While in Buyer Review, require: `supplieraccount`, `leadperiod`, `web_webopenitem`, `name` (stock short description), `short_description` (stock long description), `zeusbarcode`, `web_sellingasfsc`, `sellingunit`, plus `lastcost` and `invoiceprice` if prices are kept. Not required in any other stage. (In Dynamics this only worked on the Zeus Products form.)
4. [must] SKU (`sku`): default to `uniquestockcode` when blank (on create and when cleared); strip all whitespace on save.
5. [must] Revision number: set an initial revision on create (0); +1 on any update that changes one of the 32 watched columns (section 4 table); one increment per save.
6. [must] Revision Justification: when a form edit changes a watched spec column, require a new, changed, non-blank `infosheetrevreason` before save / before Next Stage / Finish. Dynamics did this on the Main form only and not for API/import writes; the new PIM may enforce it server-side. Use the plugin's 32 columns, not the form's 25 (or decide deliberately).
7. [must] `productdimensions` = `productdimensionl` x `productdimensionw` x `productdimensionh` when all three are present (e.g. "30x20x10"), recomputed on change.
8. [must] Supplier account resolution: typing a supplier account number resolves to the supplier account where code matches, account type = supplier and the account belongs to the product's Zeus entity; do it on the server too (flow #2). Do not clear on no match.
9. [must] Net/gross weight plausibility: reject save if `netmass` or `grossweight` > `volumebaseum` x 100 (inconsistent decimal separator), with the two messages in 3.4. Parse text values first; verify it really ran in Dynamics (case-sensitive field name).
10. [must] Supplier portal write-back endpoint (flow #4): map the ~70 payload properties to codes, booleans from 0/1, empty -> null. Fix the secondary/tertiary disposal swap.
11. [must] Long description generation: `short_description` = non-blank, non-"N/A" parts of brand, capacity, color, thickness, name joined by single spaces; rebuild when those change. Decide overwrite vs only-when-empty (Dynamics overwrote on every save, with a one-save lag; the backfill flow only filled empties and used no separator).
12. [must] Pallet fields hidden when `web_pallettype` = Not Applicable (`palletquantity`, `quantityperlayer`, `layerquantity`, `palletgrossweight`, `palletheight`); consider also clearing them or ignoring them in validation (Dynamics only hid).
13. [must] Cascading classification: Division -> Class Group -> Category -> Sub-Category; Material Type and Application filtered by Class Group; Buyer and Supplier Account filtered by Zeus Entity.
14. [must] Packaging type = the selected ERP Base UoM's description (`packagingtype` read-only, derived from `erpbaseumshortdescription`); cleared with the lookup.
15. [must] Notify the buyer by email on product create and on buyer change: subject "New Stock Code Created", body naming the supplier with a link to the product.
16. [must] Image slots by role (`primary`, ...) stored as `<role>.<ext>` per product; upload replaces, delete removes by role. Sheet image choice: explicit `infosheetimagefile`, else `primary.*`, else first image.
17. [must] Product file storage: one folder/prefix per product named `<sanitised sku (max 100)>_<product id uppercase, no hyphens>`; path stored in `sharepointfolder`, file name list in `sharepointfiles`.
18. [must] Specification sheet: regenerate a PDF `<sku>_specification.pdf` (and docx `<sku>_<rev>_specification.docx`) when any spec column, revision number/date/reason, review dates, folder or barcodes change (flow #5 list); store the URL in `specificationsheeturl`; hold a "generating since" timestamp while running. Materials list and "material:breakdown" list come from the material-breakdown child rows. Secret-protected trigger.
19. [must] Material breakdown child table (material, breakdown %, virgin/recycled, country of origin, category) with a derived `materialbreakdownsummary`.
20. [must] Nutritics export endpoint (authenticated by key list, date window, entity filter, one product by code) only if that integration continues.
21. [ui] Completeness meter ("Completion: N%") over the form's fields.
22. [ui] AI-enrichment badge: clear `is_ai_enriched` when a human edits the description.
23. [ui] Disable autosave on the product form (explicit Save only).
24. [ui] Hide "Others" text unless Environmental Breakdown includes Others; clear it when not (the Dynamics script was broken and unwired).
25. [ui] Lock all fields at the ERP Upload stage (Dynamics handler `SetFieldReadonly` existed but was disabled; confirm with the product owner before turning on).
26. [ui] Tabs/sections/fields per section 8 (Main form is the model; hidden items: Case section, `choicestockdepartment`, `stockdepartment`, `zeus_category`, product group/subgroup, `supplierstockcode`, `complywitheudr`, `affectedbysup`, `umvolume`, Files tab, Document_Generator tab, Specification Documents tab; `uniquestockcode` and `packagingtype` read-only).
27. [ui] Views: Active (default), Inactive, Draft, Submitted/Buyer-reviewing, All-fields, My Products; quick find on `sku` + `description`.
28. [skip] Everything else in `rit_supplierregistration.js` (Supplier Registration table: role lock-down, account/contact/VAT auto-fill, BPF stages New/Supplier/Buyer/Head Procurement/Quality/Finance, subgrid checks): not wired to zp_product.
29. [skip] Flows 8, 9, 10 (old/duplicate GeneratePDF variants and backfill), flow 3 (one-off long-description backfill), flow 11 (file-list mirroring, replaced by storage listing).
30. [skip] Flow 14 Sync Report User to DataLake: user/report access sync, not product data.
31. [skip] The 4 Draft flows (3-way matching AP invoice processing, lead-to-opportunity prefill, "product update", old GetSharePointFiles copy).
32. [skip] Platform steps (ObjectModel Implementation, WorkflowExpansion, External plug-in), the Portal form's inert script load, and Dynamics system columns.
