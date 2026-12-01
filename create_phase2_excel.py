"""
Generates User Stories/PIM_Phase2_User_Stories.xlsx
Market-standard, 100% inside-PIM Phase 2 User Stories.
Exact 7 columns: Story ID, Functional Module, Role, User Story, Status, Priority, Remaining Work.
Internal PIM Roles strictly: Admin, Buyer, QA.
"""

import os
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

def build_phase2_excel(filename=os.path.join("User Stories", "PIM_Phase2_User_Stories.xlsx")):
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
    # 17 Market-Standard Inside-PIM Phase 2 User Stories
    # Columns: Story ID, Functional Module, Role, User Story, Status, Priority, Remaining Work
    # ====================================================
    stories_data = [
        # --- 1. Product Modeling & Variants ---
        (
            "P2-01",
            "1. Product Modeling & Variants",
            "Admin",
            "As an Admin, I want to create Product Families (templates) and add new product fields inside PIM settings without needing a developer, so each product type only shows relevant fields.",
            "Not Started",
            "Must Have",
            "Build Admin screens to create product families and add custom product fields without coding."
        ),
        (
            "P2-02",
            "1. Product Modeling & Variants",
            "Buyer",
            "As a Buyer, I want to group variations (sizes, colors, capacities) under one parent product so shared details inherit automatically instead of being re-typed for every SKU.",
            "Not Started",
            "Must Have",
            "Build parent-child variant grouping (size, color, capacity) with automatic shared field inheritance."
        ),
        (
            "P2-03",
            "1. Product Modeling & Variants",
            "Buyer",
            "As a Buyer, I want to link related products inside PIM (matching accessories like lid-to-bowl, bundles/kits, cross-sell, and replacement items) so teams always see how products connect.",
            "Not Started",
            "Should Have",
            "Add linked product sections (accessories, bundles, cross-sell, replacements) on the product page."
        ),

        # --- 2. Media & Document Library (DAM) ---
        (
            "P2-04",
            "2. Media & Document Library (DAM)",
            "Buyer",
            "As a Buyer, I want a shared media library inside PIM where I can upload product photos and reuse shared assets (like brand logos or pack icons) across multiple products with automatic thumbnails.",
            "Not Started",
            "Must Have",
            "Build central media gallery to upload, tag, auto-thumbnail, and reuse photos across products."
        ),
        (
            "P2-05",
            "2. Media & Document Library (DAM)",
            "QA",
            "As a QA, I want to upload compliance PDFs, spec sheets, and safety sheets (SDS) inside PIM — reuse one certificate across many products — and get alerts before any certificate expires.",
            "Not Started",
            "Must Have",
            "Add PDF document uploads, shared certificate linking, and expiry alert reminders."
        ),

        # --- 3. Data Quality & Rules Engine ---
        (
            "P2-06",
            "3. Data Quality & Rules Engine",
            "Admin",
            "As an Admin, I want to define which fields are required for each output channel (e.g., Web Shop vs. Print Catalog vs. B2B) so PIM tracks a separate completeness % for every channel.",
            "Not Started",
            "Should Have",
            "Allow Admin to pick required fields per channel and show separate completeness % per channel."
        ),
        (
            "P2-07",
            "3. Data Quality & Rules Engine",
            "Admin",
            "As an Admin, I want to set simple rules inside PIM (like auto-standardizing units, auto-filling fields based on category, or flagging impossible weights) to keep catalog data clean automatically.",
            "Not Started",
            "Should Have",
            "Build simple rules screen to auto-fill fields, standardize units, and flag data mistakes."
        ),

        # --- 4. Bulk Actions & Spec Sheets ---
        (
            "P2-08",
            "4. Bulk Actions & Spec Sheets",
            "Buyer",
            "As a Buyer, I want to select multiple products and update a shared field (like Lead Time, Buyer, or Category) all at once so mass updates take seconds.",
            "In Progress",
            "Must Have",
            "Connect existing bulk edit screen to SQL database and run full user testing."
        ),
        (
            "P2-09",
            "4. Bulk Actions & Spec Sheets",
            "Admin",
            "As an Admin, I want to save reusable Excel/CSV import and export templates inside PIM so teams can import batches or download exact column sets in 1 click.",
            "In Progress",
            "Should Have",
            "Add ability to save and reuse custom Excel/CSV import and export column templates."
        ),
        (
            "P2-10",
            "4. Bulk Actions & Spec Sheets",
            "Buyer",
            "As a Buyer, I want to generate a clean, branded PDF Product Spec Sheet directly from a product's PIM data in 1 click.",
            "Not Started",
            "Must Have",
            "Build branded PDF template generator to download a product spec sheet in 1 click."
        ),

        # --- 5. Versioning & Lifecycle ---
        (
            "P2-11",
            "5. Versioning & Lifecycle",
            "Admin",
            "As an Admin, I want a field-by-field change history on every product (who changed what, old vs. new value, and when) with 1-click undo/restore if a mistake happens.",
            "Not Started",
            "Must Have",
            "Track every field edit (user, date, old vs. new value) in SQL with a 1-click restore button."
        ),
        (
            "P2-12",
            "5. Versioning & Lifecycle",
            "Buyer",
            "As a Buyer, I want to prepare product updates in advance and schedule the date they go active (for seasonal launches or packaging changes) without editing live data early.",
            "Not Started",
            "Could Have",
            "Allow saving draft edits with a future go-live date for seasonal or packaging updates."
        ),
        (
            "P2-13",
            "5. Versioning & Lifecycle",
            "Admin",
            "As an Admin, I want clear product lifecycle states (Draft, Active, Discontinued/Archived) so obsolete products stay out of active lists without losing their history.",
            "Not Started",
            "Must Have",
            "Add Active, Draft, and Archived/Discontinued product states so old items hide cleanly."
        ),

        # --- 6. Collaboration, Permissions & Enrichment ---
        (
            "P2-14",
            "6. Collaboration, Permissions & Enrichment",
            "Admin",
            "As an Admin, I want to restrict editing down to specific sections (e.g., QA edits Compliance only, Buyer edits Buying & Descriptions only) so teams can't accidentally overwrite each other's fields.",
            "Not Started",
            "Should Have",
            "Allow Admin to limit editing rights per section (e.g., QA edits Compliance, Buyer edits Buying)."
        ),
        (
            "P2-15",
            "6. Collaboration, Permissions & Enrichment",
            "Buyer",
            "As a Buyer or QA, I want to leave @mention comments, assign fix tasks with due dates, and get in-app alerts when a product enters my review queue.",
            "Not Started",
            "Must Have",
            "Add product comment thread (@mention), fix tasks with due dates, and in-app queue alerts."
        ),
        (
            "P2-16",
            "6. Collaboration, Permissions & Enrichment",
            "Buyer",
            "As a Buyer, I want a clean rich-text editor, side-by-side multi-language fields (English, French, German), and AI assistance to draft or improve product descriptions inside PIM.",
            "In Progress",
            "Should Have",
            "Upgrade rich-text editor, add side-by-side language tabs, and connect live AI key."
        ),
        (
            "P2-17",
            "6. Collaboration, Permissions & Enrichment",
            "Admin",
            "As an Admin, I want a PIM dashboard showing completeness % by category/family, products missing images or documents, and how many days items wait in each stage.",
            "Not Started",
            "Should Have",
            "Build overview dashboard showing completeness % by category, missing assets, and stage wait times."
        ),
    ]

    total_stories = len(stories_data)
    last_story_row = total_stories + 1  # Row 18

    # ====================================================
    # SHEET 1: Executive Summary
    # ====================================================
    ws1 = wb.active
    ws1.title = "Executive Summary"
    ws1.views.sheetView[0].showGridLines = True

    ws1.merge_cells("A1:G2")
    ws1["A1"] = "PIM Phase 2 — Market-Standard User Stories"
    ws1["A1"].font = TITLE_FONT
    ws1["A1"].fill = NAVY_HEADER_FILL
    ws1["A1"].alignment = Alignment(horizontal='left', vertical='center', indent=1)

    ws1.merge_cells("A3:G3")
    ws1["A3"] = "100% Inside-PIM Capabilities (17 Stories)  |  Benchmarked Against Akeneo, Plytix, Salsify, Pimcore & UnoPim"
    ws1["A3"].font = SUBTITLE_FONT
    ws1["A3"].fill = STEEL_HEADER_FILL
    ws1["A3"].alignment = Alignment(horizontal='left', vertical='center', indent=1)

    cards = [
        ("B5", "B6", "B7", "Phase 2 Stories", f"=COUNTA('Phase 2 User Stories'!A2:A{last_story_row})", "Inside-PIM Scope"),
        ("C5", "C6", "C7", "Done", f'=COUNTIF(\'Phase 2 User Stories\'!E2:E{last_story_row}, "Done")', "Completed"),
        ("D5", "D6", "D7", "In Progress", f'=COUNTIF(\'Phase 2 User Stories\'!E2:E{last_story_row}, "In Progress")', "Partial Prototype"),
        ("E5", "E6", "E7", "Not Started", f'=COUNTIF(\'Phase 2 User Stories\'!E2:E{last_story_row}, "Not Started")', "Planned for Phase 2"),
        ("F5", "F6", "F7", "Must Haves", f'=COUNTIF(\'Phase 2 User Stories\'!F2:F{last_story_row}, "Must Have")', "Top Priorities"),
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

        ws1[btm_cell] = subtitle
        ws1[btm_cell].font = MUTED_FONT
        ws1[btm_cell].fill = CARD_BG_FILL
        ws1[btm_cell].alignment = Alignment(horizontal='center', vertical='center')

        for r in range(5, 8):
            ws1[f"{top_cell[0]}{r}"].border = THIN_BORDER

    # Breakdown by Module
    ws1["A10"] = "Phase 2 Breakdown by Functional Module"
    ws1["A10"].font = Font(name=FONT_NAME, size=13, bold=True, color="1B365D")

    mod_headers = ["Functional Module", "Total", "Done", "In Progress", "Not Started", "Must Have", "Market PIM Benchmark"]
    for col_idx, h in enumerate(mod_headers, 1):
        cell = ws1.cell(row=11, column=col_idx, value=h)
        cell.font = HEADER_FONT
        cell.fill = NAVY_HEADER_FILL
        cell.alignment = Alignment(horizontal='left' if col_idx in [1, 7] else 'center', vertical='center')
        cell.border = THIN_BORDER

    modules = [
        ("1. Product Modeling & Variants", "Standard in Akeneo, UnoPim, Pimcore — Families, Variants, Linked Products."),
        ("2. Media & Document Library (DAM)", "Standard in Plytix, Pimcore, Akeneo — Reusable Media Gallery, Compliance PDFs & Expiry Alerts."),
        ("3. Data Quality & Rules Engine", "Standard in Akeneo, Salsify, Plytix — Channel Completeness & No-Code Data Rules."),
        ("4. Bulk Actions & Spec Sheets", "Standard in Plytix, Akeneo, Salsify — Bulk Edit, Saved Export/Import Templates, 1-Click PDF Spec Sheets."),
        ("5. Versioning & Lifecycle", "Standard in Akeneo, inRiver, Pimcore — Audit History/Restore, Scheduled Updates, Product Archiving."),
        ("6. Collaboration, Permissions & Enrichment", "Standard in Salsify, Akeneo, inRiver — Section Permissions, Comments/Tasks, Multi-Language/AI, Dashboards.")
    ]

    for row_idx, (mod_name, summary) in enumerate(modules, 12):
        ws1.cell(row=row_idx, column=1, value=mod_name).font = BOLD_FONT
        ws1.cell(row=row_idx, column=2, value=f'=COUNTIF(\'Phase 2 User Stories\'!$B$2:$B${last_story_row}, "{mod_name}")').alignment = ALIGN_CENTER
        ws1.cell(row=row_idx, column=3, value=f'=COUNTIFS(\'Phase 2 User Stories\'!$B$2:$B${last_story_row}, "{mod_name}", \'Phase 2 User Stories\'!$E$2:$E${last_story_row}, "Done")').alignment = ALIGN_CENTER
        ws1.cell(row=row_idx, column=4, value=f'=COUNTIFS(\'Phase 2 User Stories\'!$B$2:$B${last_story_row}, "{mod_name}", \'Phase 2 User Stories\'!$E$2:$E${last_story_row}, "In Progress")').alignment = ALIGN_CENTER
        ws1.cell(row=row_idx, column=5, value=f'=COUNTIFS(\'Phase 2 User Stories\'!$B$2:$B${last_story_row}, "{mod_name}", \'Phase 2 User Stories\'!$E$2:$E${last_story_row}, "Not Started")').alignment = ALIGN_CENTER
        ws1.cell(row=row_idx, column=6, value=f'=COUNTIFS(\'Phase 2 User Stories\'!$B$2:$B${last_story_row}, "{mod_name}", \'Phase 2 User Stories\'!$F$2:$F${last_story_row}, "Must Have")').alignment = ALIGN_CENTER
        ws1.cell(row=row_idx, column=7, value=summary).font = REGULAR_FONT

        bg = ZEBRA_FILL if row_idx % 2 == 1 else WHITE_FILL
        for col_idx in range(1, 8):
            c = ws1.cell(row=row_idx, column=col_idx)
            c.fill = bg
            c.border = THIN_BORDER

    tot_row = 12 + len(modules)
    ws1.cell(row=tot_row, column=1, value="Total Phase 2 Scope").font = HEADER_FONT
    ws1.cell(row=tot_row, column=1).fill = STEEL_HEADER_FILL
    for col_idx, col_let in [(2, "B"), (3, "C"), (4, "D"), (5, "E"), (6, "F")]:
        c = ws1.cell(row=tot_row, column=col_idx, value=f"=SUM({col_let}12:{col_let}{tot_row-1})")
        c.font = HEADER_FONT
        c.fill = STEEL_HEADER_FILL
        c.alignment = ALIGN_CENTER
    ws1.cell(row=tot_row, column=7, value="").fill = STEEL_HEADER_FILL
    for col_idx in range(1, 8):
        ws1.cell(row=tot_row, column=col_idx).border = THIN_BORDER

    ws1.column_dimensions["A"].width = 38
    ws1.column_dimensions["B"].width = 14
    ws1.column_dimensions["C"].width = 14
    ws1.column_dimensions["D"].width = 16
    ws1.column_dimensions["E"].width = 16
    ws1.column_dimensions["F"].width = 14
    ws1.column_dimensions["G"].width = 72

    # ====================================================
    # SHEET 2: Phase 2 User Stories (Exact 7 Columns)
    # ====================================================
    ws2 = wb.create_sheet(title="Phase 2 User Stories")
    ws2.views.sheetView[0].showGridLines = True

    headers2 = [
        "Story ID",
        "Functional Module",
        "Role",
        "User Story",
        "Status",
        "Priority",
        "Remaining Work"
    ]

    for col_idx, h in enumerate(headers2, 1):
        cell = ws2.cell(row=1, column=col_idx, value=h)
        cell.font = HEADER_FONT
        cell.fill = NAVY_HEADER_FILL
        cell.alignment = Alignment(horizontal='center' if col_idx in [1, 3, 5, 6] else 'left', vertical='center')
        cell.border = THIN_BORDER

    for row_idx, row_vals in enumerate(stories_data, 2):
        for col_idx, val in enumerate(row_vals, 1):
            cell = ws2.cell(row=row_idx, column=col_idx, value=val)
            cell.font = BOLD_FONT if col_idx in [1, 3, 6] else REGULAR_FONT
            cell.border = THIN_BORDER
            cell.alignment = ALIGN_CENTER if col_idx in [1, 3, 5, 6] else ALIGN_LEFT

            if col_idx == 5:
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

    ws2.auto_filter.ref = f"A1:G{last_story_row}"
    ws2.freeze_panes = "A2"

    ws2.column_dimensions["A"].width = 12
    ws2.column_dimensions["B"].width = 36
    ws2.column_dimensions["C"].width = 12
    ws2.column_dimensions["D"].width = 60
    ws2.column_dimensions["E"].width = 14
    ws2.column_dimensions["F"].width = 14
    ws2.column_dimensions["G"].width = 54

    wb.save(filename)
    print(f"Successfully generated: {filename}")

if __name__ == "__main__":
    build_phase2_excel()
