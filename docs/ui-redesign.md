# Clane PIM — product screens redesign (build today)

Target: a dense, calm, Dynamics-style record form in the Clane DS. Every call below is **mine** unless marked *ruled* (already decided by the user). Scope: `web/App.jsx` only, plus one new DS primitive.

One finding first: the `shots/z5-*.png` were taken at ~150% browser zoom (DS `Sidebar` is 240px, the shot shows 360px; the 24px title shows at 36px). So "everything is 1.5x too big" is partly the viewer. The design below is sized for 100% and is denser than the DS defaults regardless, because a 235-field form needs it.

## 1. Layout

**Nav rail.** Mount the DS `Sidebar` with `collapsed` true by default on the product page and remembered in `localStorage` elsewhere. Widths are the DS's: 66px rail, 240px expanded. Rail shows icon tiles with hover labels (already built in `Sidebar`). Drop the "Coming next" section and the footer text from the nav; the prototype line goes into the Products page description. The `main` padding goes from `26px 32px` to `16px 24px`.

**Product header: one row, 44px.** Left to right:

| Slot | Content |
|---|---|
| Back | `Button variant="ghost" size="sm"` with only the `ArrowLeft` icon, `aria-label="Back to products"`. Breadcrumbs removed (Back + the list link in the rail cover it). |
| Identity | 28px thumb · `h1` 17px/600 name, one line, ellipsis, `title` attr for the full text · beneath nothing. SKU, family and variant count move into a 12px mono/secondary line **inside the same slot, after the name**, separated by ` · ` (`35STD50 · Zeus product`). One row, not two. |
| Status | `StatusChip` Enabled/Disabled (read mode) — the `Switch` only appears in edit mode, in the same spot. |
| Scope | Channel + locale `Select size="sm"` as today, pushed right. |
| Commands | `Toolbar` (DS) with two groups: `[Suggest with AI]` and `[Edit]` in read mode; `[Suggest with AI]` and `[Cancel] [Save]` in edit mode. Save is the only primary button. |

Checks and Suggestions no longer sit in the header row; see §2.

**Stage bar (Dynamics BPF chevrons), 32px, directly under the header.** Five chevron segments (Draft › Submitted › Buyer Review › QA Review › ERP Upload) that fill the width, done = green tint, current = blue tint with 500 weight, upcoming = well. Right-aligned in the same bar: `Revision 3` (12px mono) and one `Button size="sm" variant="secondary"` for the move (`Move to Buyer Review` / `Back a stage` in a `Dropdown`, caret). Moving a stage is an edit, so in read mode the move button **enters edit mode** with the stage change staged, and Save commits it with the product (that is how the server already validates Buyer-Review required fields). The DS `Stepper` is replaced here: it is the wizard stepper (circles + labels on two lines, 60px tall); the chevron bar is a new DS primitive (§6).

**Body.** `Tabs` (DS) under the stage bar, then the form card, full width. No right column. The tab strip gets a count badge on a tab that has a blocking issue (`badge` on the DS tab item, red dot).

## 2. Type scale and density

All sizes are DS tokens or the DS `sm` size; nothing invented.

| Element | Now | New |
|---|---|---|
| Page title | 24px display | 17px body/600 (`--text-h3` minus one step; display font dropped on record pages — Dynamics people read a form, not a poster) |
| Body / values | 14.5 (`--text-body`) | 13 (`--text-small`) |
| Labels | 10.5 mono uppercase, stacked | 12 body/400 `--text-secondary`, **label-left**, sentence case |
| Field row height | ~40px input + 20px label + 18px gap ≈ 78px | **28px** row, 4px gap ⇒ 32px per field (Dynamics is 30) |
| Section header | — | 11px eyebrow (`Eyebrow` DS) with a hairline, 24px tall |
| Buttons | md 32px | sm 28px everywhere on the record |
| Tabs | 14px, 9/10 padding | 13px (DS prop? no — see gap list) |

**Label-left, two columns.** Each field is a `grid-template-columns: 160px minmax(0,1fr)` row; the tab body is a 2-column grid of those rows (`repeat(auto-fit, minmax(420px, 1fr))`, 0 row gap, 32px column gap), so a 1440px screen shows ~40 fields without scrolling. Textarea, rich text, multiselect and gallery span both columns. Labels right-aligned? **No** — left-aligned, like Dynamics, with the required `*` after the label in `--red-500`.

