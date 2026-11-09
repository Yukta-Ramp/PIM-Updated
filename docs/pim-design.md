# Clane PIM — the Vault look, one quiet sheet

Every call here is **mine** unless marked *ruled* (the user already decided it). Revision 2: the direction of revision 1 ("one quiet sheet", density, read/edit, lookups, global tokens, compact scope) stays; the 48px command bar across the top is gone and the shell is Clane Vault's (`C:\git\clane-vault`, `docs/images/vault.webp`). Judge the look in `docs/pim-mockup.html` first; this document is what to build from.

## 1. Design direction

**Vault's shell, a ledger inside it.** The PIM is a product sheet a buyer reads in seconds and edits deliberately, so the content stays one surface with hairlines for structure, no cards inside cards, no tinted chips, no stat tiles. What changes is the frame around it. Vault puts navigation and the one primary action in a dark navy sidebar and leaves the content area to the content: a light canvas, a search field as the only thing across the top, a title with a one-line subtitle, filters right-aligned, one white rounded panel of grouped rows, a thin mono status line at the bottom. The PIM maps straight onto that: Products / saved views / Import / Master data in the sidebar, "+ New product" as the orange CTA, the product list as Vault's folders (Division › Class group › product), the product sheet as the one white panel, the Checks drawer as Vault's record panel sliding in from the right.

Type and colour follow Vault exactly, because Vault already *is* the Clane design system on an app: IBM Plex Sans for UI, IBM Plex Mono for codes and meta, Space Grotesk 600 for the wordmark and page titles (the one display face the PIM uses; the previous "no display font" call is reversed to match Vault). Navy ink; blue for selection, links and the current stage; orange scarce — the CTA only; green / amber / red as dots next to words. Borders over shadows: `--shadow-card` is a 1px whisper, `--shadow-pop` is for things that float. Vault is generous (44px rows, 60px bars); the PIM keeps Vault's proportions but takes them down one notch through the compact scope (36px rows, 48px bars, 28px fields) because 235 fields and 10,819 products need the room.

