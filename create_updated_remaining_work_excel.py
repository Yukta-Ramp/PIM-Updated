"""
Generates User Stories/PIM_MVP_Final_User_Stories_Updated.xlsx
Preserves the user's exact 14 final stories, 7 columns, statuses, and priorities from
PIM_MVP_Final_User_Stories.xlsx, with updated, simple, and short 'Remaining Work'
descriptions and accurate Executive Summary formulas.
"""

import os
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

def build_updated_excel(filename=os.path.join("User Stories", "PIM_MVP_Final_User_Stories_Updated.xlsx")):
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
    # User's Exact 14 Final Stories + Short & Simple Remaining Work
    # Columns: Story ID, Functional Module, Role, User Story, Status, Priority, Remaining Work
    # ====================================================
    stories_data = [
        (
            "MVP-01",
            "1. Product Setup & Layout",
            "Admin",
            "As an Admin, I want to create a new product with its basic details (SKU, Name, Division) and assign it to a Supplier so that onboarding starts cleanly inside the PIM.",
            "Not Started",
            "Must Have",
            "Build the 'New Product' form (SKU, Name, Division, Supplier) and save new items in Draft status."
        ),
        (
            "MVP-02",
            "1. Product Setup & Layout",
            "Admin",
            "As an Admin, I want product details organized into clear sections with a left-hand jump menu (Identity, Descriptions & SEO, Classification, Supplier & Buying, Packaging, Compliance, Sustainability, and Web Shop) so I can quickly find and edit the fields I need.",
            "Done",
            "Must Have",
            "None (Done)."
        ),
        (
            "MVP-03",
            "2. External Supplier Portal Sync",
            "Admin",
            "As an Admin, I want to create a product and assign a Supplier in the PIM.",
            "Not Started",
            "Must Have",
            "Send newly assigned products from PIM to the external Supplier Portal."
        ),
        (
            "MVP-04",
            "2. External Supplier Portal Sync",
            "Buyer",
            "As a Buyer, I want the PIM to receive updated product specifications and automatically move the product status to Submitted so I can start Buyer Review.",
            "Not Started",
            "Must Have",
            "Build receiving connection in PIM to accept updated specs and auto-set status to Submitted."
        ),
        (
            "MVP-05",
            "3. 5-Stage Approval Workflow",
            "Admin",
            "As an Admin, I want a unified 5-stage workflow (Draft -> Submitted -> Buyer Review -> QA Review -> ERP Upload (Approved)) where status and progress bar always stay in sync and stages cannot be skipped.",
            "Done",
            "Must Have",
            "Test all 5 stages end-to-end with real users before go-live."
        ),
        (
            "MVP-06",
            "3. 5-Stage Approval Workflow",
            "Buyer",
            "As a Buyer, I want to review submitted products and be stopped from sending a product to QA if any required fields are empty, so that only complete products reach QA.",
            "Done",
            "Must Have",
            "None (Done)."
        ),
        (
            "MVP-07",
            "3. 5-Stage Approval Workflow",
            "Buyer",
            "As a Buyer, I want to send an incomplete or incorrect product back from 'Buyer Review' with a short reason so issues are fixed before QA review.",
            "Not Started",
            "Must Have",
            "Add a 'Send Back' reason popup box when moving a product backward."
        ),
        (
            "MVP-08",
            "4. Data Quality & Helpers",
            "Buyer",
            "As a Buyer, I want the PIM to automatically fill in the product dimensions (LxWxH) and standard description from basic product details so I don't have to type them manually.",
            "Not Started",
            "Should Have",
            "Enable auto-fill for LxWxH and standard description, and fix duplicate words in description."
        ),
        (
            "MVP-09",
            "4. Data Quality & Helpers",
            "Buyer",
            "As a Buyer, I want to see a live completeness score and quick checklist of missing fields ('To Fix', 'Tips', 'Ready') on every product so I immediately know what still needs filling in.",
            "In Progress",
            "Must Have",
            "Show completeness % directly on the product header and list (currently only inside Checks drawer)."
        ),
        (
            "MVP-10",
            "5. Categories & Dropdown Settings",
            "Admin",
            "As an Admin, I want to manage our 4-level product category tree (Division -> Class Group -> Category -> Sub-Category) so all products stay neatly organized.",
            "Done",
            "Must Have",
            "None (Done)."
        ),
        (
            "MVP-11",
            "5. Categories & Dropdown Settings",
            "Admin",
            "As an Admin, I want to manage all product dropdown lists (add, rename, merge duplicates, or delete unused options) so that dropdown choices stay clean and accurate.",
            "Not Started",
            "Must Have",
            "Connect dropdown management to SQL database and verify add, rename, merge, and delete."
        ),
        (
            "MVP-12",
            "6. Images, Documents & Web Copy",
            "Buyer",
            "As a Buyer, I want to see real product images directly inside the PIM product page so I don't have to search separate SharePoint folders to see what a product looks like.",
            "In Progress",
            "Must Have",
            "Link real product images from SharePoint or add image upload (currently placeholders)."
        ),
        (
            "MVP-13",
            "7. Role-Based Access",
            "Admin",
            "As an Admin, I want role-based logins across our 3 internal PIM roles (Admin, Buyer, QA) so each team can only approve stages and edit areas belonging to their role.",
            "In Progress",
            "Must Have",
            "Add user login screen and restrict stage approvals & settings by role (Admin, Buyer, QA)."
        ),
        (
            "MVP-14",
            "8. Database & Data Migration",
            "Admin",
            "As an Admin, I want all PIM data (products, categories, dropdown lists, users, and workflow notes) stored in a central SQL database instead of local JSON files.",
            "Not Started",
            "Must Have",
            "Create SQL database, move PIM off local JSON files, migrate existing products, and enable daily backups."
        ),
    ]

    total_stories = len(stories_data)
    last_story_row = total_stories + 1  # Row 15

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
    ws1["A3"] = "Final MVP Scope (14 Stories)  |  Internal PIM Roles: Admin, Buyer, QA  |  Updated Remaining Work"
    ws1["A3"].font = SUBTITLE_FONT
    ws1["A3"].fill = STEEL_HEADER_FILL
    ws1["A3"].alignment = Alignment(horizontal='left', vertical='center', indent=1)

    cards = [
        ("B5", "B6", "B7", "Final MVP Stories", f"=COUNTA('MVP User Stories'!A2:A{last_story_row})", "Agreed Scope"),
        ("C5", "C6", "C7", "Done", f'=COUNTIF(\'MVP User Stories\'!E2:E{last_story_row}, "Done")', "Working Today"),
        ("D5", "D6", "D7", "In Progress", f'=COUNTIF(\'MVP User Stories\'!E2:E{last_story_row}, "In Progress")', "Partially Built"),
        ("E5", "E6", "E7", "Not Started", f'=COUNTIF(\'MVP User Stories\'!E2:E{last_story_row}, "Not Started")', "To Be Built"),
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

    mod_headers = ["Functional Module", "Total", "Done", "In Progress", "Not Started", "% Done", "What Remains (Short Summary)"]
    for col_idx, h in enumerate(mod_headers, 1):
        cell = ws1.cell(row=11, column=col_idx, value=h)
        cell.font = HEADER_FONT
        cell.fill = NAVY_HEADER_FILL
        cell.alignment = Alignment(horizontal='left' if col_idx in [1, 7] else 'center', vertical='center')
        cell.border = THIN_BORDER

    modules = [
        ("1. Product Setup & Layout", "Section layout is done; build the New Product form."),
        ("2. External Supplier Portal Sync", "Connect outbound & inbound data sync with external Supplier Portal."),
        ("3. 5-Stage Approval Workflow", "Workflow & Buyer checks are done; add Send-Back reason box & run UAT."),
        ("4. Data Quality & Helpers", "Show completeness % on header/list; enable & clean up auto-fill helper."),
        ("5. Categories & Dropdown Settings", "Category tree is done; connect dropdown management to SQL."),
        ("6. Images, Documents & Web Copy", "Link real product images (replace placeholders)."),
        ("7. Role-Based Access", "Add login screen & role permissions for Admin, Buyer, QA."),
        ("8. Database & Data Migration", "Move from local JSON files to SQL database & migrate existing products.")
    ]

    for row_idx, (mod_name, summary) in enumerate(modules, 12):
        ws1.cell(row=row_idx, column=1, value=mod_name).font = BOLD_FONT
        ws1.cell(row=row_idx, column=2, value=f'=COUNTIF(\'MVP User Stories\'!$B$2:$B${last_story_row}, "{mod_name}")').alignment = ALIGN_CENTER
        ws1.cell(row=row_idx, column=3, value=f'=COUNTIFS(\'MVP User Stories\'!$B$2:$B${last_story_row}, "{mod_name}", \'MVP User Stories\'!$E$2:$E${last_story_row}, "Done")').alignment = ALIGN_CENTER
        ws1.cell(row=row_idx, column=4, value=f'=COUNTIFS(\'MVP User Stories\'!$B$2:$B${last_story_row}, "{mod_name}", \'MVP User Stories\'!$E$2:$E${last_story_row}, "In Progress")').alignment = ALIGN_CENTER
        ws1.cell(row=row_idx, column=5, value=f'=COUNTIFS(\'MVP User Stories\'!$B$2:$B${last_story_row}, "{mod_name}", \'MVP User Stories\'!$E$2:$E${last_story_row}, "Not Started")').alignment = ALIGN_CENTER

        pct_cell = ws1.cell(row=row_idx, column=6, value=f'=IF(B{row_idx}=0,0,C{row_idx}/B{row_idx})')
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

    # Breakdown by Role
    role_start = tot_row + 3
    ws1.cell(row=role_start, column=1, value="Breakdown by Internal PIM Role").font = Font(name=FONT_NAME, size=13, bold=True, color="1B365D")

    r_headers = ["Role", "Total", "Done", "In Progress", "Not Started", "% Done", "Role Focus"]
    for col_idx, h in enumerate(r_headers, 1):
        cell = ws1.cell(row=role_start + 1, column=col_idx, value=h)
        cell.font = HEADER_FONT
        cell.fill = NAVY_HEADER_FILL
        cell.alignment = Alignment(horizontal='left' if col_idx in [1, 7] else 'center', vertical='center')
        cell.border = THIN_BORDER

    roles_meta = [
        ("Admin", "Product creation, layout, Supplier Portal send, 5-stage workflow, categories, dropdowns, logins, SQL DB."),
        ("Buyer", "Incoming product specs, Buyer Review checks, Send-Back notes, completeness score, auto-fill, product images."),
        ("QA", "Approves items in QA Review (sets status to ERP Upload) or sends back to Buyer Review under MVP-05 & MVP-13.")
    ]

    for idx, (r_name, r_desc) in enumerate(roles_meta):
        r_row = role_start + 2 + idx
        ws1.cell(row=r_row, column=1, value=r_name).font = BOLD_FONT
        ws1.cell(row=r_row, column=2, value=f'=COUNTIF(\'MVP User Stories\'!$C$2:$C${last_story_row}, "{r_name}")').alignment = ALIGN_CENTER
        ws1.cell(row=r_row, column=3, value=f'=COUNTIFS(\'MVP User Stories\'!$C$2:$C${last_story_row}, "{r_name}", \'MVP User Stories\'!$E$2:$E${last_story_row}, "Done")').alignment = ALIGN_CENTER
        ws1.cell(row=r_row, column=4, value=f'=COUNTIFS(\'MVP User Stories\'!$C$2:$C${last_story_row}, "{r_name}", \'MVP User Stories\'!$E$2:$E${last_story_row}, "In Progress")').alignment = ALIGN_CENTER
        ws1.cell(row=r_row, column=5, value=f'=COUNTIFS(\'MVP User Stories\'!$C$2:$C${last_story_row}, "{r_name}", \'MVP User Stories\'!$E$2:$E${last_story_row}, "Not Started")').alignment = ALIGN_CENTER
        p_c = ws1.cell(row=r_row, column=6, value=f'=IF(B{r_row}=0,0,C{r_row}/B{r_row})')
        p_c.alignment = ALIGN_CENTER
        p_c.number_format = '0.0%'
        p_c.font = BOLD_FONT
        ws1.cell(row=r_row, column=7, value=r_desc).font = REGULAR_FONT

        bg = ZEBRA_FILL if idx % 2 == 1 else WHITE_FILL
        for col_idx in range(1, 8):
            c = ws1.cell(row=r_row, column=col_idx)
            c.fill = bg
            c.border = THIN_BORDER

    ws1.column_dimensions["A"].width = 34
    ws1.column_dimensions["B"].width = 14
    ws1.column_dimensions["C"].width = 14
    ws1.column_dimensions["D"].width = 16
    ws1.column_dimensions["E"].width = 16
    ws1.column_dimensions["F"].width = 14
    ws1.column_dimensions["G"].width = 70

    # ====================================================
    # SHEET 2: MVP User Stories (Exact 7 Columns)
    # ====================================================
    ws2 = wb.create_sheet(title="MVP User Stories")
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
    ws2.column_dimensions["B"].width = 30
    ws2.column_dimensions["C"].width = 12
    ws2.column_dimensions["D"].width = 58
    ws2.column_dimensions["E"].width = 14
    ws2.column_dimensions["F"].width = 14
    ws2.column_dimensions["G"].width = 52

    wb.save(filename)
    print(f"Successfully generated: {filename}")

if __name__ == "__main__":
    build_updated_excel()
