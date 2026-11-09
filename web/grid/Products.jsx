// The product list on the DS Grid (grid-design slices 1–4): views, columns, sort, filters, paging, bulk, grouping.
import React from 'react';
import { Columns3, Rows3, Rows4 } from 'lucide-react';
import {
  Banner,
  BulkBar,
  Button,
  ColumnMenu,
  ColumnsPanel,
  Dropdown,
  EmptyState,
  FilterBuilder,
  FilterChips,
  FilterSelect,
  Grid,
  PageHead,
  Pagination,
  SearchBar,
  StatusChip,
  StatusLine,
  ViewSwitcher,
  ViewToggle,
  cellText,
  groupItems,
} from '@ds';
import { evaluateFilter, sortRows, valueCounts } from './filter.js';
import { SYSTEM_VIEWS, countOf, coreValue, isCore } from './views.js';
import { forgetColumns, useColumnValues } from './useColumnValues.js';
import { BulkEditModal, MoveStageModal, commonMoves, copyCodes, exportRows, runJob } from './Bulk.jsx';
import { rememberCount, useView } from './useView.js';
import { ConflictModal, DeleteModal, SaveViewModal } from './ViewModals.jsx';
import { readPos, writePos } from './position.js';

const PAGE_SIZES = [50, 100, 250];
const CHECKS = { 'To fix': 'failed', Tips: 'attention', Ready: 'done' };
const GROUP_TYPES = new Set(['select', 'multiselect', 'boolean', 'text']);
const DENSITY = [
  { id: 'default', icon: <Rows3 size={14} />, label: 'Default rows' },
  { id: 'dense', icon: <Rows4 size={14} />, label: 'Dense rows' },
];
/** Every condition's field code, nested groups included. */
const codesIn = (tree) => (tree?.items ?? []).flatMap((c) => (Array.isArray(c.items) ? codesIn(c) : [c.code]));
const SEARCH_KEYS = (p) => [p.sku, p.name, p.zeus?.description, p.zeus?.uniquestockcode, p.zeus?.supplierstockcode, p.zeus?.supplieraccount];

let fieldsCache = null;
function useFields(api) {
  const [fields, setFields] = React.useState(fieldsCache);
  React.useEffect(() => {
    if (fieldsCache) return;
    api('fields').then((f) => {
      fieldsCache = f;
      setFields(f);
    });
  }, [api]);
  return fields;
}

/** Top-level conditions are the per-column filters; a nested group stays as it is. */
const conditionAt = (tree, code) => tree.items.findIndex((c) => !Array.isArray(c.items) && c.code === code);
function withCondition(tree, code, cond) {
  const at = conditionAt(tree, code);
  const items = [...tree.items];
  if (!cond) items.splice(at, at < 0 ? 0 : 1);
  else if (at < 0) items.push(cond);
  else items[at] = cond;
  return { ...tree, items };
}

const thOf = (code) => document.querySelector(`th[data-col="${CSS.escape(code)}"]`);

