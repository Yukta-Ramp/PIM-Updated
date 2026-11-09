# Clane PIM — the product list (grid)

Every Dynamics 365 model-driven grid power, inside the approved shell (`pim-design.md`: navy sidebar, no top menu, compact scope). Judge the look in `docs/grid-mockup.html`; build from this document. Every call here is made; where a call reverses `pim-design.md` §5 it says so.

## 1. Direction

**One calm grid, power behind the header.** Linear's list and Airtable's grid are powerful because the chrome is almost absent: the table *is* the screen, and every command lives in the place you'd look for it — the column header, a chip, the selection. The PIM list follows that. Nothing new across the top; the view's name *is* the page title and opens the view switcher; filters are chips that only exist when there are filters; selection makes a bar appear and takes it away again; the 252 fields are a side panel, not a dialog.

Reverses `pim-design.md` §5: the **flat grid is the default and only list** (the user ruled against the folder hierarchy as the default); grouping is a column setting, off by default, and the grouped/flat `ViewToggle` is gone. The `GroupRow` / `RecordRow` primitives stay for Master data and the Category tree.

## 2. Layout (top to bottom, inside `.cl-ds.cl-ds--compact`)

| Band | Height | Content |
|---|---|---|
| `SearchBar` | `--topbar-h` | Quick find across the view (`/` focuses). Scope: stock code, description, unique stock code, supplier stock code, supplier, barcode — the indexed text fields, not the shown columns. Caption on the right while typing: "212 of 10,819". |
| `PageHead` | auto | **Left:** `ViewSwitcher` trigger as the h1 ("All products ▾", display face) + the modified state next to it; subtitle "10,819 products · Zeus Packaging (UK) · sorted by Updated, Stock code". **Right:** `FilterSelect` Filter (count when active) · `FilterSelect` Group (value "None") · `Button` secondary Columns (count) · `ViewToggle` density · `Dropdown` ⋯ (Export view…, Import…, Set as default view, Manage views…). |
| `FilterChips` | `--control-h-lg` | Only rendered when the view has filters or quick find is set. Chips "Stage · Submitted ×", "Supplier · Huhtamaki +1 ×", "Updated · last 30 days ×", a ghost "+ Filter", then "Clear all"; right-aligned ghost "Edit filters" opens the `FilterBuilder`. Clicking a chip reopens that field's `ColumnMenu` filter section anchored to the chip. |
| `ListPanel` → `Grid` | fills | Sticky header; selection column + the first data column frozen; rows at `--grid-row-h`; a resize handle per header; row hover `--surface-hover`; selected `--blue-tint`; the current (keyboard) row carries the 3px blue left bar. The `BulkBar` floats over the bottom of the panel while rows are selected. |
| `StatusLine` | `--status-h` | "Synced with Dynamics 09:41" dot · `Pagination` ("1–100 of 10,819", ‹ ›, page size 50/100/250) · "3 selected" when selecting · key hints. |

Width: the panel is full width minus `--gutter`; the grid scrolls horizontally inside the panel when the columns exceed it. The sidebar's Drafts / Submitted / Needs attention rows pick those system views (same screen).

## 3. Interactions

### 3.1 Views
- **System views** (code, not DB): `sys:all` All products, `sys:drafts`, `sys:submitted`, `sys:attention`. Not renameable or deletable; editing one and saving offers *Save as new* only.
- **Personal** views belong to the user; **shared** views belong to the org, editable by the creator and product admins, visible to everyone. Scope is chosen at *Save as new* (`Select` Personal / Shared) and changeable in Rename.
- **`ViewSwitcher`** (title trigger, `Menu` 320 wide): search box; sections SYSTEM / SHARED / MINE as `Eyebrow`s; each row = name, mono count (counts cached from the last load, faint when unknown), ✓ on the current, ★ on the default; ⋯ on hover → Rename, Set as default, Duplicate, Share / Make personal, Delete. Footer: "+ Save as new view" (when modified) and "Manage views…". Keyboard: ↑↓ Enter, type to filter.
- **Modified state.** Any change to columns, widths, order, sort, filter, group or density marks the view *modified*: an amber `StatusChip plain` "Modified" after the title, and three ghost buttons appear in the head: **Save** (hidden on system views and on shared views the user can't edit), **Save as new**, **Reset**. The modified spec is held in `sessionStorage` under `pim.view.<id>.draft` so a reload keeps it. Switching views while modified asks nothing — the draft stays attached to that view id; the switcher marks it with the amber dot.
- **Save** = PUT the spec; **Save as new** = `Modal` (Name, Scope, "Set as my default" `Switch`); **Rename** = the same modal without the default switch; **Delete** = confirm `Modal`; **Set as default** stores the user's default view id (the sidebar's Products row opens it). The page remembers the last opened view per user (`localStorage pim.view.last`).

