# DS build report — PIM design §7 steps 1–5

Status: **done, not committed** (all changes are in the working tree under `clane-client/src/ds/`).

## What was built

1. **Tokens** (`tokens.css`): every §3a token on `.cl-ds` with today's literal as its default; the §3b `.cl-ds .cl-sidebar--dark` scope plus its `html[data-mode='dark']` navy-950 override; the §3c `.cl-ds.cl-ds--compact` block, verbatim. `.cl-gutter` now reads `var(--gutter)` (28 by default, so it doesn't move).
2. **Sidebar** (a)–(f), all behind `tone="dark"`: the `cl-sidebar--dark` class; width, row height and fonts from tokens; a `header` slot under the brand (hidden on the rail); `primary` as a full-width `Button variant="cta" size="lg"` with a plus glyph; `item.meta` as Vault's count (well chip when > 0, faint when 0, amber with `item.tone: 'amber'`); a 24px round collapse toggle half outside the right edge at `--space-6`; Ctrl/Cmd+B toggles (skipped inside contentEditable).
3. **Retrofit:**
   - `Input` and `Select` read `--field-h`/`-sm`, `--field-pad-x`/`-sm`, `--text-body`/`--text-small`. `LABEL_STYLE` reads `--text-label`; the label gap reads `--field-gap`. New `kbd` prop.
   - `Textarea` reads `--text-control`, `--leading-body`, `--text-caption` and `--field-gap`, and gains `size="sm"`.
   - `Button` heights and fonts come from the control tokens. New `variant="cta"`.
   - `Menu`/`MenuItem` read `--menu-pad`/`-dense`, `--text-control`, `--text-meta` and `--text-eyebrow`.
   - `SortableTable` and `DataTable` read `--text-label`/`-table`/`-data`, `--cell-pad-y/x` and `--text-eyebrow`. `SortableTable` gains `actions: true` columns: the cell is hidden until the row is hovered or holds focus, and its clicks don't reach `onRowClick`.
   - `StatusChip` gains `plain`; status `ok`/`warn`/`bad`/`info`/`off` reads `--status-*`.
   - `Drawer` gains `overlay`: absolute, no scrim, default width 360, header at `--topbar-h`.
4. **Shell primitives:** `PageHeader`, `SearchBar`, `PageHead`, `FilterSelect`, `ViewToggle`, `ListPanel`, `GroupRow`, `RecordRow`, `StatusLine`.
5. **Sheet primitives:**
   - Promoted from `record.jsx` onto tokens: `FieldRow`, `ReadValue`, `Lookup` and `StageBar`. They keep their props and behaviour: the same keyboard map, recents in `localStorage` under the same `pim.recent.<list>` key, Show more and clamping.
   - New: `SectionIndex`, and `Sheet` with `Sheet.Group`.
   - All of them are exported from `index.js` and `index.d.ts`, each with its own `.d.ts`. A shared `glyph.jsx` holds the line icons; the DS doesn't import lucide.

## Guarantee checks

