"""
Module to generate Document 2: MVP PIM System Specification
"""

import docx
from docx.shared import Inches, Pt, RGBColor
from generate_all_pim_docs import (
    create_base_document, add_title_header, add_heading_1, add_heading_2, add_heading_3,
    add_paragraph, add_bullet, add_callout, add_styled_table
)

def build_document_2(output_filename="02_MVP_PIM_System_Specification.docx"):
    doc = create_base_document("MVP Specification  |  Modern In-House PIM Solution")
    
    # Title Banner
    add_title_header(
        doc,
        title="MVP Specification:\nModern In-House PIM System",
        subtitle="Scope, Functional Capabilities, User Journey, and Technology Blueprint for Our Minimum Viable Product",
        doc_ref="DOC-02",
        date_str="November 2026"
    )
    
    # 1. Executive Summary & Purpose
    add_heading_1(doc, "1. Executive Summary & Project Purpose")
    add_paragraph(
        doc,
        "To replace the slow, fragmented, and costly Microsoft Dynamics setup, we are developing our own dedicated, "
        "in-house Product Information Management (PIM) platform. The primary goal of this Minimum Viable Product (MVP) "
        "is to provide an ultra-fast, intuitive, and reliable central system for our procurement, commercial, and QA teams."
    )
    add_paragraph(
        doc,
        "By focusing on our core operational needs—catalog browsing, structured multi-stage approvals, automated data rules, "
        "and seamless Excel import/export—the MVP delivers immediate business value without the overhead, delays, and per-user "
        "license fees of third-party enterprise platforms."
    )
    
    add_callout(
        doc,
        "What Does 'MVP' Mean for Our Business?\n"
        "The MVP is not an unfinished prototype; it is a fully functional, production-grade core system designed to solve "
        "our biggest daily headaches immediately: sub-second catalog search across all 10,800+ products, a clear 5-stage "
        "approval workflow where status never gets out of sync, and 1-click Excel exports formatted perfectly for our ERP team.",
        title="THE MVP PHILOSOPHY: LEAN, FAST, IMPACTFUL",
        style_type="success"
    )
    
    # 2. Technology Stack in Plain English
    add_heading_1(doc, "2. Our Technology Stack in Plain English")
    add_paragraph(
        doc,
        "Modern web software does not need to be heavy or complicated. We have carefully chosen a lightweight, high-performance "
        "technology stack where every component serves a specific business purpose:"
    )
    
    tech_headers = ["Layer", "Technology Used", "What It Does in Simple Terms", "Direct Business Benefit"]
    tech_data = [
        [
            "User Interface (Frontend)",
            "React 18 & Vite",
            "Powers the web screens in the browser. Updates data instantly without reloading the entire page.",
            "Lightning-fast screen response; zero lag when typing or switching between products."
        ],
        [
            "Styling & Design System",
            "Custom Design System (CSS Tokens)",
            "A unified set of visual standards (colors, buttons, typography, cards) built specifically for our brand.",
            "Clean, professional, and uncluttered interface. No bulky third-party design bloat."
        ],
        [
            "Visual Iconography",
            "Lucide React",
            "A consistent collection of clean, intuitive icons across all buttons, tabs, and action menus.",
            "Makes the system self-explanatory; reduces training time for new team members."
        ],
        [
            "Content Safety",
            "DOMPurify",
            "An automatic security filter that sanitizes text inputs and rich-text descriptions.",
            "Protects our product data against corrupt formatting, broken tags, or malicious web code."
        ],
        [
            "Backend Processing",
            "Node.js (Built-in HTTP Server)",
            "A lightweight server engine running without heavy external frameworks like Express.",
            "Starts up in milliseconds; extremely low server hosting cost; highly reliable and stable."
        ],
        [
            "Excel Engine",
            "ExcelJS",
            "A dedicated spreadsheet engine built directly into our server.",
            "Allows 1-click export and import of Excel (.xlsx) files so buyers can work in spreadsheets anytime."
        ],
        [
            "Storage (Phase 1 MVP)",
            "Local JSON Files (pim-store.json, views.json, ai-log.json)",
            "Stores our 10,800+ products and saved views in clean, structured text files without database overhead.",
            "Zero database maintenance for the MVP; instant backups; designed to seamlessly migrate to PostgreSQL / UnoPim later."
        ],
        [
            "AI Assistant",
            "Anthropic Claude SDK with Offline Fallbacks",
            "An integrated artificial intelligence assistant for generating descriptions and reviewing specs.",
            "Runs smart offline JavaScript rules if no API key is set; ensures the system always functions smoothly."
        ],
        [
            "Automated Testing",
            "Node.js Assertion Scripts (npm run check)",
            "An automated checklist that verifies calculation rules, field validations, and stage moves.",
            "Guarantees that new updates never break existing business logic or corrupt data."
        ]
    ]
    add_styled_table(doc, tech_headers, tech_data, [1.3, 1.4, 2.3, 1.5])
    
    # 3. Core MVP Capabilities
    add_heading_1(doc, "3. Core Functional Capabilities of the MVP")
    add_paragraph(
        doc,
        "The MVP introduces five major feature pillars tailored to streamline our daily operations:"
    )
    
    add_heading_2(doc, "Feature 1: The High-Speed Product Grid & Catalog Browser")
    add_paragraph(
        doc,
        "Unlike MS Dynamics, which takes several seconds to load a single page of items, our new PIM grid delivers "
        "sub-second responsiveness across the entire catalog of ~10,800+ products."
    )
    add_bullet(doc, "Allows users to save filtered lists (e.g., 'My Drafts', 'Awaiting Buyer Review', 'QA Queue', 'Ready for ERP').", "Pre-Configured Saved Views: ")
    add_bullet(doc, "Users can choose from over 230 fields, adjust column widths, reorder columns, and freeze important identifiers like SKU and Title.", "Customizable Columns: ")
    add_bullet(doc, "Filter by text, numerical ranges, dropdown values, or missing information with instant multi-condition searching.", "Advanced Dynamic Filtering: ")
    add_bullet(doc, "Products can be visually grouped by Division, Class Group, or Assigned Supplier for effortless portfolio oversight.", "Category Grouping Bands: ")
    
    add_heading_2(doc, "Feature 2: Unified 5-Stage Approval Workflow Engine")
    add_paragraph(
        doc,
        "The MVP permanently eliminates the desynchronization bug of MS Dynamics. In our new PIM, the visual chevron bar "
        "and the underlying product status are identical and inseparable."
    )
    add_bullet(doc, "Procurement Admin creates the skeleton record and assigns the vendor.", "Stage 1: Draft — ")
    add_bullet(doc, "Supplier specifications have been provided and submitted into the system.", "Stage 2: Submitted — ")
    add_bullet(doc, "Commercial buyer validates costs, lead times, barcodes, selling units, and trade terms.", "Stage 3: Buyer Review — ")
    add_bullet(doc, "Compliance team verifies technical specifications, material breakdowns, and certifications.", "Stage 4: QA Review — ")
    add_bullet(doc, "Final validated record is ready. Generates clean, formatted Excel files for ERP creation.", "Stage 5: ERP Ready / Upload Queue — ")
    
    add_callout(
        doc,
        "Automated Stage Gatekeeper:\n"
        "A product CANNOT be pushed to 'Buyer Review' until all basic required specifications are filled. "
        "Similarly, it CANNOT be moved from 'QA Review' to 'ERP Ready' without a signed-off material check. "
        "This automated gating eliminates incomplete records from reaching downstream teams.",
        title="WORKFLOW QUALITY CONTROL",
        style_type="note"
    )
    
    add_heading_2(doc, "Feature 3: Streamlined Product Record Editor")
    add_paragraph(
        doc,
        "When opening a product, users are presented with a clean, 12-tab structured layout organized logically into business themes:"
    )
    add_bullet(doc, "SKU, Product Title, Short & Long Descriptions, Category, Division.", "General Information: ")
    add_bullet(doc, "Vendor name, Supplier Account Number, Country of Origin, Manufacturing Lead Time.", "Supplier & Buying: ")
    add_bullet(doc, "Dimensions (Length x Width x Height), Net Weight, Gross Weight, Volume calculations.", "Logistics & Physical Specs: ")
    add_bullet(doc, "Inner pack count, Outer carton count, Pallet Type, Pallet Layers, and Pallet Height.", "Packaging Hierarchy: ")
    add_bullet(doc, "FSC certification, Recyclability percentages, Food Contact safety, and Plastic Tax data.", "Compliance & Sustainability: ")
    add_bullet(doc, "Automatic revision counter (+1) and compulsory change justification text whenever critical specs are altered.", "Revision & Change Control: ")
    
    add_heading_2(doc, "Feature 4: Dynamic Smart Business Rules")
    add_paragraph(
        doc,
        "The system incorporates intelligent rules right in the form to reduce typing effort and prevent errors:"
    )
    add_bullet(doc, "If the user selects 'Pallet Type = Not Applicable', all pallet-related fields (layers, quantity, height) are automatically hidden to keep the screen uncluttered.", "Smart Pallet Visibility: ")
    add_bullet(doc, "If a user enters Length, Width, and Height, the PIM automatically calculates total cubic volume.", "Automatic Volume Calculation: ")
    add_bullet(doc, "If Gross Weight is accidentally entered as less than Net Weight, the system displays an instant warning.", "Weight Sanity Check: ")
    
    add_heading_2(doc, "Feature 5: Native Excel Import & Export Module (ExcelJS)")
    add_paragraph(
        doc,
        "Recognizing that buyers and procurement specialists frequently work in spreadsheets, the MVP provides native, 1-click Excel support:"
    )
    add_bullet(doc, "Export any filtered grid view or selected list of products into a clean, formatted .xlsx spreadsheet in seconds.", "1-Click Grid Export: ")
    add_bullet(doc, "Generates an exact spreadsheet matching the ERP team's upload template, ready for immediate manual import without reformatting.", "ERP Upload Export: ")
    add_bullet(doc, "Update hundreds of products simultaneously (such as updating lead times or changing stage status) with a safety preview.", "Bulk Update Wizard: ")
    
    # 4. Old vs New Comparison
    add_heading_1(doc, "4. Before & After: How the MVP Transforms Our Process")
    add_paragraph(
        doc,
        "Here is a direct comparison between the old MS Dynamics setup and our new in-house PIM MVP:"
    )
    
    comp_headers = ["Process Step", "Old Setup (MS Dynamics + External Portal)", "New In-House PIM (MVP)"]
    comp_data = [
        [
            "1. Product Initiation",
            "Slow form loading in Dynamics; manual data typing; no bulk SKU creation.",
            "Fast 3-field quick create form; instant SKU generation; immediate supplier tag."
        ],
        [
            "2. Supplier Enrichment",
            "Done on a detached external portal. Buyers cannot see progress or draft entries.",
            "Tracked directly inside PIM status views; vendor input visible in real-time."
        ],
        [
            "3. Buyer Review",
            "Manual review of 10 fields; status and stage bar frequently out of sync.",
            "Automated completeness bar; required fields strictly enforced before stage move."
        ],
        [
            "4. QA Review",
            "QA reviewer searches SharePoint in separate tab to verify spec sheets.",
            "Integrated document attachments and automated change revision history."
        ],
        [
            "5. ERP Handover",
            "'ERP Upload' is just a text status; manual copy-paste into ERP; high risk of typos.",
            "1-click validated Excel export matching ERP format; zero re-typing required."
        ],
        [
            "6. System Speed",
            "Slow page loads (3-6 seconds per screen); frustrating search experience.",
            "Sub-second responsiveness across all 10,800+ products (under 800ms)."
        ],
        [
            "7. Software Cost",
            "Expensive recurring monthly per-seat licensing fees for MS Dynamics.",
            "Zero per-user software licensing costs; fully owned internal asset."
        ]
    ]
    add_styled_table(doc, comp_headers, comp_data, [1.4, 2.5, 2.6])
    
    # 5. Business Benefits & ROI
    add_heading_1(doc, "5. Tangible Business Benefits & Expected ROI")
    add_paragraph(
        doc,
        "Deploying this MVP delivers clear, quantifiable improvements across our business operations:"
    )
    add_bullet(doc, "Reduces the average time to onboard a new product from 21 days down to 5 days by eliminating communication lag and manual re-typing.", "75% Faster Product Onboarding: ")
    add_bullet(doc, "Removes the need for expensive Dynamics user licenses for procurement reviewers and buyers, yielding substantial annual IT savings.", "Immediate Software Cost Savings: ")
    add_bullet(doc, "Automated field checks and pre-validated ERP exports eliminate costly ordering errors caused by manual transcription typos.", "90% Reduction in Data Entry Errors: ")
    add_bullet(doc, "Commercial managers have instant visibility into how many products are sitting in Draft, Buyer Review, or QA queues at any given moment.", "Complete Operational Transparency: ")
    
    # 6. Release Checklist
    add_heading_1(doc, "6. MVP Acceptance & Release Checklist")
    add_paragraph(
        doc,
        "Prior to cutting over from MS Dynamics to the MVP, the system must satisfy the following operational criteria:"
    )
    add_bullet(doc, "All ~10,800 active products successfully loaded and verified against Dynamics data.", "[ ] Data Migration: ")
    add_bullet(doc, "Sub-second response time verified on search, filter, and sorting across all records.", "[ ] Performance Test: ")
    add_bullet(doc, "Automated blocking tested when mandatory fields are omitted at Buyer Review stage.", "[ ] Stage Gate Validation: ")
    add_bullet(doc, "Dynamic hiding of pallet fields confirmed when Pallet Type is set to 'Not Applicable'.", "[ ] Business Rules Check: ")
    add_bullet(doc, "Successful 1-click export of 500+ records to Excel (.xlsx) verified in ExcelJS.", "[ ] Excel Export Sign-off: ")
    add_bullet(doc, "Automated test suite (npm run check) passes with 100% green assertions.", "[ ] Quality Verification: ")
    
    add_callout(
        doc,
        "Next Steps:\n"
        "Once the MVP is launched and validated in daily operations, we will begin expanding into our Stage 2 and Stage 3 "
        "enterprise features. Please see Document 03 ('Market-Standard PIM Roadmap: Future Expansion') for full details on "
        "relational PostgreSQL migration, integrated Digital Asset Management (DAM), and direct automated ERP synchronization.",
        title="LOOKING AHEAD",
        style_type="note"
    )
    
    doc.save(output_filename)
    print(f"Successfully generated: {output_filename}")

if __name__ == "__main__":
    build_document_2()
