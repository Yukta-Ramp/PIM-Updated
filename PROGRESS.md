# Zeus PIM migration (Dynamics → Clane PIM): progress

Last updated: 2026-11-01

## Goal
Copy Zeus's current PIM in MS Dynamics (Dataverse) into the Clane PIM (UnoPim at localhost:8000, plus the prototype in this folder): every field, list, category and product.

## Source
- Dynamics app: https://zeus.crm4.dynamics.com/main.aspx?appid=b411c065-9237-ee11-bdf4-000d3a2e4c8c
- Main table: `zp_product` (~10,810 active products). Web-shop layer: `zc_agorapim` (316 rows). Child table: `zp_zeusproductmaterialbreakdown` (1,336 rows).
- Category tree: rit_ Division → Class Group → Category → Sub-Category.
- Login: app "Dataverse-ZeusPortal" (45b16ba9-8046-4feb-ad13-eb7b1e964778), read-only, saved in `zeus.env`. **Never print it.** Rotate the secrets once the migration is done (they were pasted in chat).
- Logins that don't work: the PowerAutomate key (expired) and app 40bae28f (not a user in the zeus org).
- **Dynamics is read-only. Never write to it.**

## Scripts (this folder)
| File | What it does |
|---|---|
| `dynamics.mjs` | `node dynamics.mjs`: crawls the schema from zp_product and writes `dynamics/schema.json` and `dynamics/schema.md` (24 tables, 48 links). Also exports `connect()`. |
| `migrate.mjs` | `node migrate.mjs plan` writes `dynamics/mapping.json` and `mapping.md`. `setup` creates the fields, lists, family and categories in UnoPim. `copy [n \| SKU,SKU]` copies products. |
| `verify.mjs` | Compares copied products field by field between Dynamics and the PIM. |
| `unopim.mjs` | Shared UnoPim API client (retries on 429). |
| `check.mjs` | Self-tests. Expected output: ok / suggestions ok / dynamics ok / migrate ok / lookup options ok. |
| `server.mjs` | Prototype server. **Restart it after setup or copy** (it caches meta and products). |

Re-running `plan` is safe: `dynamics/created.json` keeps the field codes stable.

## Done
- **Mapping:** 247 fields mapped (see `dynamics/mapping.md`), 59 left out.
  - Left out: 17 "(Deprecated)" fields, 39 Dynamics system fields, 2 Agora join keys and 1 screen-layout field.
  - Standard PIM fields: zp_name→sku, stock short description→name, stock long description→short_description, product description→description, zc_slug→url_key, meta title and meta description.
  - The sell price stays its own field `sellprice` and also fills `price` in the Zeus company's currency (EUR/USD).
- **PIM setup:**
  - 236 new fields in family `zeus_product`, in 12 tabs: General, Classification, Supplier & buying, Logistics, Packaging, Compliance, Sustainability, Trade & customs, Cost & stock, Documents, Web shop (Agora), Media.
  - 23 choice lists. 14 reference lists filled from Dynamics tables; their option codes are `r` + the record id, so renames survive a sync.
  - 370 categories.
- **Test copy:** 59 real products, created disabled. Report: `dynamics/copy-report-50.json` and `copy-report.json`.
- **Checks:**
  - 554 values compared on 3 products; all match apart from `<p>` wrapping and stripped CSS classes on links.
  - Browser check passed: tabs, name and description per channel, price, Zeus company, category, no console errors.

## Problems found in the Dynamics data
- "ï¿½" instead of £/€ in 276 of the 316 Agora rows. The sign was lost in Dynamics itself; it was not guessed.
- 160 buyers are named "CODE NOT USED".
- 15 material types repeat with the same name, category and division.
- Agora-linked products have no categories.
- No images or files are in Dynamics. They live in SharePoint at `/zp_product/<sku>_<id>` (10,676 folders).

## 2026-11-02 (MVP day)
- Decisions: pricing out of scope (12 price/cost/currency fields removed: mapping now 235 fields, 71 left out; old mapping kept as dynamics/mapping-with-prices.json). One spec-sheet template, language varies. Every change waits in draft until approved + published (not built yet). API keys with access roles (not built yet). Websites pull from our API.
- Backlog reviewed: C:\tmp\03_PIM_User_Stories_Backlog_reviewed.xlsx (script scratchpad/review_backlog.py).
- Full copy: `node migrate.mjs copy all` (resumable via dynamics/copy-report-all.json; COPY_PARALLEL=4 default). Logs copy-all.log / copy-all-2.log.
- Dynamics behaviour read (read-only): behaviour.mjs → dynamics/behaviour.json + dynamics/behaviour/ (scripts, rules, flows) → dynamics/behaviour.md (32-item rebuild checklist).
- Built: web/zeus.js rules (stages Draft→Submitted→Buyer Review→QA Review→ERP Upload; required fields at Buyer Review; revision +1 and NEW justification on spec changes; productdimensions = LxWxH; long description from brand/capacity/colour/thickness/name; net/gross vs volume check; pallet fields hidden when N/A), enforced in server.mjs PATCH; stage bar on the product page; rich-text editor; slim product list with Dynamics "Active Products" columns + Draft/Submitted/Enabled/Disabled/No category views. Tests in check.mjs ("zeus rules ok").
- Demo data ALL deleted (user: "we still have fake data"): 242 products + their 4 DPP publications, 8 demo families, 44 demo attributes, 2 groups (marketing, technical), 62 demo categories. Left: families default + zeus_product, 252 attributes, 372 categories (root, zeus, 370 z*), tree check clean. Kept: 12 unused Zeus price attributes, passport templates battery/espr_general, channels. Full DB backup before delete: unopim-before-demo-delete.dump (pg_restore -Fc).
- Data facts: 9,817 of 10,822 active products have no registration status; 1,420 have a division.