- **The light Sidebar is byte-identical.** I rendered HEAD's `Sidebar.jsx` and the new one with the same props, expanded and collapsed, and compared `innerHTML`: identical in both states. That check used a temporary spec, since removed. The light branch keeps its literals.
- **Token defaults equal today's literals.** Every primitive reads `var(--token, <today's literal>)`, so it renders the same inside or outside a `.cl-ds` root. The other `:root` token files (`studio/ds/tokens/typography.css`) define `--text-body`, `--text-small` and `--text-ui` with the same values.
- **Input height.** Input md is now `height: 40px; padding: 0 12px`; before, the height came from padding (about 39px). sm is 32px against about 31.6px. That is the tolerated ±1px.
- **`FIELD_STYLE` keeps its literal `10px 12px` padding.** Workflow Studio and Automations spread it onto flex divs that size themselves by padding, so it can't take the token height.

## Tests

- **Before:**
  - DS + Workflow shell: 18 suites, 116 tests, all passing.
  - Full `clane-client`: 4 failing suites, 22 failing tests, all outside the DS: `chat/Activity`, `chat/Deliverables`, `styles/tokens`, `pages/CliAuthorize`.
- **After:**
  - DS + shell: 20 suites, 146 tests, all passing.
  - Full `clane-client`: the same 4 suites and 22 tests fail; 1157 tests pass (30 more than before).
- **New:**
  - `__tests__/shell.spec.jsx` covers the 9 shell primitives, plus Button cta and sizes, `StatusChip plain`, `Drawer overlay` and the `SortableTable` actions column.
  - `__tests__/sheet.spec.jsx` covers FieldRow/ReadValue, Lookup (keyboard pick, recents, accent-blind filter, Escape, Tab exact match, Backspace and × clear), StageBar, and SectionIndex with Sheet.
  - `Sidebar.spec.jsx` gains a light-tone frame test and five `tone="dark"` tests: the class, tokens, header, CTA, count chip, edge toggle with Ctrl+B, and the rail.
  - `index.spec.jsx` checks the barrel exports.
  - `tokens.spec.js` checks the compact scope, the defaults and the sidebar scope.
- **Existing assertions I changed (3):**
  - `tokens.spec.js`: the `--blue-on-dark` definition count goes from 2 to 3, because the §3b scope remaps it.
  - `refresh.spec.jsx`: Input padding is now asserted as `0 var(--field-pad-x, 12px)` plus the token height, where it used to be `FIELD_STYLE.padding`.
  - `Input.spec.jsx`: the sm font is now asserted as `var(--text-small, 13px)` plus the sm height.
- **tsc:** `tsc --noEmit -p clane-client` is clean. The DS `.d.ts` files also check clean with `skipLibCheck` off.
- **Lint:** ESLint has no config that covers `clane-client/src/ds` (it reports the files as ignored), so prettier is the formatter of record and every touched file is prettier-clean.

## Prop deviations and judgement calls (read these)

1. **Sidebar (a)/(d)/(e)/(f) are dark-only.** The light tone keeps its literals and its old disc `primary`, meta and collapse button. Three reasons:
   - The hard rule says light must not move.
   - Two §3a defaults don't match the Sidebar's own literals: `--text-control` is 13.5 but the row is 13, and `--text-eyebrow` is 11 but the meta is 10.5.
   - Existing tests assert `width: 240px`.
2. **The amber count's `tone` goes on the item:** `{ …, meta: 14, tone: 'amber' }`. The spec doesn't say where it lives. `meta` now also accepts a number.
3. **`TreeView` is unchanged.** Moving its rows to `--list-row-h` (44) would move Skill Studio and the other existing trees. `GroupRow` is the grouped-rows primitive the spec asks for.
4. **`Textarea` padding is `calc(var(--field-pad-x) - 3px) var(--field-pad-x)`, not `- 2px`.** That keeps today's 9px; `- 2px` would make every textarea 2px taller. Compact therefore gets 5px instead of 6px.
5. **`ListPanel` doesn't clip (no `overflow: hidden`).** Clipping would cut off a `Lookup` or ⋯ menu near the panel's bottom, and would break `SectionIndex`'s `position: sticky`. An inner `margin-bottom: -1px` still tucks the last divider under the border. The cost: a hovered or selected first or last row paints square corners over the panel's rounded ones. Hover is `--bg-app` on a `--bg-app` canvas, so it barely shows; a selected row's `--blue-tint` will show slightly.
6. **`SearchBar`:**
   - `onChange` receives the text (a string), not the event.
   - `count` renders as a mono caption after the field.
   - It adds an optional `width` (default 520).
   - The field's aria-label is the placeholder.
7. **`SectionIndex` and `Sheet` had no props in §4, so I chose them:**
   - `SectionIndex { items: [{ id, label, count? }], current?, onPick?, label = 'Sections', width = 168 }`.
   - It scroll-spies through IntersectionObserver when `current` is undefined; passing `current` makes it controlled.
   - `Sheet { index?, children }` puts `index` beside the groups.
   - `Sheet.Group { id, title, sub? }` renders a section with `id`, an h2 with a mono sub, and a grid that is two columns when there's room and one when there isn't. There are no media queries, since inline styles can't express them.
8. **Optional extras that change nothing for the other engineer's calls:**
   - `Lookup.width`: the menu's minimum width, default 320. `record.jsx` used 280; the spec says 320.
   - `ViewToggle.label`.
   - `PageHeader.back` is a click handler *or* an href string.
   - `GroupRow.people` items are a name string or `{ name, src }`.
9. **Behaviour changes on the promoted pieces, following the mockup and spec:**
   - `Lookup` uses Input **md** (`--field-h`, so it swaps in place with `ReadValue`), not sm.
   - `Lookup` adds the footer (count and keys) described in §5.
   - `ReadValue link` uses `--blue-on-dark` (per §3d) instead of `--link`.
   - `ReadValue` keeps the `pim-rich` class on the html form for the PIM's CSS.
   - `StageBar` is now the mockup's full-width bar (gutter padding, surface, hairline below), so the caller shouldn't add margin. Done steps are ink-filled, not green-tint.
10. **`FilterSelect`:**
    - It shows `label · value` ("Buyer · Barbara C."), or just `label` when there's no value.
    - The card shadow sits on a wrapper, so the trigger keeps the Button focus ring.
    - It keeps Dropdown's ▾ caret.
11. **`Drawer overlay` moves focus in on open and back on close**, like the fixed drawer and unlike `inline`.
12. **The dark sidebar scope follows §3b exactly.** The mockup's extra `--focus-ring` line in that scope was not added.

## Files

**Changed:**
- `tokens.css`, `README.md`, `index.js`, `index.d.ts`
- `Sidebar.jsx`, `Sidebar.d.ts`
- `Button.jsx`, `Input.jsx`
- `Textarea.jsx`, `Textarea.d.ts`
- `Menu.jsx`
- `SortableTable.jsx`, `DataTable.jsx`
- `StatusChip.jsx`
- `Drawer.jsx`, `Drawer.d.ts`
- Tests: `__tests__/tokens.spec.js`, `__tests__/refresh.spec.jsx`, `__tests__/Input.spec.jsx`, `__tests__/Sidebar.spec.jsx`, `__tests__/index.spec.jsx`

**New (each `.jsx` with a `.d.ts` beside it):**
- `PageHeader`, `SearchBar`, `PageHead`, `FilterSelect`, `ViewToggle`, `ListPanel`, `GroupRow`, `RecordRow`, `StatusLine`
- `Field` (FieldRow and ReadValue), `Lookup`, `StageBar`, `SectionIndex`, `Sheet`
- `glyph.jsx` (no `.d.ts`; it isn't exported)
- Tests: `__tests__/shell.spec.jsx`, `__tests__/sheet.spec.jsx`

**Not mine:** `FileRow.jsx`, `Tabs.jsx` and `__tests__/FileRow.spec.jsx` were already modified by another agent before I started. I left them alone; prettier didn't rewrite them, and their mtimes are unchanged.

## Not done or not checked

- No browser render; the work was checked with jsdom tests, tsc and the DOM diff only.
- Neither theme was checked by eye against the mockup.
- The PIM-side use (step 6 onward) is someone else's job.