### 3.2 Columns
- **Edit columns** (`ColumnsPanel`, `Drawer overlay` 360 on the right, live-applied, no OK): **SHOWN** list — drag handle, checkbox, label, mono width, group eyebrow in `--text-faint`; drag reorders; unchecking removes; "Reset to saved" link. **ADD** — search over 252 fields (label and code), results grouped by attribute group as collapsed `GroupRow`s with counts; a field row shows label, mono code, type glyph; clicking adds it at the end and scrolls the grid to it. The first column is locked (shown with a lock, not draggable, not removable): it is the frozen key column.
- **Resize:** a 6px handle at the header's right edge, cursor `col-resize`, blue 2px line while dragging, double-click = fit to content on the current page. Min `--grid-col-min`. Widths save with the view.
- **Reorder** by dragging a header (the whole column lifts at 85% opacity, a 2px blue insertion line shows the drop). Also from the `ColumnsPanel`.
- **Freeze:** the selection column and the first column are frozen (`--grid-frozen-shadow` on the right edge once scrolled). `ColumnMenu` → "Freeze up to here" moves the frozen edge to that column (`frozen` in the view); "Unfreeze" resets to 1.
- **Hide** from `ColumnMenu`. **Column values** for codes that aren't in the client-side product row (anything beyond the 12 core fields) are fetched by code from the server once per code and cached for the session; the cells shimmer (`Skeleton`) until they land.

### 3.3 Sort
- Click a header label: none → asc → desc → none. Shift+click adds or cycles a **secondary** sort; the header shows ↑/↓ and a small mono "2" on the secondary. Max two levels; a third click on a new column replaces the secondary. `ColumnMenu` has Sort A→Z / Z→A / Add as secondary sort / Remove sort. The subtitle names the sort. Sort is client-side (all rows are loaded); comparators per type: text locale-aware, number/price numeric, date by instant, boolean false<true, select by option order, empties last.

### 3.4 Per-column filters (`ColumnMenu`)
Opened by the ▾ button that appears on header hover, by Alt+↓ on a focused header, or from a chip. Sections: Sort · Filter · Column. The **Filter** section depends on the field type:

| Type | Control | Operators |
|---|---|---|
| text, textarea | `Input sm` + operator `Select` | contains, does not contain, equals, starts with, is empty, is not empty |
| select, multiselect | searchable checklist with counts, "Select all · Clear" | is any of, is none of, is empty, is not empty |
| boolean | three radios | Yes, No, not set |
| number, price | operator `Select` + one or two `Input sm` | =, ≠, >, ≥, <, ≤, between, is empty, is not empty |
| date | presets (Today, Last 7 days, Last 30 days, This month) + operator `Select` + date inputs | on, before, after, between, last N days, is empty, is not empty |

Apply is a primary `Button sm` at the bottom of the section ("Apply" / "Clear"); Enter applies. A filtered column shows a blue dot after its label. Each applied column filter is one condition in the view's filter tree (top-level AND); the chips are that tree rendered. **Clear all** empties the tree.

### 3.5 Edit filters (`FilterBuilder`)
`Drawer overlay` 440. The tree is rows: `[field Lookup] [operator Select] [value by type]  ×`, grouped under AND/OR group headers with a segmented AND|OR toggle, "+ Condition" and "+ Group" per group, nesting to two levels (the Dynamics limit people actually use). A group with one child renders without the header. Footer: "Apply" primary, "Clear", mono count "212 match" that updates live (client-side evaluation). Chips can't express nested OR, so a nested group renders as one chip "Supplier is any of 2 OR Division is Agri ×" and clicking it opens the builder.

