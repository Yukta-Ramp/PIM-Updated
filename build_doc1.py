"""
Module to generate Document 1: Current System Analysis
"""

import docx
from docx.shared import Inches, Pt, RGBColor
from generate_all_pim_docs import (
    create_base_document, add_title_header, add_heading_1, add_heading_2, add_heading_3,
    add_paragraph, add_bullet, add_callout, add_styled_table
)

def build_document_1(output_filename="01_Current_PIM_System_Analysis.docx"):
    doc = create_base_document("Current System Analysis  |  MS Dynamics PIM & Supplier Workflow")
    
    # Title Banner
    add_title_header(
        doc,
        title="Current System Analysis:\nMS Dynamics Product Workflow",
        subtitle="A Business-Friendly Examination of Our Existing Product Onboarding Setup, Workflow Stages, and Operational Bottlenecks",
        doc_ref="DOC-01",
        date_str="November 2026"
    )
    
    # 1. Executive Summary
    add_heading_1(doc, "1. Executive Summary")
    add_paragraph(
        doc,
        "Managing accurate, high-quality product information is fundamental to our procurement, commercial, and operational success. "
        "Today, our company handles over 10,800 active products using a legacy setup built on Microsoft Dynamics 365 (Dataverse), "
        "interfaced with an external, third-party supplier portal, and relying on separate SharePoint folders for digital files and images."
    )
    add_paragraph(
        doc,
        "While this arrangement has allowed the business to record products, it suffers from severe operational fragmentation. "
        "Product records are scattered across disconnected systems, and the final step in the process—the so-called 'ERP Upload'—is "
        "not an automated integration at all, but merely a static status label that prompts manual, offline data entry by our procurement staff."
    )
    
    add_callout(
        doc,
        "Key Operational Takeaway:\nThe current setup is not a unified Product Information Management (PIM) platform. "
        "Instead, it is a combination of four disconnected tools: MS Dynamics for data forms, an external website for supplier inputs, "
        "SharePoint for pictures/spec sheets, and manual spreadsheet re-typing for ERP entry. "
        "This separation creates data delays, human typing errors, high software licensing costs, and a lack of real-time visibility.",
        title="EXECUTIVE ASSESSMENT: FRAGMENTED ARCHITECTURE",
        style_type="warning"
    )
    
    # 2. The Current Architecture Landscape
    add_heading_1(doc, "2. Current Architecture & System Landscape")
    add_paragraph(
        doc,
        "To understand why a new standalone PIM is necessary, we must examine the four separate components that make up our current environment:"
    )
    
    arch_headers = ["System Component", "Where It Lives", "Primary Function", "Integration Status"]
    arch_data = [
        [
            "1. MS Dynamics 365 (Dataverse)",
            "Cloud CRM/ERP Layer",
            "Stores the master product table (zp_product) with 240+ custom attributes, categories, and review statuses.",
            "Central repository, but difficult to navigate and requires expensive user licenses."
        ],
        [
            "2. Supplier Portal",
            "Separate Third-Party Website",
            "Vendors log in here to enter item specifications, packaging dimensions, barcodes, and lead times.",
            "Completely decoupled from PIM. Operates outside our core Dynamics screens with custom data sync."
        ],
        [
            "3. SharePoint File Storage",
            "Office 365 Cloud Drive",
            "Stores product photography, specification PDFs, and compliance certificates in isolated SKU folders.",
            "Disconnected. There is no direct image preview in Dynamics; staff must manually search folder trees."
        ],
        [
            "4. Downstream ERP System",
            "Core Enterprise Resource Planning",
            "Holds live transactional items for purchase orders, inventory warehousing, and financial accounting.",
            "100% Manual. No automated pipeline exists. Procurement staff manually re-key or import data from Excel."
        ]
    ]
    add_styled_table(doc, arch_headers, arch_data, [1.5, 1.3, 2.3, 1.4])
    
    add_paragraph(
        doc,
        "Because these four components do not share a single unified interface, our teams spend considerable time copying data, "
        "sending reminder emails, and double-checking values across different screens."
    )
    
    # 3. Roles and Responsibilities
    add_heading_1(doc, "3. Key Roles in the Current Workflow")
    add_paragraph(
        doc,
        "The product onboarding lifecycle involves five distinct teams and external partners. Each persona performs specific duties:"
    )
    
    roles_headers = ["Role / Persona", "Team / Affiliation", "Primary Responsibilities in Current System", "Current System Challenges"]
    roles_data = [
        [
            "Procurement Admin",
            "Procurement Operations",
            "Initiates new product records (creates initial shell), inputs tentative SKU and product title, and assigns the item to a specific supplier.",
            "Must navigate slow Dynamics screens; no bulk creation wizard; manual supplier assignment."
        ],
        [
            "Supplier",
            "Third-Party Manufacturing & Supply Partners",
            "Receives product notification, logs into the separate external portal, enters technical dimensions (LxWxH), weights, packaging, barcodes, and lead times.",
            "Works on an isolated external portal; cannot see internal review feedback; struggles with rigid field validations."
        ],
        [
            "Buyer (Reviewer)",
            "Commercial Procurement Team",
            "Reviews vendor-submitted specifications; validates commercial data (cost, selling unit, FSC environmental status, trade terms); ensures market viability.",
            "Must manually cross-check 10 mandatory fields; has to chase suppliers via email if data is incomplete or inaccurate."
        ],
        [
            "QA Reviewer",
            "Quality Assurance & Compliance",
            "Verifies technical accuracy, packaging integrity, environmental/sustainability claims, food contact safety, and material breakdown certificates.",
            "Must manually hunt for spec sheets in SharePoint; no side-by-side revision comparison when suppliers update specs."
        ],
        [
            "ERP Entry Specialist",
            "Procurement / Master Data Team",
            "Checks the product queue once status hits 'ERP Upload'. Manually enters or spreadsheet-uploads the finalized item into the operational ERP.",
            "High risk of human transcription errors; manual bottleneck creates multi-day delays before products can be ordered."
        ]
    ]
    add_styled_table(doc, roles_headers, roles_data, [1.3, 1.3, 2.3, 1.6])
    
    # 4. End-to-End Workflow Stages
    add_heading_1(doc, "4. Step-by-Step Current Product Onboarding Journey")
    add_paragraph(
        doc,
        "Under the existing MS Dynamics business process flow ('Supplier Stock Registration Process'), a product moves linearly through five distinct stages:"
    )
    
    add_heading_2(doc, "Stage 1: Product Initiation (Draft Stage)")
    add_bullet(doc, "An Admin in the Procurement Team creates a new item shell inside MS Dynamics 365.", "Trigger & Action: ")
    add_bullet(doc, "A stock code (SKU) and basic provisional title are entered.", "Data Captured: ")
    add_bullet(doc, "The Admin assigns a Supplier Account to the product record.", "Handoff: ")
    add_bullet(doc, "Product status is set to 'Draft'. The product is now ready for vendor specification input.", "Result: ")
    
    add_heading_2(doc, "Stage 2: Supplier Specification Enrichment (External Portal)")
    add_bullet(doc, "The external supplier is notified that a new product assignment is waiting.", "Trigger: ")
    add_bullet(doc, "The supplier logs into an external portal built completely outside MS Dynamics.", "Environment: ")
    add_bullet(doc, "The supplier enters physical dimensions (length, width, height), gross/net weights, packaging hierarchy (units per case, layers per pallet), barcode numbers, and manufacturing lead period.", "Action: ")
    add_bullet(doc, "Once the supplier hits 'Submit', the external portal transmits data back to Dynamics, moving the record to 'Submitted' status.", "Result: ")
    
    add_heading_2(doc, "Stage 3: Buyer Review (Commercial & Operational Check)")
    add_bullet(doc, "The commercial Buyer responsible for the product category receives the record in their Dynamics queue.", "Trigger: ")
    add_bullet(doc, "The Buyer reviews all supplier entries for commercial viability, pricing agreement, order lead times, and retail barcode accuracy.", "Action: ")
    add_bullet(doc, "Dynamics enforces ten mandatory fields at this stage (Supplier Account, Lead Period, Barcode, Selling Unit, FSC certification, Short & Long Descriptions). If any are blank, the form blocks advancement.", "Rule Enforcement: ")
    add_bullet(doc, "Once satisfied, the Buyer clicks 'Next Stage', sending the record to QA.", "Result: ")
    
    add_heading_2(doc, "Stage 4: Quality Assurance (QA Review)")
    add_bullet(doc, "The QA Compliance team opens the product record for technical scrutiny.", "Trigger: ")
    add_bullet(doc, "QA checks material breakdown (e.g., plastic vs. cardboard percentages), environmental attributes, packaging recyclability, and safety data.", "Action: ")
    add_bullet(doc, "If the supplier changed key physical specifications after initial review, the system demands a 'Revision Justification' note and bumps the revision counter (+1).", "Rule Enforcement: ")
    add_bullet(doc, "Once approved, the QA reviewer moves the product stage to 'ERP Upload'.", "Result: ")
    
    add_heading_2(doc, "Stage 5: ERP Upload Status (Manual ERP Handoff)")
    add_bullet(doc, "The product reaches the final visual stage labelled 'ERP Upload'.", "Trigger: ")
    add_callout(
        doc,
        "Critical Distinction:\nReaching 'ERP Upload' does NOT automatically transmit the item to the ERP. "
        "It is merely a visual status flag. At this point, a member of the procurement team must manually export "
        "or copy the product information and manually re-enter it into the live ERP system so purchase orders can be placed.",
        title="PROCESS REALITY CHECK",
        style_type="warning"
    )
    add_bullet(doc, "Once manual ERP entry is confirmed, the product is live in the company's transactional system.", "Final Outcome: ")
    
    # 5. Business Rules in Current System
    add_heading_1(doc, "5. Current Business Rules & Form Automation")
    add_paragraph(
        doc,
        "Our investigation of the Dynamics setup revealed four specific business rules and scripts that control how data behaves:"
    )
    
    rule_headers = ["Rule Name", "When It Fires", "What It Does (Business Logic)", "Impact on Users"]
    rule_data = [
        [
            "1. Buyer Review Mandatory Fields",
            "When stage moves to 'Buyer Review'",
            "Locks the form and requires 10 specific fields before saving (Supplier, Lead Period, Descriptions, Barcode, Selling Unit, FSC status).",
            "Prevents incomplete items from proceeding, but frustrates users if supplier skipped minor fields."
        ],
        [
            "2. SKU Auto-Default",
            "On product creation or update",
            "If the SKU field is left empty, the system automatically copies the internal 'Unique Stock Code' into the SKU field.",
            "Helpful safety rule that prevents nameless items from existing in the database."
        ],
        [
            "3. Dynamic Pallet Hiding",
            "When 'Pallet Type' dropdown changes",
            "If Pallet Type is set to 'Not Applicable', 5 pallet fields (Pallet Quantity, Height, Weight, Layers) are hidden automatically.",
            "Keeps the screen clean for products that are shipped as single parcels or loose cartons."
        ],
        [
            "4. Spec Revision Tracker",
            "When technical specs are edited",
            "If dimensions or materials are modified after initial approval, the system requires a written 'Revision Justification' and increments revision by +1.",
            "Provides audit control, but can block urgent updates if justification is not provided."
        ]
    ]
    add_styled_table(doc, rule_headers, rule_data, [1.4, 1.4, 2.4, 1.3])
    
    # 6. Pain Points & Inefficiencies
    add_heading_1(doc, "6. Key Pain Points, Risks & Operational Bottlenecks")
    add_paragraph(
        doc,
        "While the current system has supported baseline operations, day-to-day users experience significant friction. "
        "The following six major bottlenecks justify building our own standalone PIM:"
    )
    
    add_heading_2(doc, "1. Disconnected Supplier Portal")
    add_paragraph(
        doc,
        "Because the supplier portal was built as an external add-on, it has its own separate database and login structure. "
        "Procurement buyers cannot see real-time edits while the supplier is typing. When suppliers encounter problems or "
        "leave mandatory fields blank, buyers must write external emails back and forth, dragging the onboarding process out for weeks."
    )
    
    add_heading_2(doc, "2. The 'ERP Upload' Status Illusion")
    add_paragraph(
        doc,
        "Stakeholders frequently assume that once a product reaches 'ERP Upload', it is automatically sent to the transactional system. "
        "In reality, this is merely a text flag. Procurement staff must manually open ERP screens, re-type product codes, dimensions, "
        "and vendor account numbers, introducing high risks of typos, transpositions, and order delays."
    )
    
    add_heading_2(doc, "3. Desynchronization of Status Dropdown and Stage Progress Bar")
    add_paragraph(
        doc,
        "In MS Dynamics, the visual chevron bar at the top of the screen (Draft -> Buyer Review -> QA -> ERP Upload) and the "
        "actual 'Status' field dropdown are completely disconnected. A user can change the status dropdown to 'Submitted' "
        "while the visual bar remains on 'Draft'. This creates immense confusion over the true state of a product."
    )
    
    add_heading_2(doc, "4. Disconnected Media & Documents in SharePoint")
    add_paragraph(
        doc,
        "Product photographs, packaging artwork, and technical spec sheets do not appear inside MS Dynamics. Instead, they sit "
        "in disconnected SharePoint folders organized by SKU. Buyers and QA inspectors must keep two browser windows open, "
        "manually searching SharePoint to see what a product looks like while reviewing text in Dynamics."
    )
    
    add_heading_2(doc, "5. Expensive Licensing and Slow System Performance")
    add_paragraph(
        doc,
        "Microsoft Dynamics requires costly per-user monthly licenses. For team members who only need to review a few products a week, "
        "this cost is disproportionately high. Furthermore, loading our catalog of 10,800+ products in Dynamics takes multiple seconds "
        "per page, making bulk browsing, filtering, and spreadsheet export tedious and slow."
    )
    
    add_heading_2(doc, "6. Lack of E-Commerce Readiness & Syndication")
    add_paragraph(
        doc,
        "Dynamics has no native capability to format product titles, descriptions, and imagery for modern digital sales channels "
        "(such as web shops, customer portals, or digital marketplaces). Marketing copy must be manually created elsewhere."
    )
    
    # 7. Summary & Next Steps
    add_heading_1(doc, "7. Strategic Requirements for the New In-House PIM")
    add_paragraph(
        doc,
        "To permanently resolve these issues, our new standalone PIM system must achieve the following core objectives:"
    )
    add_bullet(doc, "Unify all product information, stages, and files into a single, intuitive platform.", "Single Source of Truth: ")
    add_bullet(doc, "Provide sub-second search and filtering across all 10,800+ products without lag.", "High Performance: ")
    add_bullet(doc, "Enforce strict, automated stage validation so the status and stage bar never get out of sync.", "Reliable Workflow: ")
    add_bullet(doc, "Integrate native Excel import and export so commercial teams can review and prepare ERP batches effortlessly.", "Excel Power Tools: ")
    add_bullet(doc, "Eliminate recurring per-user software license fees by building an owned, customizable solution.", "Cost Elimination: ")
    
    add_callout(
        doc,
        "Next Steps:\nPlease refer to Document 02 ('MVP Specification: Modern In-House PIM Solution') "
        "to review the exact functional scope, user screens, and technology architecture of the Minimum Viable Product we are creating.",
        title="TRANSITION TO MVP",
        style_type="success"
    )
    
    doc.save(output_filename)
    print(f"Successfully generated: {output_filename}")

if __name__ == "__main__":
    build_document_1()