**Sections inside a tab.** The family's attribute groups are the 12 tabs; there are no sub-sections in the UnoPim data, so no section headers today. If a group has more than 24 fields, split visually every 12 with a hairline only. (Dynamics' section names are in `behaviour.md §8` and can come later.)

**Checks and completeness → a header badge + side panel.** The two side cards go. In the header, after the status chip, one `StatusChip`: `Ready` / `2 to fix` / `3 tips`, clickable. Clicking opens the DS `Drawer` (width 360, `inline`) titled "Checks" with the existing issue list (click → goes to the field, same `goTo`) and the "Complete per channel" bars below it. Variants, Categories and Created/Updated also move into that drawer, in that order. The drawer is closed by default.

**Suggestions.** `Suggest with AI` keeps writing into the same `Suggestions` card, but the card is rendered **inside the Drawer** (title switches to "Suggestions"), and accepting a suggestion enters edit mode. Nothing else changes in that component.

## 3. Read mode vs edit mode

*Ruled:* a page-level **Edit** switches the whole form; **Save** / **Cancel**; no inline click-to-edit. Every change stays in draft until approved and published (publishing is not in today's scope; Save = save the draft revision, as now).

**Read mode, by field type** (all 13px, 28px rows, no border, no background; the value sits exactly where the input will be so nothing jumps):

| Type | Read rendering |
|---|---|
| text, number, date | plain text; empty = `—` in `--text-faint`; date in the user's locale |
| textarea | plain text, max 4 lines then "Show more" link |
| rich text | sanitised HTML via the existing `clean()`, `pim-rich` class, max 8 lines then "Show more" |
| boolean | `Yes` / `No` (not a disabled Switch — Dynamics shows text) |
| select (choice list) | option label |
| select (reference list, the 14 Dynamics tables) | **lookup link**: option label as `--link`, click opens the referenced record if it has a page (none today: it `toast`s "Not in the prototype") |
| multiselect | labels joined with `, ` |
| category | `Division › Class Group › Category › Sub-category` as one line |
| image/gallery/file | as now (already read-only) |

**Edit mode.** Same grid, inputs appear in place (`Input size="sm"`, `Select size="sm"`, `Textarea`, `RichText`, `Switch`, `Lookup`). SKU stays read-only. The page title stays; the header shows `Cancel` and `Save` (Save disabled until dirty). The stage bar's move button is replaced by a `Select size="sm"` of the stage in edit mode.

**Entering edit:** `Edit` button, or `E` key with focus in the page (not in an input). **Dirty state:** `edits` non-empty or `status`/stage changed — exactly the current `dirty`. Dirty fields get a 2px `--blue-500` left bar on the row (Dynamics marks unsaved fields the same way). The header shows `Unsaved changes` in 12px secondary next to Cancel.

**Cancel:** if dirty, `Modal` (DS) "Discard changes?" with `Keep editing` / `Discard`. **Leaving** (Back, rail click, tab close, hash change) while dirty: the same modal via a `hashchange` guard that re-sets the hash, plus `beforeunload`. Changing channel/locale scope while dirty also asks, since per-channel values would be lost.

**Save:** `PATCH` as now. On **422**, the server returns `{ error, detail: { errors: [{ code, text }] } }`. Stay in edit mode; for each `code` that maps to a field, show `text` under that field in 12px `--red-500` and a red border on the input; switch to the first erroring field's tab and focus it; errors without a field (`code: null`) go to a `Banner tone="danger"` above the tabs. Clear a field's error when it changes. Other errors (5xx, network): the existing toast. On success: exit edit mode, toast as now.

**ERP Upload stage:** read-only, Edit disabled with `title="Locked at ERP Upload"` (behaviour.md item 25 — Dynamics had this handler disabled; I turn it on in the prototype because it is cheaper to remove than to add).

## 4. Lookup component spec (new DS primitive: `Lookup`)

Covers the 14 Dynamics reference lists (`r<recordid>` option codes, up to hundreds of options) and any select with more than 12 options; small choice lists keep the native `Select`.

**Props:** `value: string|null`, `onChange(code|null)`, `options: [{ code, label, secondary? }]`, `recent: string[]` (codes), `placeholder`, `id`, `disabled`, `readOnly` (renders the link form), `onOpenRecord?(code)`.

**Read mode:** value label as a link; empty = `—`.

**Edit mode, closed:** an `Input size="sm"` showing the selected label, a search icon at the left, and when a value is set an `x` button at the right (`aria-label="Clear"`), 20px hit area. The field is a `combobox` (`role="combobox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`).

**Open:** typing or ArrowDown or clicking opens a `Menu` (DS, width = field width, min 280) under the field:
- With an empty query: a `Recent` eyebrow and the last 5 picked codes for that list (stored in `localStorage` keyed by list code), then an `All` eyebrow and the first 50 options.
- With a query: options whose label or secondary contains the query (case- and accent-insensitive), capped at 50, `MenuItem dense` with the label and `secondary` (the code or Dynamics-side number, e.g. account number) as `description`; matched substring in 600 weight.
- `No match for "xyz"` row (not selectable) when nothing matches; `Nothing in this list yet` when options are empty.
- Options load lazily on first open (`useOptions` already caches per list) with a `Spinner` row while loading.

**Keyboard:** ArrowDown/Up moves the active row (wraps), Enter picks, Escape closes without change (second Escape clears the query), Tab closes and keeps the typed value **only if it exactly matches one option** (Dynamics behaviour), Backspace on an empty query with a value set clears the value, Home/End jump. Mouse hover sets the active row; click picks.

**Clearing:** `x` sets `null`, keeps focus in the input, does not open the menu.

**Cascading lists** (Division › Class Group › Category › Sub-category; Buyer and Supplier filtered by Zeus entity; Material Type and Application by Class Group): the caller passes a filtered `options` array; the component does nothing special. When a parent changes, the caller clears the children (App.jsx, in `edit`).

**Category** uses four stacked `Lookup`s, one per level, in Classification. Not a tree picker today.

## 5. Products list (density and type only)

- `SortableTable` rows: 13px body (already), but the `product` cell loses the 36px thumb and the second line; it becomes two columns: `Stock code` (mono 12.5) and `Description` (one line, ellipsis, `title` attr). Row height falls from ~140px (wrapped descriptions) to 36px.
- Long text columns get `maxWidth: 360` + ellipsis via a cell wrapper in App.jsx.
- KPI tiles: keep, but `KpiTile` in a 4-up row under the header at 96px height (it is ~160px now because of the 40px stat); pass a smaller value via style if the prop exists, otherwise leave and move on — not worth a DS change today.
- `AppHeader` title stays (list pages may keep the display font); description 13px.
- Page size 50.

## 6. DS gap list (to add in `clane-client/src/ds`)

1. **`Lookup`** — §4. New file `Lookup.jsx` + `.d.ts`, built on `Input`, `Menu`, `MenuItem dense`, `Eyebrow`, `Spinner`. The one real piece of work.
2. **`StageBar`** — the chevron BPF strip from §1 (`steps`, `current`, `right` slot). ~60 lines; chevrons via `clip-path: polygon(...)`.
3. **`Field`** — a label-left row primitive: `label`, `required`, `error`, `dirty`, `hint`, `children`; 160px label column. Used by every read and edit field. Also exports `ReadValue` for the `—` and link forms. Without this each field re-rolls the grid.
4. **`Tabs` `size="sm"`** — 13px, `7px 2px 8px` padding. Small additive prop.
5. **`Input`/`Select` `size="sm"` already exist**; `Textarea` has no `size` — add `sm` (7/10 padding, 13px).
6. **`Button` icon-only**: already works by omitting children; needs an `aria-label` — no change.
7. Not a gap: `Drawer`, `Modal`, `Toolbar`, `Dropdown`, `Menu`, `StatusChip`, `Eyebrow`, `Sidebar` rail all exist and are used as-is.

## 7. Build order (most visible first)

1. **Density pass** (1 h): `Sidebar collapsed` default, header to one row with the `Toolbar`, `Field` label-left rows + 2-column grid, `sm` sizes everywhere, remove the right column (move its cards into a `Drawer` behind the header badge). Product page looks right at this point.
2. **Read/edit mode** (1 h): `mode` state, read renderers per type, Edit/Save/Cancel, dirty bar, discard modal + hash/beforeunload guard, 422 → per-field errors.
3. **`StageBar`** (30 min): replace `Stepper` on the record, move button enters edit mode.
4. **`Lookup`** (1.5 h): DS primitive, wire it for the 14 reference lists and any select with >12 options, recents in `localStorage`, cascade clearing for the category levels.
5. **Products list** (20 min): column split, ellipsis, page size.
6. **`Tabs`/`Textarea` `sm`** (15 min) and a lint pass.

Out of scope today: approval/publish flow, section headers from the Dynamics forms, a tree picker for categories, per-channel value diff view, mobile layout for the record page (the rail drawer already handles the nav).
