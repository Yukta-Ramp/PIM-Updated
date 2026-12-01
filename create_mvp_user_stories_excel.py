"""
Script to create the finalized, purely functional PIM MVP User Stories Excel workbook:
User Stories/PIM_MVP_User_Stories.xlsx

- Strictly actual PIM business functions (no generic UI table/sorting fluff).
- Strictly the 3 internal PIM user roles: Admin, Buyer, QA.
- Suppliers interact via the existing external portal outside PIM (covered via Outbound/Inbound Sync stories).
"""

import os
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

def build_functional_mvp_excel(filename=os.path.join("User Stories", "PIM_MVP_User_Stories.xlsx")):
    os.makedirs(os.path.dirname(filename), exist_ok=True)
    wb = openpyxl.Workbook()
    
    # ----------------------------------------------------
    # Styles & Colors
    # ----------------------------------------------------
    FONT_NAME = "Segoe UI"
    
    NAVY_HEADER_FILL = PatternFill(start_color="1B365D", end_color="1B365D", fill_type="solid")
    STEEL_HEADER_FILL = PatternFill(start_color="2F5597", end_color="2F5597", fill_type="solid")
    CARD_BG_FILL = PatternFill(start_color="F1F5F9", end_color="F1F5F9", fill_type="solid")
    ZEBRA_FILL = PatternFill(start_color="F8FAFC", end_color="F8FAFC", fill_type="solid")
    WHITE_FILL = PatternFill(start_color="FFFFFF", end_color="FFFFFF", fill_type="solid")
    
    DONE_FILL = PatternFill(start_color="DEF7EC", end_color="DEF7EC", fill_type="solid")
    IN_PROGRESS_FILL = PatternFill(start_color="FEF08A", end_color="FEF08A", fill_type="solid")
    NOT_STARTED_FILL = PatternFill(start_color="FEE2E2", end_color="FEE2E2", fill_type="solid")
    
    DONE_FONT = Font(name=FONT_NAME, size=10, bold=True, color="03543F")
    IN_PROGRESS_FONT = Font(name=FONT_NAME, size=10, bold=True, color="713F12")
    NOT_STARTED_FONT = Font(name=FONT_NAME, size=10, bold=True, color="991B1B")
    
    TITLE_FONT = Font(name=FONT_NAME, size=18, bold=True, color="FFFFFF")
    SUBTITLE_FONT = Font(name=FONT_NAME, size=11, italic=True, color="E2E8F0")
    HEADER_FONT = Font(name=FONT_NAME, size=10, bold=True, color="FFFFFF")
    BOLD_FONT = Font(name=FONT_NAME, size=10, bold=True, color="1E293B")
    REGULAR_FONT = Font(name=FONT_NAME, size=10, color="1E293B")
    MUTED_FONT = Font(name=FONT_NAME, size=9, italic=True, color="64748B")
    
    THIN_BORDER = Border(
        left=Side(style='thin', color='CBD5E1'),
        right=Side(style='thin', color='CBD5E1'),
        top=Side(style='thin', color='CBD5E1'),
        bottom=Side(style='thin', color='CBD5E1')
    )
    
    ALIGN_LEFT = Alignment(horizontal='left', vertical='top', wrap_text=True)
    ALIGN_CENTER = Alignment(horizontal='center', vertical='top')

    # ====================================================
    # 24 Purely Functional PIM User Stories
    # Internal PIM Roles strictly: Admin, Buyer, QA
    # ====================================================
    stories_data = [
        # --- 1. Product Creation & Onboarding ---
        (
            "PIM-01",
            "1. Product Creation & Onboarding",
            "Admin",
            "As an Admin, I want to create a new product record with its basic identifiers (SKU, Name, Division) and assign it to a Supplier so that product onboarding starts officially inside the PIM.",
            "• Creates product in 'Draft' stage.\n• Automatically uses Unique Stock Code if SKU is left blank.\n• Assigns the responsible Supplier Account to the record.",
            "Done",
            "Must Have",
            "Built in web/App.jsx, server.mjs, web/zeus.js.",
            "Complete."
        ),
        (
            "PIM-02",
            "1. Product Creation & Onboarding",
            "Admin",
            "As an Admin, I want to upload a supplier spreadsheet and automatically map columns to PIM fields so that I can onboard batches of new products without manual data entry.",
            "• Parses uploaded CSV/Excel sheet and maps columns to matching PIM attributes.\n• Newly imported items arrive in Draft/disabled state until reviewed.\n• Shows row-by-row summary of successful vs. skipped rows.",
            "Done",
            "Must Have",
            "Built in server.mjs mapSheet() & importSheet(), POST /api/ai/map, POST /api/import.",
            "Complete."
        ),
        (
            "PIM-03",
            "1. Product Creation & Onboarding",
            "Buyer",
            "As a Buyer, I want every product's information organized into clear business domains (General, Supplier, Logistics, Packaging, Compliance, Sustainability, Trade, Web Shop) so that teams can manage 230+ attributes cleanly.",
            "• Product record groups attributes into 12 logical business tabs.\n• Opens read-only by default with an explicit Edit button and unsaved-changes warning.",
            "Done",
            "Must Have",
            "Built in web/App.jsx, layout.mjs; mapped to dynamics/mapping.json.",
            "Complete."
        ),

        # --- 2. External Supplier Portal Sync ---
        (
            "PIM-04",
            "2. External Supplier Portal Sync",
            "Admin",
            "As an Admin, when I create a product and assign a Supplier in the PIM, I want that product sent to our existing external Supplier Portal so the Supplier can review and fill in specifications there.",
            "• Assigning a Supplier in PIM makes the product available to the existing external Supplier Portal via API/sync.\n• Shares only basic product identifiers and spec fields needed by the Supplier (never internal notes).",
            "Not Started",
            "Must Have",
            "Product creation and Supplier assignment work in PIM; outbound sync hook to the external Supplier Portal is not yet connected.",
            "Connect outbound API/webhook from PIM to the existing external Supplier Portal."
        ),
        (
            "PIM-05",
            "2. External Supplier Portal Sync",
            "Buyer",
            "As a Buyer, once a Supplier finishes updating a product on the external Supplier Portal, I want those updated specs synced back into the PIM and the stage automatically moved to 'Submitted' so I can begin Buyer Review.",
            "• Receives technical specs (dimensions, weights, packaging counts, barcodes, lead times) from the external portal.\n• Updates the matching PIM product record and automatically transitions stage to 'Submitted'.\n• Flags any formatting/validation errors cleanly if bad data arrives.",
            "Not Started",
            "Must Have",
            "'Submitted' stage and validation logic exist in web/zeus.js; inbound sync endpoint from the external Supplier Portal is not yet connected.",
            "Build inbound API endpoint (POST/PATCH) to accept updates from the external Supplier Portal and move stage to 'Submitted'."
        ),

        # --- 3. 5-Stage Approval Workflow ---
        (
            "PIM-06",
            "3. 5-Stage Approval Workflow",
            "Admin",
            "As an Admin, I want a unified 5-stage workflow (Draft -> Submitted -> Buyer Review -> QA Review -> ERP Upload) where visual stage and status are always locked together so that products never go out of sync.",
            "• Single source of truth for stage and status (fixes Dynamics desync bug).\n• Enforces linear progression (one step forward or back; no skipping QA or Buyer review).\n• Locks products once they reach 'ERP Upload'.",
            "Done",
            "Must Have",
            "Built in web/zeus.js STAGES & allowedMoves(), server.mjs PATCH.",
            "Run live UAT stage-move testing on full migrated catalog."
        ),
        (
            "PIM-07",
            "3. 5-Stage Approval Workflow",
            "Buyer",
            "As a Buyer, I want to review supplier-submitted products and have the PIM automatically block approval if mandatory fields are missing so that incomplete items never reach QA.",
            "• Enforces 8 mandatory fields at Buyer Review: Supplier Account, Lead Period, Web Open Item, Name, Short Description, Zeus Barcode, Selling as FSC, Selling Unit.\n• Highlights missing fields with clear errors.\n• Advances validated products to 'QA Review'.",
            "Done",
            "Must Have",
            "Built in web/zeus.js BUYER_REVIEW_REQUIRED, enforced in server.mjs; tested in check.mjs.",
            "Complete."
        ),
        (
            "PIM-08",
            "3. 5-Stage Approval Workflow",
            "Buyer",
            "As a Buyer, I want to send an incomplete or incorrect product back from 'Buyer Review' with a clear reason so that issues are corrected before QA review.",
            "• Buyer can move product backward from 'Buyer Review' to 'Submitted' or 'Draft'.\n• Records the send-back reason explaining what needs correction.",
            "In Progress",
            "Must Have",
            "Backward stage transition works in web/zeus.js allowedMoves(); rejection reason prompt is pending.",
            "Add a 'Send-Back Reason' comment prompt when moving a product backward."
        ),
        (
            "PIM-09",
            "3. 5-Stage Approval Workflow",
            "QA",
            "As a QA, I want to audit technical specifications, material breakdowns, certifications, and sustainability claims before final sign-off so that every approved product meets quality and legal standards.",
            "• QA reviews Compliance, Sustainability, and Material Breakdown details.\n• Approving advances product to 'ERP Upload'; rejecting sends it back to 'Buyer Review'.",
            "Done",
            "Must Have",
            "Built in web/zeus.js, web/App.jsx, server.mjs.",
            "Complete."
        ),
        (
            "PIM-10",
            "3. 5-Stage Approval Workflow",
            "Admin",
            "As an Admin, I want to batch-advance multiple approved products to the next stage with a safety dry-run check so that valid items advance together while failing items are clearly reported.",
            "• Dry-run checks every selected product against mandatory stage rules before saving.\n• Displays exact list of products ready to move vs. those failing with specific error reasons.",
            "Done",
            "Must Have",
            "Built in bulk.mjs planStage(), server.mjs POST /api/products/stage; tested in bulk.check.mjs.",
            "Complete."
        ),

        # --- 4. Data Quality & Revision Rules ---
        (
            "PIM-11",
            "4. Data Quality & Revision Rules",
            "QA",
            "As a QA, I want the PIM to automatically increment the revision number (+1) and require a written Revision Justification whenever any critical specification changes so that all technical changes are fully audited.",
            "• Monitors 30 technical spec attributes (dimensions, weights, materials, packaging, certifications, SKU).\n• Blocks save if any watched field changes without a new written Revision Justification.\n• Automatically increments revision number (+1) and stamps revision date.",
            "Done",
            "Must Have",
            "Built in web/zeus.js REVISION_FIELDS & applyRules(); tested in check.mjs.",
            "Complete."
        ),
        (
            "PIM-12",
            "4. Data Quality & Revision Rules",
            "Buyer",
            "As a Buyer, I want pallet-related fields to automatically hide when 'Pallet Type' is set to 'Not Applicable' so that non-palletized items stay clean and free of irrelevant fields.",
            "• Hides Pallet Quantity, Quantity per Layer, Layer Quantity, Pallet Gross Weight, and Pallet Height when N/A.\n• Restores fields automatically when Standard or Euro Pallet is selected.",
            "Done",
            "Must Have",
            "Built in web/zeus.js PALLET_FIELDS & hiddenFields(); tested in check.mjs.",
            "Complete."
        ),
        (
            "PIM-13",
            "4. Data Quality & Revision Rules",
            "Buyer",
            "As a Buyer, I want the PIM to automatically calculate Product Dimensions (LxWxH) and generate standardized Short Descriptions from Brand, Capacity, Color, Thickness, and Name so that product naming is consistent.",
            "• Auto-formats Length, Width, and Height into 'LxWxH' on save.\n• Auto-synthesizes standardized Short Description from core attributes.",
            "Done",
            "Must Have",
            "Built in web/zeus.js applyRules() lines 62-70; tested in check.mjs.",
            "Complete."
        ),
        (
            "PIM-14",
            "4. Data Quality & Revision Rules",
            "QA",
            "As a QA, I want automatic weight vs. volume sanity checks so that decimal entry mistakes (like entering grams instead of kilograms) are flagged before products reach logistics or ERP.",
            "• Compares Net Mass and Gross Weight against Volume on save.\n• Blocks save with a decimal-separator warning if weight exceeds 100x volume.",
            "Done",
            "Should Have",
            "Built in web/zeus.js applyRules() lines 72-76; tested in check.mjs.",
            "Complete."
        ),
        (
            "PIM-15",
            "4. Data Quality & Revision Rules",
            "Buyer",
            "As a Buyer, I want a real-time completeness score and quality check summary ('To Fix', 'Tips', 'Ready') on every product so that I can see exactly what information is missing before approving.",
            "• Displays live completeness percentage on the product header and catalog.\n• Issues drawer lists all missing/invalid fields with direct links to fix them.",
            "Done",
            "Must Have",
            "Built in local-pim.mjs completeness scoring and web/App.jsx Checks Drawer.",
            "Complete."
        ),

        # --- 5. ERP Readiness & Handover ---
        (
            "PIM-16",
            "5. ERP Readiness & Handover",
            "Admin",
            "As an Admin, I want QA-approved products to land in a dedicated, locked 'ERP Upload' queue so that the procurement team has a stable, finalized list ready for manual ERP creation.",
            "• Dedicated queue displays all products approved by QA and awaiting manual ERP entry.\n• Prevents unauthorized edits or backward stage moves once in ERP Upload.",
            "Done",
            "Must Have",
            "Built in web/zeus.js allowedMoves() and system views in views.mjs.",
            "Complete."
        ),
        (
            "PIM-17",
            "5. ERP Readiness & Handover",
            "Admin",
            "As an Admin, I want a 1-click ERP Handover Excel export formatted to our ERP team's exact column structure so that manual ERP uploading is fast and error-free.",
            "• Exports finalized 'ERP Upload' items to a clean .xlsx file via ExcelJS.\n• Locks column sequence to exact ERP upload fields (SKU, names, supplier, barcodes, UOM, dimensions).",
            "In Progress",
            "Must Have",
            "General ExcelJS .xlsx export works in bulk.mjs & server.mjs POST /api/export.",
            "Add a dedicated 1-click 'Export for ERP Handover' button with fixed ERP column layout."
        ),

        # --- 6. Master Data & Taxonomy ---
        (
            "PIM-18",
            "6. Master Data & Taxonomy",
            "Admin",
            "As an Admin, I want to manage our 4-level category hierarchy (Division -> Class Group -> Category -> Sub-Category) so that all 10,800+ products stay properly classified.",
            "• Displays product count for every category.\n• Supports creating, renaming, and moving categories (blocks circular moves).\n• Blocks deleting categories that still contain products or sub-categories.",
            "Done",
            "Must Have",
            "Built in master.mjs categoriesApi, web/master.jsx, /api/categories.",
            "Complete."
        ),
        (
            "PIM-19",
            "6. Master Data & Taxonomy",
            "Admin",
            "As an Admin, I want to govern our 41 master pick-lists (materials, packaging types, buyers, countries)—including merging duplicates and deleting unused values—so that catalog data stays standardized.",
            "• Shows exact product usage count for every pick-list option.\n• Merging duplicate options re-assigns all affected products safely via a background job.\n• Prevents deleting any option currently used by products.",
            "Done",
            "Must Have",
            "Built in master.mjs optionsApi & swapOption(), web/master.jsx, /api/master, /api/jobs/:id.",
            "Complete."
        ),
        (
            "PIM-20",
            "6. Master Data & Taxonomy",
            "Buyer",
            "As a Buyer, I want to bulk-update a shared attribute (such as Lead Period, Buyer, Category, or FSC status) across multiple products at once so that catalog-wide updates take seconds instead of hours.",
            "• Applies chosen attribute value across all selected products.\n• Validates every updated product against business rules and reports any failures cleanly.",
            "Done",
            "Must Have",
            "Built in bulk.mjs planBulk(), web/grid/Bulk.jsx, server.mjs POST /api/products/bulk.",
            "Complete."
        ),

        # --- 7. Digital Assets & Content ---
        (
            "PIM-21",
            "7. Digital Assets & Content",
            "Buyer",
            "As a Buyer, I want to view real product images directly inside the PIM product record so that I don't have to search disconnected SharePoint folders to verify items visually.",
            "• Displays primary product image on the product header and catalog list.\n• Connects to existing SharePoint images or local media storage.",
            "In Progress",
            "Must Have",
            "Currently displays placeholder SVG thumbnails (localThumbSvg); real image pipeline pending.",
            "Connect SharePoint read access or implement local image upload folder."
        ),
        (
            "PIM-22",
            "7. Digital Assets & Content",
            "QA",
            "As a QA, I want to attach and view technical specification sheets and compliance PDFs directly inside the product's Documents tab so that all compliance records stay linked to the product.",
            "• Allows uploading PDF spec sheets and compliance certificates directly on the product.\n• Users can preview or download attached documents from the Documents tab.",
            "Not Started",
            "Should Have",
            "Documents tab exists in the schema; file upload endpoint is not yet connected to disk.",
            "Implement POST /api/products/:id/attachments endpoint and upload UI in Documents tab."
        ),
        (
            "PIM-23",
            "7. Digital Assets & Content",
            "Buyer",
            "As a Buyer, I want to edit formatted product descriptions cleanly and use AI assistance to draft missing marketing copy so that items are ready for our online store.",
            "• Clean sanitized rich-text editing (paragraphs, bullets) without raw HTML tags (DOMPurify).\n• AI suggests missing descriptions from verified specs (with safe offline fallback rules if no API key is active) and logs accepted AI edits.",
            "In Progress",
            "Should Have",
            "AI suggestions & offline rules built in llm.mjs, POST /api/ai/suggest, ai-log.json; rich-text editor handles basic <p> tags.",
            "Upgrade description field in web/App.jsx to a full sanitized WYSIWYG editor for complex Agora HTML."
        ),

        # --- 8. Role-Based Access & Governance ---
        (
            "PIM-24",
            "8. Role-Based Governance",
            "Admin",
            "As an Admin, I want role-based permissions across our 3 internal PIM roles (Admin, Buyer, QA) so that each team can only approve stages and edit data belonging to their responsibility.",
            "• Internal users sign in as Admin, Buyer, or QA.\n• Only Buyers can approve Buyer Review, only QA can approve QA Review, and only Admin can manage master data.",
            "In Progress",
            "Must Have",
            "Role-based queue views exist in sidebar; server-side login/role enforcement gate is pending.",
            "Add user login/role session check restricting stage approvals and master data edits by role."
        ),
    ]

    total_stories = len(stories_data)
    last_story_row = total_stories + 1

    # ====================================================
    # SHEET 1: Executive Summary & Progress Dashboard
    # ====================================================
    ws1 = wb.active
    ws1.title = "Executive Summary"
    ws1.views.sheetView[0].showGridLines = True
    
    ws1.merge_cells("A1:G2")
    ws1["A1"] = "PIM MVP — Functional User Stories & Readiness Dashboard"
    ws1["A1"].font = TITLE_FONT
    ws1["A1"].fill = NAVY_HEADER_FILL
    ws1["A1"].alignment = Alignment(horizontal='left', vertical='center', indent=1)
    
    ws1.merge_cells("A3:G3")
    ws1["A3"] = "Actual PIM Business Functions  |  Internal PIM Roles: Admin, Buyer, QA  |  Suppliers via Existing External Portal"
    ws1["A3"].font = SUBTITLE_FONT
    ws1["A3"].fill = STEEL_HEADER_FILL
    ws1["A3"].alignment = Alignment(horizontal='left', vertical='center', indent=1)
    
    cards = [
        ("B5", "B6", "B7", "Total Functional Stories", f"=COUNTA('MVP User Stories'!A2:A{last_story_row})", "Core PIM Scope"),
        ("C5", "C6", "C7", "Done (Built & Tested)", f'=COUNTIF(\'MVP User Stories\'!F2:F{last_story_row}, "Done")', "Working Today"),
        ("D5", "D6", "D7", "In Progress / Partial", f'=COUNTIF(\'MVP User Stories\'!F2:F{last_story_row}, "In Progress")', "Needs Finishing"),
        ("E5", "E6", "E7", "Not Started", f'=COUNTIF(\'MVP User Stories\'!F2:F{last_story_row}, "Not Started")', "To Be Built"),
        ("F5", "F6", "F7", "% MVP Complete", '=C6/B6', "Functional Readiness"),
    ]
    
    for top_cell, mid_cell, btm_cell, title, formula, subtitle in cards:
        ws1[top_cell] = title
        ws1[top_cell].font = Font(name=FONT_NAME, size=9, bold=True, color="475569")
        ws1[top_cell].fill = CARD_BG_FILL
        ws1[top_cell].alignment = Alignment(horizontal='center', vertical='center')
        
        ws1[mid_cell] = formula
        ws1[mid_cell].font = Font(name=FONT_NAME, size=18, bold=True, color="1B365D")
        ws1[mid_cell].fill = CARD_BG_FILL
        ws1[mid_cell].alignment = Alignment(horizontal='center', vertical='center')
        if "%" in title:
            ws1[mid_cell].number_format = '0.0%'
            
        ws1[btm_cell] = subtitle
        ws1[btm_cell].font = MUTED_FONT
        ws1[btm_cell].fill = CARD_BG_FILL
        ws1[btm_cell].alignment = Alignment(horizontal='center', vertical='center')
        
        for r in range(5, 8):
            ws1[f"{top_cell[0]}{r}"].border = THIN_BORDER
            
    # Breakdown by Functional Module
    ws1["A10"] = "Progress by PIM Functional Module"
    ws1["A10"].font = Font(name=FONT_NAME, size=13, bold=True, color="1B365D")
    
    mod_headers = ["PIM Functional Module", "Total", "Done", "In Progress", "Not Started", "% Done", "Current State Summary"]
    for col_idx, h in enumerate(mod_headers, 1):
        cell = ws1.cell(row=11, column=col_idx, value=h)
        cell.font = HEADER_FONT
        cell.fill = NAVY_HEADER_FILL
        cell.alignment = Alignment(horizontal='left' if col_idx in [1, 7] else 'center', vertical='center')
        cell.border = THIN_BORDER
        
    modules = [
        ("1. Product Creation & Onboarding", "100% Complete: Product initiation, spreadsheet auto-mapping/import, and 12-tab record structure built."),
        ("2. External Supplier Portal Sync", "Outbound & inbound API sync to connect PIM with the existing external Supplier Portal."),
        ("3. 5-Stage Approval Workflow", "Synchronized 5-stage bar, Buyer mandatory checks, QA review, and bulk dry-run done; send-back note pending."),
        ("4. Data Quality & Revision Rules", "100% Complete: 30-field revision tracking, dynamic pallet hiding, LxWxH calc, weight sanity check, completeness score."),
        ("5. ERP Readiness & Handover", "Locked ERP Upload queue and ExcelJS export done; fixed ERP handover column preset remaining."),
        ("6. Master Data & Taxonomy", "100% Complete: 4-level category tree, 41 pick-lists with merge jobs, and bulk attribute updates."),
        ("7. Digital Assets & Content", "AI copy suggestions with offline fallback done; real image link, PDF doc upload, and rich-text editor pending."),
        ("8. Role-Based Governance", "Role queues exist; login/session enforcement for Admin, Buyer, QA remaining.")
    ]
    
    for row_idx, (mod_name, summary) in enumerate(modules, 12):
        ws1.cell(row=row_idx, column=1, value=mod_name).font = BOLD_FONT
        ws1.cell(row=row_idx, column=2, value=f'=COUNTIF(\'MVP User Stories\'!$B$2:$B${last_story_row}, "{mod_name}")').alignment = ALIGN_CENTER
        ws1.cell(row=row_idx, column=3, value=f'=COUNTIFS(\'MVP User Stories\'!$B$2:$B${last_story_row}, "{mod_name}", \'MVP User Stories\'!$F$2:$F${last_story_row}, "Done")').alignment = ALIGN_CENTER
        ws1.cell(row=row_idx, column=4, value=f'=COUNTIFS(\'MVP User Stories\'!$B$2:$B${last_story_row}, "{mod_name}", \'MVP User Stories\'!$F$2:$F${last_story_row}, "In Progress")').alignment = ALIGN_CENTER
        ws1.cell(row=row_idx, column=5, value=f'=COUNTIFS(\'MVP User Stories\'!$B$2:$B${last_story_row}, "{mod_name}", \'MVP User Stories\'!$F$2:$F${last_story_row}, "Not Started")').alignment = ALIGN_CENTER
        
        pct_cell = ws1.cell(row=row_idx, column=6, value=f'=C{row_idx}/B{row_idx}')
        pct_cell.alignment = ALIGN_CENTER
        pct_cell.number_format = '0.0%'
        pct_cell.font = BOLD_FONT
        
        ws1.cell(row=row_idx, column=7, value=summary).font = REGULAR_FONT
        
        bg = ZEBRA_FILL if row_idx % 2 == 1 else WHITE_FILL
        for col_idx in range(1, 8):
            c = ws1.cell(row=row_idx, column=col_idx)
            c.fill = bg
            c.border = THIN_BORDER

    # Total Row
    tot_row = 12 + len(modules)
    ws1.cell(row=tot_row, column=1, value="Total MVP Functional Scope").font = HEADER_FONT
    ws1.cell(row=tot_row, column=1).fill = STEEL_HEADER_FILL
    for col_idx, col_let in [(2, "B"), (3, "C"), (4, "D"), (5, "E")]:
        c = ws1.cell(row=tot_row, column=col_idx, value=f"=SUM({col_let}12:{col_let}{tot_row-1})")
        c.font = HEADER_FONT
        c.fill = STEEL_HEADER_FILL
        c.alignment = ALIGN_CENTER
    pct_tot = ws1.cell(row=tot_row, column=6, value=f"=C{tot_row}/B{tot_row}")
    pct_tot.font = HEADER_FONT
    pct_tot.fill = STEEL_HEADER_FILL
    pct_tot.alignment = ALIGN_CENTER
    pct_tot.number_format = '0.0%'
    ws1.cell(row=tot_row, column=7, value="").fill = STEEL_HEADER_FILL
    for col_idx in range(1, 8):
        ws1.cell(row=tot_row, column=col_idx).border = THIN_BORDER

    # Breakdown by the 3 Internal PIM Roles
    role_start = tot_row + 3
    ws1.cell(row=role_start, column=1, value="Breakdown by Internal PIM Role (Admin, Buyer, QA)").font = Font(name=FONT_NAME, size=13, bold=True, color="1B365D")
    
    r_headers = ["Role", "Total Stories", "Done", "In Progress", "Not Started", "% Done", "Role Responsibility inside PIM"]
    for col_idx, h in enumerate(r_headers, 1):
        cell = ws1.cell(row=role_start + 1, column=col_idx, value=h)
        cell.font = HEADER_FONT
        cell.fill = NAVY_HEADER_FILL
        cell.alignment = Alignment(horizontal='left' if col_idx in [1, 7] else 'center', vertical='center')
        cell.border = THIN_BORDER
        
    roles_meta = [
        ("Admin", "Initiates products, assigns Suppliers (syncing to external Supplier Portal), manages categories & pick-lists, runs bulk stage moves, exports ERP handover, manages access."),
        ("Buyer", "Receives synced supplier updates, reviews commercial/operational specs, enforces mandatory fields, bulk updates attributes, verifies images, edits web descriptions."),
        ("QA", "Audits compliance/sustainability, enforces revision justification rules, checks weight/volume sanity, attaches spec PDFs, approves items for ERP Upload.")
    ]
    
    for idx, (r_name, r_desc) in enumerate(roles_meta):
        r_row = role_start + 2 + idx
        ws1.cell(row=r_row, column=1, value=r_name).font = BOLD_FONT
        ws1.cell(row=r_row, column=2, value=f'=COUNTIF(\'MVP User Stories\'!$C$2:$C${last_story_row}, "{r_name}")').alignment = ALIGN_CENTER
        ws1.cell(row=r_row, column=3, value=f'=COUNTIFS(\'MVP User Stories\'!$C$2:$C${last_story_row}, "{r_name}", \'MVP User Stories\'!$F$2:$F${last_story_row}, "Done")').alignment = ALIGN_CENTER
        ws1.cell(row=r_row, column=4, value=f'=COUNTIFS(\'MVP User Stories\'!$C$2:$C${last_story_row}, "{r_name}", \'MVP User Stories\'!$F$2:$F${last_story_row}, "In Progress")').alignment = ALIGN_CENTER
        ws1.cell(row=r_row, column=5, value=f'=COUNTIFS(\'MVP User Stories\'!$C$2:$C${last_story_row}, "{r_name}", \'MVP User Stories\'!$F$2:$F${last_story_row}, "Not Started")').alignment = ALIGN_CENTER
        p_c = ws1.cell(row=r_row, column=6, value=f'=C{r_row}/B{r_row}')
        p_c.alignment = ALIGN_CENTER
        p_c.number_format = '0.0%'
        p_c.font = BOLD_FONT
        ws1.cell(row=r_row, column=7, value=r_desc).font = REGULAR_FONT
        
        bg = ZEBRA_FILL if idx % 2 == 1 else WHITE_FILL
        for col_idx in range(1, 8):
            c = ws1.cell(row=r_row, column=col_idx)
            c.fill = bg
            c.border = THIN_BORDER

    # Note about Suppliers
    note_row = role_start + 6
    ws1.merge_cells(f"A{note_row}:G{note_row}")
    ws1[f"A{note_row}"] = "Note: Suppliers do NOT log into the PIM in the MVP. They continue using the existing external Supplier Portal outside the PIM, connected via Outbound/Inbound Sync (PIM-04 & PIM-05)."
    ws1[f"A{note_row}"].font = Font(name=FONT_NAME, size=9.5, italic=True, color="1B365D")
    ws1[f"A{note_row}"].fill = CARD_BG_FILL
    ws1[f"A{note_row}"].alignment = Alignment(horizontal='left', vertical='center', indent=1)
    for col_idx in range(1, 8):
        ws1.cell(row=note_row, column=col_idx).border = THIN_BORDER

    ws1.column_dimensions["A"].width = 36
    ws1.column_dimensions["B"].width = 16
    ws1.column_dimensions["C"].width = 16
    ws1.column_dimensions["D"].width = 18
    ws1.column_dimensions["E"].width = 18
    ws1.column_dimensions["F"].width = 16
    ws1.column_dimensions["G"].width = 74

    # ====================================================
    # SHEET 2: MVP User Stories
    # ====================================================
    ws2 = wb.create_sheet(title="MVP User Stories")
    ws2.views.sheetView[0].showGridLines = True
    
    headers2 = [
        "Story ID",
        "PIM Functional Module",
        "Role",
        "User Story",
        "Acceptance Criteria",
        "Status",
        "Priority",
        "What Is Built Today",
        "Remaining Work"
    ]
    
    for col_idx, h in enumerate(headers2, 1):
        cell = ws2.cell(row=1, column=col_idx, value=h)
        cell.font = HEADER_FONT
        cell.fill = NAVY_HEADER_FILL
        cell.alignment = Alignment(horizontal='center' if col_idx in [1, 3, 6, 7] else 'left', vertical='center')
        cell.border = THIN_BORDER

    for row_idx, row_vals in enumerate(stories_data, 2):
        for col_idx, val in enumerate(row_vals, 1):
            cell = ws2.cell(row=row_idx, column=col_idx, value=val)
            cell.font = BOLD_FONT if col_idx in [1, 3, 7] else REGULAR_FONT
            cell.border = THIN_BORDER
            cell.alignment = ALIGN_CENTER if col_idx in [1, 3, 6, 7] else ALIGN_LEFT
            
            if col_idx == 6:
                if val == "Done":
                    cell.fill = DONE_FILL
                    cell.font = DONE_FONT
                elif val == "In Progress":
                    cell.fill = IN_PROGRESS_FILL
                    cell.font = IN_PROGRESS_FONT
                elif val == "Not Started":
                    cell.fill = NOT_STARTED_FILL
                    cell.font = NOT_STARTED_FONT
            elif row_idx % 2 == 1:
                cell.fill = ZEBRA_FILL

    ws2.auto_filter.ref = f"A1:I{last_story_row}"
    ws2.freeze_panes = "A2"

    ws2.column_dimensions["A"].width = 12
    ws2.column_dimensions["B"].width = 30
    ws2.column_dimensions["C"].width = 14
    ws2.column_dimensions["D"].width = 48
    ws2.column_dimensions["E"].width = 50
    ws2.column_dimensions["F"].width = 14
    ws2.column_dimensions["G"].width = 14
    ws2.column_dimensions["H"].width = 42
    ws2.column_dimensions["I"].width = 42

    wb.save(filename)
    print(f"Successfully generated: {filename}")

if __name__ == "__main__":
    build_functional_mvp_excel()