What makes it modern for dense data entry is unchanged: nothing competes with the values. The 12 tabs are a **section index** on the left of the sheet with a scroll-spy (kept — the user hasn't ruled; tabs would clip again at "Web shop (Agor…"). The Checks drawer overlays, it never reflows the sheet.

## 2. Shell

Same on every screen; the sidebar is the DS `Sidebar` with the dark tone (§4), the rest is a page.

**Sidebar** (`--sidebar-w`, collapsible to the icon rail with Ctrl+B, the toggle on its edge like Vault):
- `CLANE PIM` wordmark: orange mark tile + "CLANE" in Space Grotesk 600 + "PIM" in `--text-dark-secondary`.
- **Company switcher** card: square initial tile, name, "Owner · 3 companies" in mono, chevrons. The Zeus entities (UK / IE / Other subsidiaries) are the org.
- **+ New product** — the one orange CTA, full width, `--control-h-lg`.
- Nav rows (`--nav-row-h`, icon + label + right-aligned mono count; active = `--blue-tint` background, white label, 3px blue left bar): **Products** · **Drafts** · **Submitted** · **Needs attention** (amber count) · **Import**; eyebrow **Master data**: **Lists** · **Category tree** · **Families** · **Channels**. Drafts / Submitted / Needs attention are saved views of Products; they change the list's title, subtitle and filter, not the screen.
- User card pinned at the bottom (avatar, name, mono email, chevrons → account menu), "by Clane AI Labs" under it.

**Content area**, top to bottom:
- **Top bar** (`--topbar-h`): list screens carry only the search field (`max-width 520px`, "/" kbd chip); record screens carry Vault's `PageHeader` instead — back chevron, title in Space Grotesk, mono subtitle, actions right-aligned. Never both; never a menu.
- **Page head** (list screens): title + one-line subtitle on the left; filter/sort dropdown buttons, the grouped/flat view toggle and a ⋯ options button on the right.
- **The panel**: one white rounded `--radius-card` card with `--shadow-card`, holding grouped rows (list screens) or the section index + sheet (record screens). Full width minus `--gutter`.
- **Status line** (`--status-h`): mono `--text-eyebrow`, green dot + "Synced with Dynamics 09:41", counts, key hints.

## 3. Token spec (`src/ds/tokens.css`)

**Rule:** every new token's default equals what the primitives hard-code today, so the other builds do not move. The PIM opts in with `<div class="cl-ds cl-ds--compact">`. Colour roles reuse the DS ramp; only aliases are added.

### 3a. New tokens on `.cl-ds` (defaults = today)

| Token | Default | Replaces (today's literal) |
|---|---|---|
| `--text-label` | `10.5px` | `LABEL_STYLE`, table `th`, Tabs note, Sidebar badge |
| `--text-caption` | `12px` | Textarea helper, field error/hint lines |
| `--text-data` | `12.5px` | mono table cells |
| `--text-table` | `13px` | table body cells |
| `--text-control` | `13.5px` | Button md, MenuItem label, Textarea, Sidebar row |
| `--leading-ui` / `--leading-body` | `1.3` / `1.5` | implicit line-heights |
| `--control-h-sm` / `--control-h` / `--control-h-lg` | `28px` / `32px` / `40px` | Button `S`; `lg` is also the CTA height |
| `--field-h` / `--field-h-sm` | `40px` / `32px` | Input/Select md (≈39, padding-driven) / sm |
| `--field-pad-x` / `--field-pad-x-sm` | `12px` / `10px` | Input `SIZES` padding |
| `--field-gap` | `7px` | label→field `marginBottom` |
| `--label-w` | `160px` | FieldRow label column |
| `--cell-pad-y` / `--cell-pad-x` | `10px` / `14px` | SortableTable/DataTable cells |
| `--menu-pad` / `--menu-pad-dense` | `9px 10px` / `6px 8px` | MenuItem padding |
| `--nav-row-h` | `36px` | Sidebar row |
| `--sidebar-w` / `--rail-w` | `240px` / `66px` | Sidebar `FULL_W` / `RAIL_W` |
| `--topbar-h` | `60px` | Vault `PageHeader` / search bar (new in the DS; Header.jsx stays as is) |
| `--status-h` | `28px` | Vault `StatusBar` |
| `--list-row-h` | `44px` | Vault folder / record row (`min-h-11`) |
| `--gutter` | `28px` | `.cl-gutter` |
| `--space-1…8` | `4 8 12 16 20 24 32 40` | ad-hoc gaps |
| `--border-w` | `1px` | every hairline |
| `--dirty` / `--required` | `var(--blue-500)` / `var(--red-500)` | dirty bar, required `*` |
| `--surface-sheet` / `--surface-hover` | `var(--surface-card)` / `var(--bg-well)` | sheet, row hover |
| `--status-ok/warn/bad/info/off` | green-600 / amber-500 / red-500 / blue-500 / text-faint | status dots |

Existing tokens stay as they are, including the whole colour ramp, `--navy-*`, `--text-dark-*`, `--border-dark-*`, `--surface-dark-raised`, `--cta`, `--cta-text`, the radii and the dark block.

### 3b. The dark sidebar scope (new)

The DS `Sidebar` paints itself only from tokens (`--bg-page`, `--text-secondary`, `--bg-well`, `--blue-tint`, `--blue-on-dark`, `--border-subtle`…), so Vault's navy sidebar is a token remap on the sidebar's root, not a second component:

```css
.cl-ds .cl-sidebar--dark {
  --bg-page: var(--navy-900); --surface-card: var(--navy-900);
  --text-primary: var(--text-on-dark); --text-secondary: var(--text-dark-secondary);
  --text-tertiary: var(--text-dark-tertiary); --text-faint: var(--text-dark-dim);
  --bg-well: var(--surface-dark-raised); --surface-hover: rgba(255,255,255,.04);
  --blue-tint: rgba(255,255,255,.06); --blue-on-dark: var(--text-on-dark);
  --border-default: var(--border-dark-2); --border-subtle: var(--border-dark-1);
  --border-mid: var(--border-dark-2); --border-strong: var(--border-dark-3);
}
html[data-mode="dark"] .cl-ds .cl-sidebar--dark { --bg-page: var(--navy-950); --surface-card: var(--navy-950); }
```

Every value on the right already exists in `tokens.css`. The sidebar stays navy in both modes, as Vault's does (navy-900 light, navy-950 dark).

### 3c. The density scope

```css
.cl-ds.cl-ds--compact {
  --text-body: 13px;  --text-ui: 13px;  --text-small: 12.5px;  --text-control: 13px;
  --text-caption: 11.5px;  --text-h3: 14px;  --text-title: 18px;  --weight-heading: 600;
  --control-h-sm: 26px;  --control-h: 28px;  --control-h-lg: 36px;
  --field-h: 28px;  --field-h-sm: 26px;  --field-pad-x: 8px;  --field-pad-x-sm: 8px;  --field-gap: 4px;
  --label-w: 150px;  --cell-pad-y: 7px;  --cell-pad-x: 10px;
  --menu-pad: 6px 8px;  --menu-pad-dense: 5px 8px;
  --nav-row-h: 32px;  --gutter: 20px;  --topbar-h: 48px;  --status-h: 24px;  --list-row-h: 36px;
  --radius-btn: 6px;  --radius-input: 6px;  --radius-card: 10px;  --radius-panel: 10px;
}
```

That block is the whole PIM density. The mockup's Density switch toggles exactly this class; its Theme switch flips `html[data-mode]`, which the DS dark block and the sidebar scope already read.

### 3d. Where Vault's tokens differ from the DS, and what wins

| | Vault (`clane-tokens.css`) | DS (`src/ds/tokens.css`) | PIM |
|---|---|---|---|
| Radii btn / input / card | 9 / 10 / 14 | 8 / 8 / 12 | **DS.** The PIM is a clane-client build on the DS; the compact block takes them down further (6 / 6 / 10). 1–2px of corner is not what makes Vault look like Vault — the navy sidebar, the panel and the mono meta are. Not worth forking the radii. |
| `--blue-ink` (#2F66E0, blue text at ≤18px, 5.1:1) | yes | no — but `--blue-on-dark: var(--blue-600)` is the same role and already flips in dark (`#9dbbff`) | **DS `--blue-on-dark`**, no new token. The PIM uses it for link-coloured read values and the current stage label; `--blue-500` stays for fills, icons and the focus border. (The name is misleading; renaming is a DS-wide pass, not this one.) |
| Dark mode signal | `[data-theme="dark"]` on `<html>` | `html[data-mode="dark"] .cl-ds` | **DS.** The app already toggles `data-mode`; the PIM adds nothing. |
| Sidebar surface | `--sidebar: var(--navy-900)` (navy-950 dark) | none | **§3b scope** expressed in DS tokens; same values. |
| Display face on h1 | Space Grotesk 600, −0.02em | `--font-display` exists, unused by `Header`/`Sidebar` brand only | **Vault.** Page titles and the wordmark use `--font-display`; everything else Plex Sans. |
| `--shadow-card` | `0 1px 2px rgba(10,18,36,.04)` | identical | same |
| `--radius-btn-lg` 11 / `--radius-input` 10 for the CTA | | `--radius-btn-lg: 10px` | DS 10. |

Nothing from Vault's Tailwind layer (`--primary`, `--sidebar-foreground`, `@theme inline`) crosses over; those are Vault's shadcn mapping, not Clane tokens.

## 4. Primitive changes

**Switch from literals to tokens** (no visual change outside compact):

| Primitive | Change |
|---|---|
| `Input`, `Select` | `SIZES` → `height: var(--field-h)`, `padding: 0 var(--field-pad-x)`, `fontSize: var(--text-body)`; `sm` → `--field-h-sm`, `--field-pad-x-sm`, `--text-small`. `LABEL_STYLE.fontSize` → `--text-label`; label `marginBottom` → `--field-gap`. Add `kbd` prop: a trailing mono chip ("/") for the search field. |
| `Textarea` | `fontSize` → `--text-control`, padding `calc(var(--field-pad-x) - 2px) var(--field-pad-x)`, `lineHeight` → `--leading-body`, helper → `--text-caption`. Add `size="sm"`. |
| `Button` | `S` heights → `--control-h-sm/h/h-lg`; fonts → `--text-small` / `--text-control` / `--text-body`. Add `variant="cta"`: `--cta` fill, `--cta-text` ink, `--radius-btn-lg`, weight 600 (Vault's `+ New`). |
| `Sidebar` | **(a)** `RAIL_W`/`FULL_W` → `--rail-w`/`--sidebar-w`; row height → `--nav-row-h`; row font → `--text-control`; meta/badge → `--text-eyebrow`/`--text-label`; section label → `--text-microlabel`. **(b)** `tone="dark"` prop: adds `cl-sidebar--dark` to the `<nav>`; the §3b tokens do the rest. **(c)** `header` slot between the brand and `primary` for the company switcher card. **(d)** `primary` renders as the full-width `Button variant="cta"` (today: a row with a 24px orange disc). **(e)** `item.meta` becomes Vault's count: mono `--text-eyebrow`, tabular, `--bg-well` chip when > 0, plain `--text-faint` when 0, `tone: 'amber'` for attention counts. **(f)** the collapse toggle moves to the sidebar's edge (24px round button at `--space-6` from the top, half outside), Ctrl+B. The existing light look is untouched when `tone` is absent. |
| `Menu`, `MenuItem` | padding → `--menu-pad` / `--menu-pad-dense`; label → `--text-control`; description → `--text-meta`; shortcut → `--text-eyebrow`. |
| `SortableTable`, `DataTable` | `th` → `--text-label`; cells → `--text-table`, mono → `--text-data`; cell padding → `--cell-pad-y/x`; footer → `--text-eyebrow`. Add `actions` column support (cell at `opacity 0` until row hover/focus-within). Used only by the flat product view, inside the panel. |
| `TreeView` | row height → `--list-row-h`; it becomes the grouped-rows primitive below rather than a second tree. |
| `StatusChip` | add `plain` prop: dot + word, no tint, no border (`--status-*`). The PIM uses only `plain`. |
| `Drawer` | gains `overlay` (absolute over its parent, Vault's record panel), width 360px, header at `--topbar-h`. |
| `Eyebrow`, `Card`, `Modal`, `Toast`, `Spinner`, `Switch`, `Avatar` | unchanged. |

**Removed from revision 1:** `CommandBar` (the top menu) and `ViewStrip` (the views row under it). Views live in the sidebar; page actions live in `PageHeader`.

**New primitives** (all under `src/ds`, tokens only, exported from the barrel):

- **`PageHeader`** — `{ back, title, sub, children }`: Vault's `PageHeader` at `--topbar-h`; back chevron, title in `--font-display`/`--text-title`/600/−0.02em with ellipsis, mono `--text-caption` subtitle, children right-aligned; `--surface-overlay` with backdrop blur, hairline below.
- **`SearchBar`** — `{ placeholder, value, onChange, count }`: the list screens' top bar: `Input sm` with the search glyph and the `/` kbd, `max-width 520px`, same height and surface as `PageHeader`. Focused by `/`.
- **`PageHead`** — `{ title, sub, children }`: title + one-line subtitle on the left, children (filters, view toggle, options) on the right; padding `--space-4 var(--gutter) --space-3`.
- **`FilterSelect`** — `{ icon, label, value, items, active }`: Vault's dropdown-button filter (`--control-h`, `--radius-btn`, `--shadow-card`; `active` tints it `--blue-tint` with a half-blue border). Wraps DS `Dropdown`.
- **`ViewToggle`** — `{ views:[{id,icon,label}], current, onPick }`: the well-backed segmented icon toggle (grouped / flat).
- **`ListPanel`** — `{ children }`: the white rounded panel (`--radius-card`, `--border-default`, `--shadow-card`, overflow hidden, last divider tucked under the border).
- **`GroupRow`** — `{ depth, icon, label, eyebrow, count, people, open, current, onToggle, menu }`: Vault's folder row at `--list-row-h`: chevron that rotates, blue folder glyph, 500-weight name, optional level eyebrow, avatar stack, right-aligned mono count (0 in `--text-faint`), ⋯ on hover; `current` = `--bg-app` + 3px blue left bar. Indent = `--space-6 × depth`.
- **`RecordRow`** — `{ depth, tile, title, sub, meta, selected, onOpen, actions }`: the inset two-line row: 24px tile (initials or vendor mark), 500-weight title, `--text-caption` subtitle in `--text-secondary`, right-aligned meta (plain dots, avatar, mono date), hover-revealed actions, a vertical guide hairline on the left when nested; `selected` = `--blue-tint` + 3px bar.
- **`StatusLine`** — `{ children }`: Vault's `StatusBar` at `--status-h`.
- **`FieldRow`**, **`ReadValue`**, **`Lookup`**, **`StageBar`**, **`SectionIndex`**, **`Sheet`** / **`Sheet.Group`** — as in revision 1 (label-left grid at `--label-w`, read value on a `--field-h` line so Edit swaps in place, search-icon lookup with Recent / All and the keys, quiet chevrons, sticky scroll-spy index with red error counts). `SectionIndex`'s active row now matches the sidebar: `--bg-app` tint + 3px blue bar.

## 5. Screens

**Products.** `SearchBar` ("Search 10,819 products", `/`). `PageHead`: "Products" + "Zeus Packaging (UK) · Online Store · en-US · grouped by Division › Class group."; right: `FilterSelect` Stage, Buyer (active, tinted), Sort, the `ViewToggle` grouped/flat, ⋯. A sidebar saved view (Drafts, Submitted, Needs attention) swaps the title, subtitle and filter — same screen. The `ListPanel`:
- *Grouped* (default): `GroupRow` Division (avatar stack of its buyers, count) › `GroupRow` Class group › `RecordRow` product — tile = supplier mark or code prefix, title = description, subtitle "35STD50 · Dispensers · Polpack", meta = Registration dot, Checks dot ("2 to fix" red / "3 tips" amber / "Ready" green), buyer avatar, mono updated date. "No category" is the last group (Vault's "No folder").
- *Flat*: the revision-1 `SortableTable` (Stock code mono, Description 500, Division, Class group, Category, Buyer, Supplier, Registration, Checks, Updated) inside the same panel; sticky mono-caps header; Enter opens.
`StatusLine`: synced dot, "1–50 of 10,819", key hints. Page size 50.

**Product record — read.** `PageHeader`: back, title "Steel dispenser with legs, 50cm" (display face), mono "35STD50 · Dispensers · 3 variants", hairline, Enabled as a plain dot, "n to fix" ghost (opens the Checks drawer), "Suggest with AI" ghost, **Edit** primary with `E`. `StageBar` under it: five chevrons, "rev n", "Move to <next> ▾" (enters edit with the stage change staged; Save commits — *ruled*). The `ListPanel` holds `SectionIndex` (168px, sticky, error counts) + `Sheet`: the 12 groups, each a heading + two-column `FieldRow` grid; textareas/rich text/galleries span. Read values per type as before (text, `—`, Yes/No, lookup = `--blue-on-dark` link, category = path, dates localised). The Checks `Drawer overlay` (360px, Vault's record panel): issues (click → scroll + focus), Complete per channel meters, Suggestions cards (Use this / Skip), Variants, Created/Updated. Closed by default. `StatusLine`: synced, "rev 3 · Barbara Concannon · 2 Nov", "E edit · Esc cancel · Ctrl+S save". *Ruled:* read-only until page-level Edit.

**Product record — edit.** Same header with "Unsaved · n fields", Cancel secondary, Save primary (disabled until dirty); Enabled becomes a `Switch`. Every `ReadValue` becomes its input in the same `--field-h` box: `Input` (mono for codes; Stock code `readOnly` on `--bg-well`), `Select` ≤12 options, `Lookup` for the 14 Dynamics reference lists and anything longer, `Switch` for booleans, `Textarea`/rich text spanning, measurement groups with a unit `Select`. Dirty rows carry the 2px bar and "Changed · was …". 422 → `error` on the row, count on its index entry, scroll+focus the first; loose errors → `Banner` above the sheet. Dirty + Cancel/leave/scope change → "Discard changes?" `Modal` (*ruled*). Lookup open: search icon, typed text, `×`, Recent / All eyebrows, bold match, mono secondary, footer with count and keys.

**Master data (Lists).** `SearchBar` ("Search 41 lists"). `PageHead`: "Master data" + the one rule ("Entries in use can't be deleted — merge them."); right: `FilterSelect` All lists, "Category tree" secondary. `ListPanel` grouped by **section** as Vault folders: `GroupRow` Classification / Supplier & buying / Logistics / Compliance / Packaging / Cost & stock / Web shop & print (count = lists) › `RecordRow` list — tile = field abbreviation, title = list name, subtitle "materialtype · 812 entries · 640 in use · 2 duplicates", meta = unused count as an amber/green dot, mono last change. Row opens the list.

**One list.** `PageHeader`: back, "Material type", mono "materialtype · 812 entries · 640 in use", hairline, **Add** as an inline `Input sm` + primary button (no separate add row). `PageHead` (no title — the header has it): the merge rule as subtitle; right: `FilterSelect` Duplicates (active) / Unused, Sort. `ListPanel` of `RecordRow`s: tile = initials, title = entry, subtitle "r1023 · 2,410 products · used today", meta = plain amber "Duplicate" / grey "Unused" dot + hover actions Rename · Merge · Delete (`Button sm`; Delete disabled with a title while in use). Rename/Merge/Delete keep today's `Modal`s; Merge's target is a `Lookup` in a `FieldRow`; the progress modal stays.

**Category tree.** `PageHeader`: back, "Category tree", mono "Division › Class group › Category › Sub-category · 1,312 nodes", a find-a-category `Lookup`, "New division" secondary. Body `minmax(0,1fr) 360px`: the `ListPanel` with the tree as nested `GroupRow`s (level eyebrow next to the name, mono count, 0 faint, ⋯ on hover) and leaves as `RecordRow`s (tile = count, "Sub-category · 14 products"); the right pane is the selected node's sheet: name (display face), level + path caption, `FieldRow`s Products / Name (`Input`) / Sits under (`Lookup` with the path as hint), Delete-ghost / Save-primary row, "Add under X" eyebrow with `Input` + Add. Nothing selected → one muted line. Under 980px the pane hides and a row opens it as a `Drawer`.

**Import, Families, Channels** are nav rows only in this revision; Import opens the Products screen with "Drop an .xlsx on this page to start one." as the subtitle. Families and Channels reuse the Lists screen shape. Not drawn.

## 6. Rule for the PIM code

No inline font sizes, colours or spacing in `web/`: only tokens and DS primitives. The gate (run from `pim-proto/`, must print nothing):

```
grep -nE "(fontSize|font-size|padding|margin|gap|lineHeight)\s*[:=]\s*'?-?([2-9]|[1-9][0-9]+)(px)?\b|#[0-9a-fA-F]{3,8}\b|rgba?\(" web/*.jsx
```

`0`/`1` (hairlines, resets) pass; everything else must be `var(--…)` or a primitive prop. Structural widths (`SectionIndex` 168, `Drawer` 360, `Lookup` menu 320, span rows 760, search 520) live as props of their primitive, not in PIM code. The 37 inline sizes in the prototype go, and `record.jsx` is deleted once its four pieces are promoted.

## 7. Build order

1. **Tokens** (30 min): §3a on `.cl-ds`, the §3b sidebar scope, the §3c block. No pixel moves anywhere; the DS tests pass unchanged.
2. **Sidebar** (1.5 h): the §4 Sidebar changes (a)–(f) — tokens, `tone="dark"`, `header` slot, CTA `primary`, count meta, edge toggle. Snapshot the Workflow shell (the current Sidebar user) before/after: light tone must be byte-identical.
3. **Primitive retrofit** (1.5 h): `Input`/`Select`/`Textarea`/`Button`/`Menu`/tables/`Drawer`/`StatusChip`, one per commit; only the ±1px Input rounding may differ in other builds.
4. **New shell primitives** (2 h): `PageHeader`, `SearchBar`, `PageHead`, `FilterSelect`, `ViewToggle`, `ListPanel`, `GroupRow`, `RecordRow`, `StatusLine`.
5. **New sheet primitives** (2 h): `FieldRow`, `ReadValue`, `Lookup`, `StageBar` promoted from `record.jsx` onto tokens; `SectionIndex`, `Sheet`.
6. **Shell + Products** (1 h) on `cl-ds cl-ds--compact`: sidebar with the saved views, grouped and flat lists, status line.
7. **Product record** (2 h): `PageHeader`, `StageBar`, panel with index + sheet, read/edit swap, 422 wiring, overlay Checks drawer, discard guard (all behaviour already in `App.jsx`).
8. **Master data** (1 h): lists grouped by section, one list with inline Add and hover actions, tree with the right-pane sheet.
9. **Gate** (30 min): run the §6 grep in CI for `pim-proto/web`, remove every literal it finds; check both themes (the mockup's Theme switch is the reference).
