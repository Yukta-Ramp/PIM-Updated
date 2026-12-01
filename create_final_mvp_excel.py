"""
Script to create the finalized, lean, plain-English PIM MVP User Stories Excel workbook:
User Stories/PIM_MVP_Final_User_Stories.xlsx

Contains the 15 kept MVP user stories after discarding:
PIM-02, PIM-09, PIM-10, PIM-11, PIM-12, PIM-14, PIM-16, PIM-17, PIM-20.

- Strictly 3 internal PIM roles: Admin, Buyer, QA.
- Simple, non-technical wording.
- Reflects exact UI sections (including Classification) and agreed scope boundaries.
"""

import os
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

def build_final_mvp_excel(filename=os.path.join("User Stories", "PIM_MVP_Final_User_Stories.xlsx")):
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
    # 15 Lean, Plain-English MVP Functional User Stories
    # Internal PIM Roles strictly: Admin, Buyer, QA
    # ====================================================
    stories_data = [
        # --- 1. Product Setup & Layout ---
        (
            "MVP-01",
            "1. Product Setup & Layout",
            "Admin",
            "As an Admin, I want to create a new product with its basic details (SKU, Name, Division) and assign it to a Supplier so that onboarding starts cleanly inside the PIM.",
            "• Creates the new product in 'Draft' stage.\n• Automatically fills SKU from Unique Stock Code if left blank.\n• Assigns the responsible Supplier to the product.",
            "Done",
            "Must Have",
            "Built in web/App.jsx, server.mjs, web/zeus.js.",
            "Complete."
        ),
        (
            "MVP-02",
            "1. Product Setup & Layout",
            "Buyer",
            "As a Buyer, I want product details organized into clear sections with a left-hand jump menu (Identity, Descriptions & SEO, Classification, Supplier & Buying, Packaging, Compliance, Sustainability, and Web Shop) so I can quickly find and edit the fields I need.",
            "• Groups all 230+ product fields into clear sections with a clickable left-hand Section Index (including Classification).\n• Opens read-only by default with an explicit Edit button and a warning if leaving with unsaved changes.",
            "Done",
            "Must Have",
            "Built in web/App.jsx and web/layout.json (22 clear sections).",
            "Complete."
        ),

        # --- 2. External Supplier Portal Sync ---
        (
            "MVP-03",
            "2. External Supplier Portal Sync",
            "Admin",
            "As an Admin, when I create a product and assign a Supplier in the PIM, I want that product sent to our existing external Supplier Portal so the Supplier can review and fill in specifications there.",
            "• Assigning a Supplier in PIM sends the product to the existing external Supplier Portal.\n• Shares only basic product identifiers and spec fields needed by the Supplier (never internal notes).",
            "Not Started",
            "Must Have",
            "Product creation and Supplier assignment work in PIM; outbound sync hook to the external Supplier Portal is not yet connected.",
            "Connect outbound API/webhook from PIM to the existing external Supplier Portal."
        ),
        (
            "MVP-04",
            "2. External Supplier Portal Sync",
            "Buyer",
            "As a Buyer, once a Supplier finishes updating a product on the external Supplier Portal, I want those updated specs synced back into the PIM and the status automatically changed to 'Submitted' so I can begin Buyer Review.",
            "• PIM receives updated technical specs (dimensions, weights, packaging counts, barcodes, lead times) from the external portal.\n• Saves the updated specs to the matching product and moves status to 'Submitted'.\n• Replies with clear error details if invalid data arrives.",
            "Not Started",
            "Must Have",
            "'Submitted' stage and validation logic exist in web/zeus.js; inbound API endpoint from external Supplier Portal is not yet connected.",
            "Build PIM receiving API endpoint and coordinate with Supplier Portal team to point Submit to the new PIM."
        ),

        # --- 3. 5-Stage Approval Workflow ---
        (
            "MVP-05",
            "3. 5-Stage Approval Workflow",
            "Admin",
            "As an Admin, I want a unified 5-stage workflow (Draft -> Submitted -> Buyer Review -> QA Review -> ERP Upload) where status and progress bar always stay in sync and stages cannot be skipped.",
            "• Single source of truth for stage and status (fixes MS Dynamics desync bug).\n• Moves one step forward or backward only (no skipping Buyer or QA review).\n• QA clicking Approve sets status to 'ERP Upload' (end of PIM scope) and locks the stage.",
            "Done",
            "Must Have",
            "Built in web/zeus.js STAGES & allowedMoves(), server.mjs PATCH.",
            "Run live UAT testing across all 5 stages."
        ),
        (
            "MVP-06",
            "3. 5-Stage Approval Workflow",
            "Buyer",
            "As a Buyer, I want to review submitted products and be stopped from sending a product to QA if any required fields are empty, so that only complete products reach QA.",
            "• Buyer can review and edit products in 'Submitted' / 'Buyer Review'.\n• Highlights missing required fields (Supplier Account, Lead Period, Name, Short Description, Zeus Barcode, Selling Unit, Web Open Item, Selling as FSC) and stops move to QA Review until filled.\n• Once complete, Buyer approves and moves product to 'QA Review'.",
            "Done",
            "Must Have",
            "Built in web/zeus.js BUYER_REVIEW_REQUIRED, enforced in server.mjs; tested in check.mjs.",
            "Complete."
        ),
        (
            "MVP-07",
            "3. 5-Stage Approval Workflow",
            "Buyer",
            "As a Buyer, I want to send an incomplete or incorrect product back from 'Buyer Review' with a short reason so issues are fixed before QA review.",
            "• Buyer can send a product one stage backward from 'Buyer Review'.\n• Records a short note explaining what needs to be corrected.",
            "In Progress",
            "Must Have",
            "Backward stage movement works in web/zeus.js allowedMoves(); send-back reason box is pending.",
            "Add a 'Send-Back Reason' note box when moving a product backward."
        ),

        # --- 4. Data Quality & Helpers ---
        (
            "MVP-08",
            "4. Data Quality & Helpers",
            "Buyer",
            "As a Buyer, I want the PIM to automatically fill in the product dimensions (LxWxH) and standard description from basic product details so I don't have to type them manually.",
            "• Entering Length, Width, and Height automatically fills Product Dimensions as 'LxWxH'.\n• Entering Brand, Capacity, Color, Thickness, and Name builds the standard product description.",
            "Done",
            "Should Have",
            "Built in web/zeus.js applyRules() lines 62-70 (carried over from MS Dynamics).",
            "Complete (review duplicate-word edge case in description builder)."
        ),
        (
            "MVP-09",
            "4. Data Quality & Helpers",
            "Buyer",
            "As a Buyer, I want to see a live completeness score and quick checklist of missing fields ('To Fix', 'Tips', 'Ready') on every product so I immediately know what still needs filling in.",
            "• Displays completeness percentage on the product header and catalog list.\n• Checklist drawer lists every missing or invalid field with click-to-jump links.",
            "Done",
            "Must Have",
            "Built in local-pim.mjs completeness scoring and web/App.jsx Checks Drawer.",
            "Complete."
        ),

        # --- 5. Categories & Dropdown Settings ---
        (
            "MVP-10",
            "5. Categories & Dropdown Settings",
            "Admin",
            "As an Admin, I want to manage our 4-level product category tree (Division -> Class Group -> Category -> Sub-Category) so all products stay neatly organized.",
            "• Shows how many products are in each category.\n• Allows adding, renaming, and moving categories.\n• Blocks deleting any category that still contains products or sub-categories.",
            "Done",
            "Must Have",
            "Built in master.mjs categoriesApi, web/master.jsx, /api/categories.",
            "Complete."
        ),
        (
            "MVP-11",
            "5. Categories & Dropdown Settings",
            "Admin",
            "As an Admin, I want to manage all product dropdown lists (add, rename, merge duplicates, or delete unused options) so that dropdown choices stay clean and accurate.",
            "• Admin can add new options or rename existing ones in any dropdown (Materials, Packaging, Buyers, Countries).\n• Admin can merge duplicate options so all products automatically switch to the single clean choice.\n• Admin can delete unused options (blocked if any product still uses it).",
            "Done",
            "Must Have",
            "Built in master.mjs optionsApi & swapOption(), web/master.jsx, /api/master, /api/jobs/:id.",
            "Complete."
        ),

        # --- 6. Images, Documents & Web Copy ---
        (
            "MVP-12",
            "6. Images, Documents & Web Copy",
            "Buyer",
            "As a Buyer, I want to see real product images directly inside the PIM product page so I don't have to search separate SharePoint folders to see what a product looks like.",
            "• Displays the product's primary image on the product page and catalog list.\n• Connects to existing SharePoint images or local image uploads.",
            "In Progress",
            "Must Have",
            "Currently displays placeholder SVG thumbnails (localThumbSvg); real image connection pending.",
            "Connect SharePoint read access or implement local image upload folder."
        ),
        (
            "MVP-13",
            "6. Images, Documents & Web Copy",
            "QA",
            "As a QA, I want to attach, view, and download spec sheets and compliance PDFs directly in the product's Documents section so all compliance proof lives with the product.",
            "• Allows uploading PDF spec sheets and compliance certificates on the product page.\n• Any internal user can preview or download attached documents from the Documents section.",
            "Not Started",
            "Should Have",
            "Documents section exists in layout; file upload handler is not yet connected to disk storage.",
            "Implement file upload endpoint (POST /api/products/:id/attachments) and uploader UI in Documents section."
        ),
        (
            "MVP-14",
            "6. Images, Documents & Web Copy",
            "Buyer",
            "As a Buyer, I want to edit formatted product descriptions cleanly (without raw HTML tags) and use AI assistance to draft missing web copy so products are ready for our online store.",
            "• Clean formatted text editing (paragraphs, bullet points) with HTML sanitization (DOMPurify).\n• AI assistant suggests missing descriptions from verified specs (with safe offline fallback rules if no API key is set).",
            "In Progress",
            "Should Have",
            "AI suggestions & offline fallback built in llm.mjs, POST /api/ai/suggest; rich-text editor handles basic <p> tags.",
            "Upgrade description box in web/App.jsx to a clean sanitized rich-text editor for complex web HTML."
        ),

        # --- 7. Role-Based Access ---
        (
            "MVP-15",
            "7. Role-Based Access",
            "Admin",
            "As an Admin, I want role-based logins across our 3 internal PIM roles (Admin, Buyer, QA) so each team can only approve stages and edit areas belonging to their role.",
            "• Internal users sign in as Admin, Buyer, or QA.\n• Only Buyers can approve Buyer Review, only QA can approve QA Review, and only Admin can manage categories and dropdown lists.",
            "In Progress",
            "Must Have",
            "Role queues exist in sidebar; login and server-side role permission checks are pending.",
            "Add user login/role session check enforcing permissions on stage approvals and master data edits."
        ),
    ]

    total_stories = len(stories_data)
    last_story_row = total_stories + 1

    # ====================================================
    # SHEET 1: Executive Summary
    # ====================================================
    ws1 = wb.active
    ws1.title = "Executive Summary"
    ws1.views.sheetView[0].showGridLines = True
    
    ws1.merge_cells("A1:G2")
    ws1["A1"] = "PIM MVP — Final Functional User Stories"
    ws1["A1"].font = TITLE_FONT
    ws1["A1"].fill = NAVY_HEADER_FILL
    ws1["A1"].alignment = Alignment(horizontal='left', vertical='center', indent=1)
    
    ws1.merge_cells("A3:G3")
    ws1["A3"] = "Lean MVP Scope (15 Stories)  |  Internal PIM Roles: Admin, Buyer, QA  |  Suppliers via Existing External Portal"
    ws1["A3"].font = SUBTITLE_FONT
    ws1["A3"].fill = STEEL_HEADER_FILL
    ws1["A3"].alignment = Alignment(horizontal='left', vertical='center', indent=1)
    
    cards = [
        ("B5", "B6", "B7", "Final MVP Stories", f"=COUNTA('MVP User Stories'!A2:A{last_story_row})", "Agreed Scope"),
        ("C5", "C6", "C7", "Done (Built)", f'=COUNTIF(\'MVP User Stories\'!F2:F{last_story_row}, "Done")', "Working Today"),
        ("D5", "D6", "D7", "In Progress", f'=COUNTIF(\'MVP User Stories\'!F2:F{last_story_row}, "In Progress")', "Partially Built"),
        ("E5", "E6", "E7", "Not Started", f'=COUNTIF(\'MVP User Stories\'!F2:F{last_story_row}, "Not Started")', "To Be Built"),
        ("F5", "F6", "F7", "% MVP Done", '=C6/B6', "Current Progress"),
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
            
    # Breakdown by Module
    ws1["A10"] = "Progress by Functional Module"
    ws1["A10"].font = Font(name=FONT_NAME, size=13, bold=True, color="1B365D")
    
    mod_headers = ["Functional Module", "Total", "Done", "In Progress", "Not Started", "% Done", "Current State Summary"]
    for col_idx, h in enumerate(mod_headers, 1):
        cell = ws1.cell(row=11, column=col_idx, value=h)
        cell.font = HEADER_FONT
        cell.fill = NAVY_HEADER_FILL
        cell.alignment = Alignment(horizontal='left' if col_idx in [1, 7] else 'center', vertical='center')
        cell.border = THIN_BORDER
        
    modules = [
        ("1. Product Setup & Layout", "100% Complete: Product creation, Supplier assignment, and 22-section product sheet (including Classification)."),
        ("2. External Supplier Portal Sync", "Outbound & inbound API handshake with your existing external Supplier Portal."),
        ("3. 5-Stage Approval Workflow", "5-stage synchronized flow and Buyer mandatory check done; Send-Back reason prompt pending."),
        ("4. Data Quality & Helpers", "100% Complete: Live completeness score/checklist and auto-fill LxWxH & description helper."),
        ("5. Categories & Dropdown Settings", "100% Complete: 4-level category tree and 41 dropdown lists (add, rename, merge, delete unused)."),
        ("6. Images, Documents & Web Copy", "AI copy helper built; real product images, PDF upload, and rich-text editor remaining."),
        ("7. Role-Based Access", "Role queues exist; login & permission checks for Admin, Buyer, QA remaining.")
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

    tot_row = 12 + len(modules)
    ws1.cell(row=tot_row, column=1, value="Total Final MVP Scope").font = HEADER_FONT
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

    # Breakdown by the 3 Internal Roles
    role_start = tot_row + 3
    ws1.cell(row=role_start, column=1, value="Breakdown by Internal PIM Role").font = Font(name=FONT_NAME, size=13, bold=True, color="1B365D")
    
    r_headers = ["Role", "Total", "Done", "In Progress", "Not Started", "% Done", "Role Responsibility inside PIM"]
    for col_idx, h in enumerate(r_headers, 1):
        cell = ws1.cell(row=role_start + 1, column=col_idx, value=h)
        cell.font = HEADER_FONT
        cell.fill = NAVY_HEADER_FILL
        cell.alignment = Alignment(horizontal='left' if col_idx in [1, 7] else 'center', vertical='center')
        cell.border = THIN_BORDER
        
    roles_meta = [
        ("Admin", "Creates products, assigns Suppliers (syncing to external Supplier Portal), manages 5-stage workflow, categories, dropdowns, and role access."),
        ("Buyer", "Receives synced supplier updates, reviews & completes required fields, sends back incomplete items, checks completeness, images, and web copy."),
        ("QA", "Approves compliant items (setting status to 'ERP Upload') or sends back to Buyer Review, and attaches/views compliance PDFs.")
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

    # Scope Note
    note_row = role_start + 6
    ws1.merge_cells(f"A{note_row}:G{note_row}")
    ws1[f"A{note_row}"] = "Scope Boundaries: (1) Suppliers use the existing external Supplier Portal (connected via MVP-03 & MVP-04).  (2) PIM's job ends once QA sets status to 'ERP Upload'; manual ERP entry is handled separately by Procurement."
    ws1[f"A{note_row}"].font = Font(name=FONT_NAME, size=9.5, italic=True, color="1B365D")
    ws1[f"A{note_row}"].fill = CARD_BG_FILL
    ws1[f"A{note_row}"].alignment = Alignment(horizontal='left', vertical='center', indent=1, wrap_text=True)
    ws1.row_dimensions[note_row].height = 28
    for col_idx in range(1, 8):
        ws1.cell(row=note_row, column=col_idx).border = THIN_BORDER

    ws1.column_dimensions["A"].width = 34
    ws1.column_dimensions["B"].width = 14
    ws1.column_dimensions["C"].width = 14
    ws1.column_dimensions["D"].width = 16
    ws1.column_dimensions["E"].width = 16
    ws1.column_dimensions["F"].width = 14
    ws1.column_dimensions["G"].width = 74

    # ====================================================
    # SHEET 2: MVP User Stories
    # ====================================================
    ws2 = wb.create_sheet(title="MVP User Stories")
    ws2.views.sheetView[0].showGridLines = True
    
    headers2 = [
        "Story ID",
        "Functional Module",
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
    ws2.column_dimensions["C"].width = 12
    ws2.column_dimensions["D"].width = 50
    ws2.column_dimensions["E"].width = 52
    ws2.column_dimensions["F"].width = 14
    ws2.column_dimensions["G"].width = 14
    ws2.column_dimensions["H"].width = 42
    ws2.column_dimensions["I"].width = 42

    wb.save(filename)
    print(f"Successfully generated: {filename}")

if __name__ == "__main__":
    build_final_mvp_excel()