- **Full copy DONE:** 10,819 of 10,823 active products in the PIM (313 with web-shop data, 21 got a url_key suffixed with the stock code because Dynamics reuses slugs). 7,937 sit in a category. The list endpoint returns all 10,823 rows (6.7 MB) in ~0.8 s.
- Not copied (Dynamics data problems): `nm,m,mn,` and `AL131/1,1` (comma in the stock code; the PIM forbids it), `108831` + ZERO-WIDTH SPACE and `108832` + ZERO-WIDTH SPACE (duplicates of 108831/108832 with an invisible character).

## To do
1. ~~Full copy~~ done (see above). Decide the 4 bad stock codes with Zeus.
2. **Images and documents:** need read access to the SharePoint site for the ZeusPortal app (Graph/SharePoint). **Waiting on the user.**
3. **Supplier stock registration stages** (Submitted, Draft, Buyer Reviewing, …): build them as the approval workflow.
4. **Rich-text editor** in the prototype (App.jsx PLAIN_HTML ~line 235 only handles simple `<p>`; Agora content still shows HTML).
5. Later: an ongoing sync (delta) from Dynamics.
6. Rotate the pasted secrets.

## 2026-11-03
- Product page redesign built (docs/ui-redesign.md by Fable): slim rail, one-row header, chevron stage bar, label-left 13px form, read-only until Edit, discard guard, 422 errors per field, Dynamics-style Lookup (web/record.jsx). Old page: web/App.before-redesign.jsx.
- Master data pages built: Master data › Lists (#/master, 41 pick lists with usage; add / rename / merge / delete-when-unused, Duplicates + Unused filters) and Category tree (#/categories; find, add, rename, move, delete-when-empty). Server: master.mjs + routes in server.mjs (backup server.before-master.mjs); merges run as a job (GET /api/jobs/:id). Tests: check.mjs "master data ok". Browser-checked, test data removed.
- Open with Zeus: drop/merge the duplicate classification fields (Category ×2, Product Category/Group/Sub Group, Application & Stock Department text+list), turn Brand/Color free text into lists.
- Vault-style redesign BUILT (docs/pim-design.md + pim-mockup.html by Fable, approved "perfect"): dark navy sidebar (saved views Drafts/Submitted/Needs attention with counts, + New product, scope card, user card + light/dark toggle), search bar top, grouped Division › Class group product folders + flat table, record = PageHeader + StageBar + SectionIndex/Sheet + overlay Checks drawer, master data + category tree as folders. PIM root = `cl-ds cl-ds--compact`; style gate (docs/pim-design.md §6) prints nothing.
- DS changes (UNCOMMITTED, clane-client/src/ds): size tokens + compact scope + dark sidebar scope in tokens.css; Sidebar tone="dark"/header/cta; Input/Button/Textarea/Menu/tables/StatusChip(plain)/Drawer(overlay) on tokens; new PageHeader, SearchBar, PageHead, FilterSelect, ViewToggle, ListPanel, GroupRow, RecordRow, StatusLine, FieldRow/ReadValue, Lookup, StageBar, SectionIndex, Sheet. DS tests 146/146; other builds unchanged (light Sidebar byte-identical). Report: docs/ds-build-report.md.

## 2026-11-04 — moved + Dynamics-style grid
- Project moved from the session scratchpad to C:\git\clane-pim (own git repo, no commits yet). Backups: C:\git\clane-backups\pim-proto-2026-11-04.
- Product list = one Dynamics-power grid (spec docs/grid-design.md, mockup docs/grid-mockup.html), all 4 slices built:
  views (system + personal/shared, save/save as/rename/delete/default/reset, Modified draft, 409 on stale version), Columns panel (230 fields),
  resize/reorder/freeze/fit, 2-level sort, per-column filters by type + chips, AND/OR FilterBuilder, paging 50/100/250, density, grouping bands,
  selection + BulkBar (bulk edit, move stage with dry run, export xlsx/csv, copy codes), keyboard grid, restore position on Back.
- New DS primitives in clane-client/src/ds (uncommitted): Checkbox, Grid, ColumnMenu, FilterControl, FilterChips, FilterBuilder, ColumnsPanel, ViewSwitcher, BulkBar; Pagination now buttons. 175 jest tests pass.
- Server: /api/fields, /api/cells, /api/views (+ /api/me/default-view), /api/products/bulk, /api/products/stage (dryRun), /api/export. Checks: views.check.mjs, bulk.check.mjs, web/grid/filter.check.mjs.
- Open: real stage move untested on live products; nested group with one condition still shows its AND/OR header; bands order alphabetically not by option order.