### 3.6 Selection and bulk actions
- Header checkbox: none → all on page → clear; indeterminate when some. Row checkbox toggles; **Shift+click** selects the range from the last toggled row; Space toggles the current row; Ctrl/⌘+A selects the page; Esc clears.
- Selection is a `Set` of stock codes, kept across pages and sorts, cleared when the filter or view changes.
- **`BulkBar`** floats over the panel's bottom edge (`--shadow-pop`, `--radius-card`): "3 selected" · "Select all 212 matching" link (becomes "All 212 selected · Clear") · `Button` Bulk edit · `Dropdown` Move stage (next stages allowed for *all* selected; disabled with a title otherwise) · `Dropdown` Export (Excel, CSV) · ⋯ (Copy stock codes) · ×.
- **Bulk edit** `Modal` 520: `Lookup` Field (searchable, grouped by attribute group, read-only fields excluded) → the field's editor by type (same editors as the sheet) → "Set on 212 products" primary. Runs as a job; a `Toast` with progress, then "212 updated · 3 failed — view" which applies a filter on the failed codes.
- **Move stage** asks "Move 212 products to Buyer review?" with the count that *can't* move listed, then runs as a job.

### 3.7 Export / Import
- Export menu in the ⋯ and the `BulkBar`: Excel (.xlsx) / CSV; scope = current view (all matching rows, shown columns, current sort) or selected rows. Server-rendered; a `Toast` with "Preparing…" then the download. File name `products-<view>-<date>.xlsx`.
- Import: ⋯ → Import… and the sidebar row open the existing Import screen; the grid only links to it.

### 3.8 Paging, density, keyboard, row open
- **Paging**, not virtual scroll: `Pagination` in the `StatusLine`, page size 50 / 100 / 250 saved with the view (default 100). Page resets to 1 on sort/filter change. Named skip: virtual scroll — paging already exists in the DS, 10,819 rows page fine, and paging keeps `Pagination`, selection and keyboard simple.
- **Density** `ViewToggle` (two glyphs): Default = `--grid-row-h` (36 in compact), Dense = `--grid-row-h-dense` (30). Saved with the view.
- **Keyboard:** the grid is one `role="grid"` with a roving tabindex on the current row. ↑↓ move, PgUp/PgDn page within the page, Home/End first/last row, ←→ scroll columns, Enter opens the product, Space selects, Shift+↑↓ extends selection, Ctrl/⌘+A selects the page, Esc clears, `/` search, Alt+↓ on a header opens its menu, Tab leaves the grid.
- **Row open:** click anywhere on the row except the checkbox / an action; the row's first column is also a real link (middle-click opens a tab). Returning from the record restores page, scroll and current row.

### 3.9 Grouping
`FilterSelect` Group (None + the select/boolean/text columns of the view). When set, the grid inserts **band rows** (`--bg-well`, group value in 500 weight, mono count, chevron) and **collapses every band by default**; the Group menu has Expand all / Collapse all; a band's rows page normally inside the band. Sort still applies within bands; bands order by the group value. Off by default on every view; never a folder tree.

### 3.10 Empty, loading, error
- **First load:** header renders from the view; 12 `Skeleton` rows at `--grid-row-h`; status "Loading 10,819 products…".
- **Extra column values loading:** cells shimmer per column; the row count and paging don't wait.
- **Empty, filtered:** `EmptyState` "No products match" + "Clear filters" action (and "Clear search" when quick find is set).
- **Empty, unfiltered:** `EmptyState` "No products yet" + "Import" secondary, "New product" primary.
- **Load error:** `Banner danger` above the grid "Couldn't load products. Retry" with the previous rows kept if any.
- **Column value error:** cells show "—" faint with a title; one `Banner attention` "Couldn't load 2 columns (Pack size, Barcode). Retry".
- **View save error:** `Toast` danger; the modified draft stays.

## 4. Components

### Existing DS (reused as is)
`SearchBar`, `PageHead`, `FilterSelect`, `ViewToggle` (density), `ListPanel`, `StatusLine`, `Pagination`, `Menu` / `MenuItem` / `MenuDivider`, `Dropdown`, `Button` (`variant="cta"` stays in the sidebar), `Input` (`size="sm"`, `kbd`), `Select`, `Switch`, `Chip` (with `onRemove`), `Eyebrow`, `StatusChip plain`, `Avatar`, `Modal`, `Drawer overlay`, `Toast`, `Banner`, `EmptyState`, `Skeleton`, `Lookup`, `GroupRow` (inside the `ColumnsPanel` ADD list).

### New DS primitives (`src/ds`, tokens only, exported from the barrel)