export function Products({ api, products, routeId, navigate, open, search, setSearch, toast, onChanged }) {
  const fields = useFields(api);
  const view = useView({ api, routeId, navigate });
  const { spec } = view;
  const byCode = React.useMemo(() => new Map((fields ?? []).map((f) => [f.code, f])), [fields]);
  const fieldOf = (code) => byCode.get(code) ?? { code, label: code, type: 'text' };
  const filterCodes = spec.filter.items.filter((c) => !Array.isArray(c.items)).map((c) => c.code);
  const extra = [...new Set([...spec.columns.map((c) => c.code), ...codesIn(spec.filter), ...spec.sort.map((s) => s.code), ...(spec.groupBy ? [spec.groupBy] : [])])].filter((c) => !isCore(c));
  const values = useColumnValues(api, extra);
  const get = (p, code) => (isCore(code) ? coreValue(p, code) : values.get(p.sku, code));
  const typeOf = (code) => fieldOf(code).type;

  // Back from a product lands on the same page, scroll and current row (§3.8).
  const pos = React.useMemo(() => readPos(view.id), [view.id]);
  const [page, setPage] = React.useState(pos.page ?? 1);
  const [selected, setSelected] = React.useState(() => new Set());
  const [current, setCurrent] = React.useState(pos.current ?? null);
  const scrollPos = React.useRef(pos.scroll ?? null);
  const [builder, setBuilder] = React.useState(false);
  const [groupOpen, setGroupOpen] = React.useState(() => new Set());
  const [menu, setMenu] = React.useState(null);
  const [panel, setPanel] = React.useState(false);
  const [modal, setModal] = React.useState(null);

  const q = search.trim().toLowerCase();
  const valuesKey = extra.filter((c) => !values.loading.has(c)).join(',');
  const rows = React.useMemo(() => {
    const now = Date.now();
    const hit = products.filter((p) => (!q || SEARCH_KEYS(p).some((s) => s && String(s).toLowerCase().includes(q))) && evaluateFilter(spec.filter, p, get, typeOf, now));
    return sortRows(hit, spec.sort, get, fieldOf);
  }, [products, q, JSON.stringify(spec.filter), JSON.stringify(spec.sort), valuesKey, byCode]);
  const filterKey = `${view.id}|${q}|${JSON.stringify(spec.filter)}`;
  // Selection survives quick find, pages and sorts; a filter or view change clears it (§3.6).
  React.useEffect(() => setSelected(new Set()), [view.id, JSON.stringify(spec.filter)]);
  const pageKey = `${filterKey}|${JSON.stringify(spec.sort)}|${spec.pageSize}|${spec.groupBy}`;
  const lastPageKey = React.useRef(pageKey);
  React.useEffect(() => {
    if (lastPageKey.current === pageKey) return;
    lastPageKey.current = pageKey;
    setPage(1);
  }, [pageKey]);
  React.useEffect(() => setGroupOpen(new Set()), [spec.groupBy]);
  React.useEffect(() => {
    setPage(pos.page ?? 1);
    setCurrent(pos.current ?? null);
    scrollPos.current = pos.scroll ?? null;
  }, [view.id]);
  React.useEffect(() => {
    if (view.loaded) rememberCount(view.id, rows.length);
  }, [view.id, rows.length, view.loaded]);
  React.useEffect(() => () => writePos(view.id, { page: pageRef.current, current: currentRef.current, scroll: scrollPos.current }), [view.id]);
  const pageRef = React.useRef(page);
  const currentRef = React.useRef(current);
  pageRef.current = page;
  currentRef.current = current;
  const groupField = spec.groupBy ? { ...fieldOf(spec.groupBy), code: spec.groupBy } : null;
  const groupLabel = (p) => cellText(groupField.type, get(p, spec.groupBy));
  const items = React.useMemo(() => (groupField ? groupItems(rows, groupLabel, groupOpen) : rows), [rows, spec.groupBy, groupOpen, valuesKey]);
  const bands = groupField ? items.filter((it) => it.band) : [];
  const pageCount = Math.max(1, Math.ceil(items.length / spec.pageSize));
  const at = Math.min(page, pageCount);

  const update = (patch) => view.update((s) => ({ ...s, ...(typeof patch === 'function' ? patch(s) : patch) }));
  const fail = (title) => (e) => toast({ status: 'failed', title, detail: e.message });
  const columns = spec.columns.map((c, i) => {
    const f = fieldOf(c.code);
    return {
      code: c.code,
      label: f.label,
      type: f.type,
      width: c.width,
      mono: c.code === 'sku',
      locked: i === 0,
      filtered: filterCodes.includes(c.code),
      ...(c.code === 'checks' ? { render: (_, v) => <StatusChip plain status={CHECKS[v]}>{v}</StatusChip> } : null),
    };
  });
  const openMenu = (code, anchor) => setMenu((m) => (m?.code === code ? null : { code, anchor: anchor ?? thOf(code) }));
  const menuField = menu && fieldOf(menu.code);
  const menuIndex = menu ? spec.columns.findIndex((c) => c.code === menu.code) : -1;
  const optionsFor = (code) => (/select/.test(fieldOf(code).type) ? valueCounts(products, get, code, fieldOf(code)) : undefined);
  const menuOptions = React.useMemo(() => (menuField ? optionsFor(menu.code) : undefined), [menu?.code, products, valuesKey]);
  const matchCount = (tree) => {
    const now = Date.now();
    return products.filter((p) => (!q || SEARCH_KEYS(p).some((x) => x && String(x).toLowerCase().includes(q))) && evaluateFilter(tree, p, get, typeOf, now)).length;
  };
  const saveFail = (title) => (e) => (e.status === 409 ? setModal({ mode: 'conflict' }) : fail(title)(e));
  const sortLabel = spec.sort.map((s) => `${fieldOf(s.code).label} ${s.dir === 'asc' ? '↑' : '↓'}`).join(', ');
  const chips = spec.filter.items.length > 0 || !!q;
  const shownFields = spec.columns.map((c) => fieldOf(c.code));
  const bySku = React.useMemo(() => new Map(products.map((p) => [p.sku, p])), [products]);
  const stageCodes = React.useMemo(() => new Map((byCode.get('zeus_status')?.options ?? []).map((o) => [o.label.toLowerCase(), o.value])), [byCode]);
  const stageOf = (p) => stageCodes.get(String(p.zeus?.zeus_status ?? '').toLowerCase()) ?? null;
  const picked = [...selected].map((k) => bySku.get(k)).filter(Boolean);
  const pickedCodes = picked.map((p) => p.sku);
  const moves = commonMoves(picked, stageOf);
  const allMatching = rows.length > 0 && picked.length === rows.length && rows.every((p) => selected.has(p.sku));
  const exportCols = spec.columns.map((c) => ({ code: c.code, label: fieldOf(c.code).label }));
  const exportAs = (format, codes) => exportRows({ columns: exportCols, stockcodes: codes, format, view: view.base.name, toast });
  const showFailed = (codes) => update((s) => ({ filter: withCondition(s.filter, 'sku', { code: 'sku', cmp: 'in', value: codes }) }));
  const job = (path, body, title, written = []) =>
    runJob({
      api,
      path,
      body,
      title,
      toast,
      onFailed: showFailed,
      onDone: () => {
        forgetColumns(written);
        onChanged?.();
      },
    });
  const systemCounts = React.useMemo(() => new Map(SYSTEM_VIEWS.map((v) => [v.id, countOf(products, v.id)])), [products]);

  if (!view.loaded || !fields)
    return (
      <div className="pim-grid-screen">
        <SearchBar placeholder={`Search ${products.length.toLocaleString()} products`} value={search} onChange={setSearch} />
        <PageHead title="Products" sub="Loading views…" />
        <div className="pim-grid-body">
          <Grid columns={view.spec.columns.map((c) => ({ code: c.code, label: c.code, width: c.width }))} rows={[]} rowKey="sku" loading label="Products" />
        </div>
      </div>
    );

  return (
    <div className="pim-grid-screen">
      <SearchBar placeholder={`Search ${products.length.toLocaleString()} products`} value={search} onChange={setSearch} count={q ? `${rows.length.toLocaleString()} of ${products.length.toLocaleString()}` : undefined} />
      <PageHead
        title={
          <ViewSwitcher
            views={view.views.map((v) => ({ id: v.id, name: v.name, scope: v.scope, count: v.id === view.id ? rows.length : (systemCounts.get(v.id) ?? view.counts[v.id] ?? null) }))}
            current={view.id}
            modified={view.modified}
            drafts={view.drafts}
            defaultId={view.defaultViewId}
            canSave={view.canSave}
            onPick={navigate}
            onSave={() => view.save().then(() => toast({ status: 'done', title: 'View saved' }), saveFail("Couldn't save the view"))}
            onSaveAs={() => setModal({ mode: 'save' })}
            onRename={(id) => setModal({ mode: 'rename', id })}
            onDelete={(id) => setModal({ mode: 'delete', id })}
            onSetDefault={(id) => view.setDefault(id).then(() => toast({ status: 'done', title: 'Default view set' }), fail("Couldn't set the default"))}
            onDuplicate={(id) => view.duplicate(id).catch(fail("Couldn't duplicate the view"))}
            onShare={(id) => view.share(id).then(() => toast({ status: 'done', title: 'View sharing changed' }), saveFail("Couldn't change sharing"))}
            onReset={view.reset}
          />
        }
        sub={`${rows.length.toLocaleString()} products${sortLabel ? ` · sorted by ${sortLabel}` : ''}`}
      >
        <FilterSelect
          label="Filter"
          value={spec.filter.items.length ? String(spec.filter.items.length) : undefined}
          active={spec.filter.items.length > 0}
          items={[{ label: 'Edit filters…', onClick: () => setBuilder(true) }, ...shownFields.map((f) => ({ label: f.label, active: filterCodes.includes(f.code), onClick: () => openMenu(f.code) }))]}
        />
        <FilterSelect
          label="Group"
          value={groupField ? groupField.label : 'None'}
          active={!!groupField}
          items={[
            { label: 'None', active: !spec.groupBy, onClick: () => update({ groupBy: null }) },
            ...shownFields.filter((f) => GROUP_TYPES.has(f.type) && f.code !== 'sku').map((f) => ({ label: f.label, active: spec.groupBy === f.code, onClick: () => update({ groupBy: f.code }) })),
            ...(groupField
              ? [
                  { label: 'Expand all', onClick: () => setGroupOpen(new Set(bands.map((b) => b.label))) },
                  { label: 'Collapse all', onClick: () => setGroupOpen(new Set()) },
                ]
              : []),
          ]}
        />
        <Button variant="secondary" size="sm" icon={<Columns3 size={14} />} onClick={() => setPanel((p) => !p)}>
          Columns · {spec.columns.length}
        </Button>
        <ViewToggle label="Density" views={DENSITY} current={spec.density} onPick={(density) => update({ density })} />
        <Dropdown
          aria-label="View options"
          caret={false}
          label="⋯"
          align="right"
          items={[
            { label: 'Set as default view', onClick: () => view.setDefault(view.id).then(() => toast({ status: 'done', title: 'Default view set' }), fail("Couldn't set the default")) },
            { label: 'Save as new view…', onClick: () => setModal({ mode: 'save' }) },
            { label: 'Export view to Excel', onClick: () => exportAs('xlsx', rows.map((p) => p.sku)) },
            { label: 'Export view to CSV', onClick: () => exportAs('csv', rows.map((p) => p.sku)) },
          ]}
        />
      </PageHead>
      {chips ? (
        <FilterChips
          tree={spec.filter}
          fields={fields}
          addFields={shownFields}
          search={q ? search : undefined}
          onClearSearch={() => setSearch('')}
          onEditCondition={(i, anchor) => {
            const c = spec.filter.items[i];
            if (Array.isArray(c.items)) setBuilder(true);
            else setMenu({ code: c.code, anchor });
          }}
          onRemove={(i) => update((s) => ({ filter: { ...s.filter, items: s.filter.items.filter((_, j) => j !== i) } }))}
          onAdd={(code) => openMenu(code)}
          onClear={() => update((s) => ({ filter: { ...s.filter, items: [] } }))}
          onEditAll={() => setBuilder(true)}
        />
      ) : null}
      <div className="pim-grid-body">
        <Grid
          label="Products"
          columns={columns}
          rows={rows}
          rowKey="sku"
          cellValue={(p, c) => get(p, c.code)}
          sort={spec.sort}
          onSort={(sort) => update({ sort })}
          selected={selected}
          onSelect={setSelected}
          frozen={spec.frozen}
          density={spec.density}
          onResize={(code, width) => update((s) => ({ columns: s.columns.map((c) => (c.code === code ? { ...c, width } : c)) }))}
          onReorder={(codes) => update((s) => ({ columns: codes.map((code) => s.columns.find((c) => c.code === code)) }))}
          onOpenColumnMenu={openMenu}
          menuOpen={menu?.code}
          onRowOpen={(p) => open(p.sku)}
          rowHref={(p) => `#/product/${encodeURIComponent(p.sku)}`}
          currentKey={current}
          onCurrent={setCurrent}
          page={at}
          pageSize={spec.pageSize}
          cellLoading={values.loading}
          groupBy={spec.groupBy}
          groupOpen={groupOpen}
          onToggleGroup={(label) =>
            setGroupOpen((o) => {
              const n = new Set(o);
              n.has(label) ? n.delete(label) : n.add(label);
              return n;
            })
          }
          initialScroll={pos.scroll}
          onScrollPos={(p) => (scrollPos.current = p)}
          banner={
            values.errors.size ? (
              <Banner tone="attention" title={`Couldn't load ${values.errors.size} ${values.errors.size === 1 ? 'column' : 'columns'} (${[...values.errors].map((c) => fieldOf(c).label).join(', ')})`} action="Retry" onAction={values.retry} />
            ) : null
          }
          emptyState={
            <EmptyState
              title={chips ? 'No products match' : 'No products yet'}
              description={chips ? 'Nothing in this view matches the filters.' : 'Import a supplier sheet to start.'}
              action={
                chips ? (
                  <div className="pim-inline">
                    {spec.filter.items.length ? (
                      <Button size="sm" variant="secondary" onClick={() => update((s) => ({ filter: { ...s.filter, items: [] } }))}>
                        Clear filters
                      </Button>
                    ) : null}
                    {q ? (
                      <Button size="sm" variant="ghost" onClick={() => setSearch('')}>
                        Clear search
                      </Button>
                    ) : null}
                  </div>
                ) : null
              }
            />
          }
        />
        <BulkBar count={selected.size} total={rows.length} allMatching={allMatching} onSelectAll={() => setSelected(new Set(rows.map((p) => p.sku)))} onClear={() => setSelected(new Set())}>
          <Button size="sm" variant="secondary" onClick={() => setModal({ mode: 'bulk' })}>
            Bulk edit
          </Button>
          <Button size="sm" variant="ghost" disabled={!moves.length} title={moves.length ? undefined : 'The selected products are at stages with no move in common'} onClick={() => setModal({ mode: 'move' })}>
            Move stage
          </Button>
          <Dropdown
            label="Export"
            align="right"
            items={[
              { label: 'Excel (.xlsx)', onClick: () => exportAs('xlsx', pickedCodes) },
              { label: 'CSV', onClick: () => exportAs('csv', pickedCodes) },
            ]}
          />
          <Dropdown aria-label="More actions" label="⋯" caret={false} align="right" items={[{ label: 'Copy stock codes', onClick: () => copyCodes(pickedCodes, toast) }]} />
        </BulkBar>
        {builder ? (
          <FilterBuilder
            tree={spec.filter}
            fields={fields}
            optionsFor={optionsFor}
            matchCount={matchCount}
            onApply={(filter) => {
              update({ filter });
              setBuilder(false);
            }}
            onClear={() => update((s) => ({ filter: { ...s.filter, items: [] } }))}
            onClose={() => setBuilder(false)}
          />
        ) : null}
        {panel ? (
          <ColumnsPanel
            shown={spec.columns}
            fields={fields}
            onChange={(cols) => update((s) => ({ columns: cols, frozen: Math.min(s.frozen, cols.length) }))}
            onReset={() => update({ columns: view.base.columns, frozen: view.base.frozen })}
            onAdded={(code) => requestAnimationFrame(() => thOf(code)?.scrollIntoView({ inline: 'nearest', block: 'nearest' }))}
            onClose={() => setPanel(false)}
          />
        ) : null}
      </div>
      {menu && menuField ? (
        <ColumnMenu
          key={menu.code}
          column={{ ...menuField, locked: menuIndex === 0 }}
          sort={spec.sort}
          filter={spec.filter.items[conditionAt(spec.filter, menu.code)]}
          options={menuOptions}
          frozen={spec.frozen > 1}
          anchor={menu.anchor}
          onClose={() => setMenu(null)}
          onSort={(dir) => update((s) => ({ sort: dir ? [{ code: menu.code, dir }, ...s.sort.filter((x) => x.code !== menu.code)].slice(0, 2) : s.sort.filter((x) => x.code !== menu.code) }))}
          onSecondarySort={(dir) => update((s) => ({ sort: [s.sort[0], { code: menu.code, dir }] }))}
          onFilter={(cond) => update((s) => ({ filter: withCondition(s.filter, menu.code, cond) }))}
          onFreeze={menuIndex >= 0 ? () => update({ frozen: menuIndex + 1 }) : undefined}
          onUnfreeze={() => update({ frozen: 1 })}
          onHide={menuIndex > 0 ? () => update((s) => ({ columns: s.columns.filter((c) => c.code !== menu.code), frozen: Math.min(s.frozen, s.columns.length - 1) })) : undefined}
          onEditColumns={() => setPanel(true)}
        />
      ) : null}
      <StatusLine>
        <StatusChip plain status="done">
          Copied from Dynamics · 2 Nov
        </StatusChip>
        <span>
          {groupField
            ? `${bands.length.toLocaleString()} groups · ${rows.length.toLocaleString()} products`
            : rows.length
              ? `${((at - 1) * spec.pageSize + 1).toLocaleString()}–${Math.min(rows.length, at * spec.pageSize).toLocaleString()} of ${rows.length.toLocaleString()}`
              : '0 products'}
        </span>
        <Pagination page={at} pageCount={pageCount} onChange={setPage} />
        <label className="pim-inline">
          <span>Rows</span>
          <select className="pim-status-select" aria-label="Rows per page" value={spec.pageSize} onChange={(e) => update({ pageSize: Number(e.target.value) })}>
            {PAGE_SIZES.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        {selected.size ? <span>{selected.size.toLocaleString()} selected</span> : null}
        <span className="pim-grow" />
        <span>/ search · ↑↓ move · ←→ scroll · Enter open · Alt+↓ column menu</span>
      </StatusLine>
      {modal?.mode === 'save' ? <SaveViewModal mode="save" initial={view.base.scope === 'system' ? '' : `${view.base.name} copy`} onClose={() => setModal(null)} onSubmit={(v) => view.saveAs(v).then(() => toast({ status: 'done', title: `Saved “${v.name}”` }), (e) => (fail("Couldn't save the view")(e), Promise.reject(e)))} /> : null}
      {modal?.mode === 'rename' ? (
        <SaveViewModal
          mode="rename"
          initial={view.views.find((v) => v.id === modal.id)?.name}
          initialScope={view.views.find((v) => v.id === modal.id)?.scope}
          onClose={() => setModal(null)}
          onSubmit={({ name, scope }) => view.rename(modal.id, name, scope).catch((e) => (saveFail("Couldn't rename the view")(e), Promise.reject(e)))}
        />
      ) : null}
      {modal?.mode === 'conflict' ? (
        <ConflictModal
          onClose={() => setModal(null)}
          onReload={() => view.reload().then(() => toast({ status: 'done', title: 'Reloaded the saved view', detail: 'Your changes are still here as a draft.' }))}
          onSaveAs={() => setModal({ mode: 'save' })}
        />
      ) : null}
      {modal?.mode === 'bulk' ? (
        <BulkEditModal
          fields={fields}
          count={pickedCodes.length}
          onClose={() => setModal(null)}
          onSubmit={({ code, value, label }) => job('products/bulk', { stockcodes: pickedCodes, set: { code, value } }, `Setting ${label}`, [code])}
        />
      ) : null}
      {modal?.mode === 'move' ? (
        <MoveStageModal
          api={api}
          stockcodes={pickedCodes}
          stages={moves}
          onClose={() => setModal(null)}
          onSubmit={({ stage, label, stockcodes }) => job('products/stage', { stockcodes, stage }, `Moving to ${label}`)}
        />
      ) : null}
      {modal?.mode === 'delete' ? <DeleteModal view={view.views.find((v) => v.id === modal.id)} onClose={() => setModal(null)} onConfirm={() => view.remove(modal.id).then(() => toast({ status: 'done', title: 'View deleted' }), fail("Couldn't delete the view"))} /> : null}
    </div>
  );
}

/** Layout rules the primitives don't own; tokens only. */
export const GRID_CSS = `
.pim-grid-screen { display: flex; flex-direction: column; height: 100%; min-height: 0; }
.pim-grid-body { position: relative; flex: 1; min-height: 0; display: flex; flex-direction: column; margin: 0 var(--gutter) var(--space-3); }
.pim-grow { flex: 1; }
.pim-form { display: grid; gap: var(--space-3); }
.pim-label { display: block; font-family: var(--font-mono); font-size: var(--text-label); letter-spacing: var(--tracking-eyebrow); text-transform: uppercase; color: var(--text-secondary); margin-bottom: var(--field-gap); }
.pim-status-select { font: inherit; color: inherit; background: transparent; border: 0; cursor: pointer; }
.pim-note { margin: 0; font-size: var(--text-caption); color: var(--text-secondary); }
.pim-status-select option { background: var(--surface-card); color: var(--text-primary); }
`;