| Primitive | Props | Notes |
|---|---|---|
| **`Checkbox`** | `{ checked, indeterminate, onChange, label, hideLabel, disabled, size }` | 16px box, `--radius-chip` 4px → uses `--radius-chip` scaled; checked = `--blue-500` fill. The DS has no checkbox today. |
| **`Grid`** | `{ columns: GridColumn[], rows, rowKey, sort: SortSpec[], onSort, selected: Set, onSelect, frozen, density, groupBy, groups: { open: Set }, onToggleGroup, onResize(code,w), onReorder(codes), onOpenColumnMenu(code, anchor), onRowOpen, currentKey, onCurrent, page, pageSize, loading, cellLoading: Set<code>, emptyState, banner }` | `GridColumn = { code, label, type, width, align, mono, render?, sortable?, filtered?, locked? }`. Owns the sticky header, frozen columns, resize and reorder, selection column, keyboard model, band rows. Renders cells by `type` unless `render` is given. `SortableTable` stays for the other builds. |
| **`ColumnMenu`** | `{ column, sort, filter, onSort, onSecondarySort, onFilter, onGroup, onFreeze, onHide, onEditColumns, anchor, onClose }` | The §3.4 menu; the Filter section is `FilterControl` by type. |
| **`FilterControl`** | `{ type, options?, value: Condition, onChange, onApply }` | The per-type control shared by `ColumnMenu` and `FilterBuilder`. |
| **`FilterChips`** | `{ tree, fields, onEditCondition, onRemove, onAdd, onClear, onEditAll }` | Renders a flat AND tree as `Chip`s; nested groups as one chip. |
| **`FilterBuilder`** | `{ tree, fields, matchCount, onChange, onApply, onClear, onClose }` | §3.5, inside `Drawer overlay` 440. |
| **`ColumnsPanel`** | `{ shown: {code,width}[], fields, groups, onChange, onReset, onClose }` | §3.2, inside `Drawer overlay` 360. |
| **`ViewSwitcher`** | `{ views, current, modified, defaultId, onPick, onSave, onSaveAs, onRename, onDelete, onSetDefault, onDuplicate, onShare, onReset, canSave }` | Title trigger + `Menu` + the modified controls. |
| **`BulkBar`** | `{ count, total, allMatching, onSelectAll, onClear, children }` | Floating bar; `children` are the action buttons. |

PIM-level (not DS): `BulkEditModal`, `MoveStageModal`, `SaveViewModal`, `useView` (spec state, draft, save), `useColumnValues` (per-code fetch + cache), `evaluateFilter(tree, row)`, `sortRows`, `exportView`.

## 5. New tokens (`tokens.css`, on `.cl-ds`; compact overrides where given)

| Token | Default | Compact | Use |
|---|---|---|---|
| `--grid-row-h` | `var(--list-row-h)` | (inherits 36px) | body row |
| `--grid-row-h-dense` | `34px` | `30px` | Dense density |
| `--grid-head-h` | `var(--control-h)` | (28px) | sticky header row |
| `--grid-col-min` | `72px` | — | resize floor |
| `--grid-col-w` | `160px` | — | width when a column is added |
| `--grid-check-w` | `36px` | `32px` | selection column |
| `--grid-frozen-shadow` | `8px 0 12px -10px rgba(10,18,36,.18)` | — | frozen edge once scrolled; dark: `8px 0 12px -10px rgba(0,0,0,.6)` |
| `--grid-band` | `var(--bg-well)` | — | group band row |

Everything else is existing: `--blue-tint` selected row, `--surface-hover`, `--blue-500` current bar / resize line / insertion line, `--amber-ink` + `--amber-tint` Modified, `--shadow-pop` BulkBar, `--status-*` dots.

## 6. Saved view — data model

```json
{
  "id": "vw_8c1d2e",
  "entity": "product",
  "name": "Submitted · Huhtamaki",
  "scope": "personal",
  "ownerId": "usr_…",
  "isDefault": false,
  "columns": [
    { "code": "stockcode", "width": 140 },
    { "code": "description", "width": 320 },
    { "code": "supplieraccount", "width": 160 },
    { "code": "zeus_status", "width": 150 },
    { "code": "packsize", "width": 110 },
    { "code": "updated_at", "width": 100 }
  ],
  "frozen": 1,
  "sort": [
    { "code": "updated_at", "dir": "desc" },
    { "code": "stockcode", "dir": "asc" }
  ],
  "filter": {
    "op": "and",
    "items": [
      { "code": "zeus_status", "cmp": "in", "value": ["submitted"] },
      { "code": "updated_at", "cmp": "last_days", "value": 30 },
      { "op": "or", "items": [
        { "code": "supplieraccount", "cmp": "in", "value": ["Huhtamaki", "Vegware"] },
        { "code": "division", "cmp": "eq", "value": "Agri" }
      ] }
    ]
  },
  "groupBy": null,
  "density": "default",
  "pageSize": 100,
  "version": 4,
  "createdAt": "2026-11-04T09:12:00Z",
  "updatedAt": "2026-11-04T10:41:00Z"
}
```

- `scope`: `system` | `personal` | `shared`. System views are code constants with the same shape and ids `sys:*`; `isDefault` on a system view is never stored — the user's default is a separate per-user value.
- `cmp` by type: text `contains | not_contains | eq | neq | starts | empty | not_empty`; select/multiselect `in | not_in | empty | not_empty`; boolean `is` (value true/false/null); number/price `eq | neq | gt | gte | lt | lte | between | empty | not_empty` (between = `[lo, hi]`); date `on | before | after | between | last_days | empty | not_empty`.
- `version` is optimistic concurrency on shared views: PUT with a stale version → 409, the UI offers Reload / Save as new.
- The sidebar count rows read the system views' filters, so one evaluator serves both.

## 7. Server endpoints

| Method / path | Purpose |
|---|---|
| `GET /api/pim/fields` | The 252 field definitions: `{ code, label, type, group, options?: [{value,label}], readOnly, searchable }`. Cached per session. |
| `GET /api/pim/views?entity=product` | System (served from code), shared, and the caller's personal views, plus `defaultViewId`. |
| `POST /api/pim/views` | Create (`scope` personal/shared; shared needs `pim.views.share`). Returns the view. |
| `PUT /api/pim/views/:id` | Full spec replace with `version`; 409 on a stale version; 403 on someone else's view unless admin. |
| `DELETE /api/pim/views/:id` | Owner or admin. Users whose default was this view fall back to `sys:all`. |
| `PUT /api/pim/me/default-view` | `{ viewId }` per user. |
| `GET /api/pim/products/values?codes=packsize,barcode` | `{ [stockcode]: { [code]: value } }` for all products, one call per batch of codes (≤ 20). Gzip; ~10k × n cells. |
| `POST /api/pim/products/bulk` | `{ stockcodes: [...] \| filter: tree, set: { code, value } }` → `{ jobId }`; `GET /api/pim/jobs/:id` for progress and the failed list. |
| `POST /api/pim/products/stage` | `{ stockcodes \| filter, stage }` → `{ jobId }`. Validates each product's allowed transitions. |
| `POST /api/pim/export` | `{ columns, sort, filter, stockcodes?, format: "xlsx" \| "csv" }` → file stream (`Content-Disposition`). |

Quick find, sorting, column filters and counts are client-side (all rows loaded once, as today); the server only supplies fields, views, extra column values, bulk jobs and files. Named skip: server-side query for the grid — not needed at 10,819 rows.

## 8. Build order

1. **Slice 1 — views, columns, sort, per-column filters, paging** (the usable grid): tokens §5; `Checkbox`; `Grid` (sticky header, frozen first column, resize, header-drag reorder, two-level sort, selection column rendering only, paging through `Pagination`, skeleton/empty/banner states); `ColumnMenu` + `FilterControl` (all six types); `FilterChips` (flat AND); `ColumnsPanel`; `ViewSwitcher` with system + personal views, Save / Save as / Rename / Delete / Set as default / Reset, the modified draft; `useColumnValues`; endpoints `fields`, `views` CRUD, `me/default-view`, `products/values`. Products screen rewired onto `Grid` and `useView`; `FLAT_COLUMNS` becomes the `sys:all` view's column list.
2. **Slice 2 — selection and bulk**: row/header checkboxes, Shift range, select-all-matching, keyboard selection; `BulkBar`; `BulkEditModal`, `MoveStageModal`; `bulk`, `stage`, `jobs` endpoints with the progress `Toast`; Export (view / selected, xlsx / csv) and the Import link; Copy stock codes.
3. **Slice 3 — filters and sharing**: `FilterBuilder` with AND/OR groups and the live match count; nested chips; shared views (scope, share/make personal, `version` conflicts, admin override); density toggle; grouping bands with collapse-by-default.
4. **Slice 4 — polish**: full keyboard model audit (`role="grid"` semantics, Alt+↓, Home/End, ←→), fit-to-content on double-click, restore scroll/current row on back, column value error banner, counts in the switcher, the §6 gate grep over `web/` for literals.
