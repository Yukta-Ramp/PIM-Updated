// Master data: the pick lists behind every lookup/dropdown, and the category tree. Admin screens, Vault layout.
import React from 'react';
import { GitMerge, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  Banner,
  Button,
  EmptyState,
  FieldRow,
  FilterSelect,
  GroupRow,
  Input,
  ListPanel,
  Lookup,
  Modal,
  PageHead,
  PageHeader,
  ProgressBar,
  ReadValue,
  RecordRow,
  SearchBar,
  Spinner,
  StatusChip,
} from '@ds';

const fold = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const abbr = (s) => String(s ?? '').replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '·';
const sm = { size: 'sm' };
const n = (x) => x.toLocaleString();

function useFetch(api, path) {
  const [state, setState] = React.useState({ data: null, error: null });
  const load = React.useCallback(() => api(path).then((data) => setState({ data, error: null }), (error) => setState({ data: null, error })), [path]);
  React.useEffect(() => {
    load();
  }, [load]);
  return [state, load];
}

const send = (api, p, method, body) => api(p, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });

/** Every pick list, grouped by the product tab it sits in, like Vault's folders. */
export function MasterLists({ api, open }) {
  const [{ data, error }] = useFetch(api, 'master');
  const [q, setQ] = React.useState('');
  const [closed, setClosed] = React.useState(() => new Set());
  if (error) return <Banner tone="danger" title="Couldn't load the lists">{error.message}</Banner>;
  if (!data) return <Spinner />;
  const f = fold(q);
  const lists = data.filter((l) => !f || fold(`${l.label} ${l.code} ${l.group}`).includes(f));
  const groups = [...Map.groupBy(lists, (l) => l.group)].sort(([a], [b]) => a.localeCompare(b));
  return (
    <>
      <SearchBar placeholder={`Search ${data.length} lists`} value={q} onChange={setQ} count={q ? lists.length : undefined} />
      <PageHead title="Master data" sub="The lists every product picks from. Entries in use can't be deleted: merge them into the entry that stays.">
        <Button {...sm} variant="secondary" onClick={() => open('categories')}>
          Category tree
        </Button>
      </PageHead>
      <ListPanel>
        {!lists.length && <EmptyState title="No list matches" description={`Nothing matches “${q}”.`} />}
        {groups.map(([group, items]) => {
          const isOpen = !!f || !closed.has(group);
          return (
            <React.Fragment key={group}>
              <GroupRow
                depth={0}
                label={group}
                count={items.length}
                open={isOpen}
                onToggle={() =>
                  setClosed((s) => {
                    const next = new Set(s);
                    next.has(group) ? next.delete(group) : next.add(group);
                    return next;
                  })
                }
              />
              {isOpen &&
                items
                  .sort((a, b) => a.label.localeCompare(b.label))
                  .map((l) => (
                    <RecordRow
                      key={l.code}
                      depth={1}
                      tile={abbr(l.label)}
                      title={l.label}
                      sub={`${l.code} · ${n(l.entries)} entries · ${n(l.inUse)} in use`}
                      meta={l.inUse === 0 ? <StatusChip plain status="off">Never used</StatusChip> : l.entries > l.inUse ? <StatusChip plain status="attention">{n(l.entries - l.inUse)} unused</StatusChip> : <StatusChip plain status="done">All in use</StatusChip>}
                      onOpen={() => open('master', l.code)}
                    />
                  ))}
            </React.Fragment>
          );
        })}
      </ListPanel>
    </>
  );
}

function useJob(api, onDone) {
  const [state, setState] = React.useState(null);
  React.useEffect(() => {
    if (!state || state.finished) return undefined;
    const t = setTimeout(() => api(`jobs/${state.id}`).then((s) => (setState(s), s.finished && onDone(s))), 800);
    return () => clearTimeout(t);
  }, [state]);
  return [state, setState];
}

const FILTERS = { all: 'All entries', dupes: 'Duplicates', unused: 'Unused' };

/** One pick list: entries with their product counts; add / rename / merge / delete. */
export function MasterList({ api, code, back, toast, onChanged }) {
  const [{ data, error }, reload] = useFetch(api, `master/${encodeURIComponent(code)}`);
  const [adding, setAdding] = React.useState('');
  const [q, setQ] = React.useState('');
  const [filter, setFilter] = React.useState('all');
  const [limit, setLimit] = React.useState(100);
  const [busy, setBusy] = React.useState(false);
  const [dialog, setDialog] = React.useState(null);
  const done = () => (reload(), onChanged(code));
  const [merge, setMerge] = useJob(api, (s) => {
    done();
    toast(s.failed.length ? { status: 'failed', title: 'Merge stopped', detail: `${s.failed.length} products could not be moved; the old entry was kept. Try again.` } : { status: 'done', title: 'Merged', detail: `${n(s.total)} products moved.` });
  });
  if (error) return <Banner tone="danger" title="Couldn't load this list">{error.message}</Banner>;
  if (!data) return <Spinner />;

  const run = async (fn, ok) => {
    setBusy(true);
    try {
      const r = await fn();
      if (ok) toast({ status: 'done', title: ok });
      return r;
    } catch (e) {
      toast({ status: 'failed', title: "That didn't work", detail: e.message });
      return null;
    } finally {
      setBusy(false);
    }
  };
  const path = (o) => `master/${encodeURIComponent(code)}/${encodeURIComponent(o)}`;
  const add = () =>
    run(() => send(api, `master/${encodeURIComponent(code)}`, 'POST', { label: adding }), 'Added').then((r) => {
      if (!r) return;
      setAdding('');
      done();
    });
  const twins = new Map();
  for (const o of data.options) twins.set(fold(o.label), (twins.get(fold(o.label)) ?? 0) + 1);
  const byCode = new Map(data.options.map((o) => [o.code, o]));
  const choices = data.options.map((o) => ({ code: o.code, label: o.label, secondary: `${n(o.products)} products` }));
  const f = fold(q);
  const rows = data.options
    .filter((o) => (filter === 'dupes' ? twins.get(fold(o.label)) > 1 : filter === 'unused' ? o.products === 0 : true) && (!f || fold(o.label).includes(f)))
    .sort((a, b) => (filter === 'dupes' ? fold(a.label).localeCompare(fold(b.label)) : a.label.localeCompare(b.label)));
  const inUse = data.options.filter((o) => o.products > 0).length;

  return (
    <>
      <PageHeader back={back} title={data.label} sub={`${data.code} · ${n(data.options.length)} entries · ${n(inUse)} in use`}>
        <Input {...sm} aria-label="New entry" placeholder="New entry" value={adding} onChange={(e) => setAdding(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && adding.trim() && add()} />
        <Button {...sm} icon={<Plus size={14} />} disabled={!adding.trim() || busy} onClick={add}>
          Add
        </Button>
      </PageHeader>
      <PageHead sub="Entries in use can't be deleted: merge them into the entry that should stay. Renaming changes every product at once.">
        <Input {...sm} aria-label="Find an entry" placeholder="Find an entry" value={q} onChange={(e) => setQ(e.target.value)} />
        <FilterSelect label="Show" value={FILTERS[filter]} active={filter !== 'all'} items={Object.entries(FILTERS).map(([id, text]) => ({ label: text, active: filter === id, onClick: () => setFilter(id) }))} />
      </PageHead>
      <ListPanel>
        {!rows.length && <EmptyState title="Nothing here" description={filter === 'dupes' ? 'No duplicate entries in this list.' : 'No entry matches.'} />}
        {rows.slice(0, limit).map((o) => (
          <RecordRow
            key={o.code}
            depth={0}
            tile={abbr(o.label)}
            title={o.label}
            sub={`${n(o.products)} products`}
            meta={twins.get(fold(o.label)) > 1 ? <StatusChip plain status="attention">Duplicate</StatusChip> : o.products === 0 ? <StatusChip plain status="off">Unused</StatusChip> : null}
            actions={
              <>
                <Button {...sm} variant="ghost" icon={<Pencil size={13} />} onClick={() => setDialog({ kind: 'rename', o, label: o.label })}>
                  Rename
                </Button>
                <Button {...sm} variant="ghost" icon={<GitMerge size={13} />} disabled={data.options.length < 2} onClick={() => setDialog({ kind: 'merge', o, into: null })}>
                  Merge
                </Button>
                <Button {...sm} variant="ghost" icon={<Trash2 size={13} />} disabled={o.products > 0} title={o.products ? 'In use: merge it instead' : 'Delete'} onClick={() => setDialog({ kind: 'delete', o })}>
                  Delete
                </Button>
              </>
            }
          />
        ))}
        {rows.length > limit && <RecordRow depth={0} tile="+" title={`Show ${Math.min(100, rows.length - limit)} more`} sub={`${n(rows.length - limit)} not shown`} onOpen={() => setLimit((l) => l + 100)} />}
      </ListPanel>

      {merge && (
        <Modal open title="Merging" width={420} onClose={() => merge.finished && setMerge(null)} footer={merge.finished && <Button {...sm} onClick={() => setMerge(null)}>Close</Button>}>
          <ProgressBar value={merge.total ? Math.round((merge.done / merge.total) * 100) : 100} formatValue={() => `${n(merge.done)} of ${n(merge.total)} products`} />
        </Modal>
      )}

      <Modal
        open={!!dialog}
        width={460}
        title={dialog?.kind === 'rename' ? 'Rename entry' : dialog?.kind === 'merge' ? `Merge “${dialog?.o.label}”` : 'Delete entry?'}
        onClose={() => setDialog(null)}
        footer={
          <>
            <Button {...sm} variant="secondary" onClick={() => setDialog(null)}>
              Cancel
            </Button>
            {dialog?.kind === 'rename' && (
              <Button {...sm} disabled={busy || !dialog.label.trim() || dialog.label.trim() === dialog.o.label} onClick={() => run(() => send(api, path(dialog.o.code), 'PUT', { label: dialog.label }), 'Renamed').then((r) => r && (setDialog(null), done()))}>
                Rename
              </Button>
            )}
            {dialog?.kind === 'merge' && (
              <Button
                {...sm}
                disabled={busy || !dialog.into}
                onClick={() =>
                  run(() => send(api, `${path(dialog.o.code)}/merge`, 'POST', { into: dialog.into })).then((s) => {
                    if (!s) return;
                    setDialog(null);
                    setMerge(s);
                  })
                }
              >
                Merge
              </Button>
            )}
            {dialog?.kind === 'delete' && (
              <Button {...sm} variant="danger" disabled={busy} onClick={() => run(() => send(api, path(dialog.o.code), 'DELETE'), 'Deleted').then((r) => r && (setDialog(null), done()))}>
                Delete
              </Button>
            )}
          </>
        }
      >
        {dialog?.kind === 'rename' && (
          <FieldRow label="Name" htmlFor="rename" hint={dialog.o.products ? `${n(dialog.o.products)} products show the new name straight away.` : 'No products use this entry yet.'}>
            <Input id="rename" {...sm} autoFocus value={dialog.label} onChange={(e) => setDialog({ ...dialog, label: e.target.value })} />
          </FieldRow>
        )}
        {dialog?.kind === 'merge' && (
          <FieldRow
            label="Merge into"
            htmlFor="merge-into"
            hint={`${n(dialog.o.products)} products move from “${dialog.o.label}” to ${dialog.into ? `“${byCode.get(dialog.into)?.label}”` : 'the entry you pick'}. Then “${dialog.o.label}” is removed.`}
          >
            <Lookup id="merge-into" list={`merge-${code}`} value={dialog.into} options={choices.filter((c) => c.code !== dialog.o.code)} onChange={(into) => setDialog({ ...dialog, into })} />
          </FieldRow>
        )}
        {dialog?.kind === 'delete' && <ReadValue>{`“${dialog.o.label}” is not used by any product. It will be removed from the list.`}</ReadValue>}
      </Modal>
    </>
  );
}

const ROOT = 'zeus';
const LEVELS = ['Division', 'Class group', 'Category', 'Sub-category'];

/** The category tree as nested folders, the selected node's sheet on the right. */
export function CategoryTree({ api, back, toast, onChanged }) {
  const [{ data, error }, reload] = useFetch(api, 'categories');
  const [selected, setSelected] = React.useState(null);
  const [openKeys, setOpen] = React.useState(() => new Set());
  const [draft, setDraft] = React.useState({ name: '', parent: null, child: '' });
  const [busy, setBusy] = React.useState(false);
  const [confirm, setConfirm] = React.useState(false);
  const model = React.useMemo(() => {
    if (!data) return null;
    const byCode = new Map(data.map((c) => [c.code, c]));
    const kids = new Map();
    for (const c of data) if (c.parent) kids.set(c.parent, [...(kids.get(c.parent) ?? []), c]);
    for (const list of kids.values()) list.sort((a, b) => a.name.localeCompare(b.name));
    const total = new Map();
    const sum = (c) => {
      if (!total.has(c.code)) total.set(c.code, c.products + (kids.get(c.code) ?? []).reduce((a, k) => a + sum(k), 0));
      return total.get(c.code);
    };
    const chain = (code) => {
      const out = [];
      for (let c = byCode.get(code); c && c.code !== ROOT && c.parent; c = byCode.get(c.parent)) out.unshift(c);
      return out;
    };
    const options = data
      .filter((c) => c.code === ROOT || chain(c.code).length)
      .map((c) => ({ code: c.code, label: c.code === ROOT ? 'Top level (Division)' : c.name, secondary: c.code === ROOT ? '' : chain(c.code).slice(0, -1).map((x) => x.name).join(' › ') || 'Division' }));
    return { byCode, kids, sum, chain, options };
  }, [data]);
  React.useEffect(() => {
    const c = model?.byCode.get(selected);
    setDraft({ name: c?.name ?? '', parent: c?.parent ?? null, child: '' });
    if (c) setOpen((s) => new Set([...s, ...model.chain(c.code).map((x) => x.code)]));
  }, [selected, model]);

  if (error) return <Banner tone="danger" title="Couldn't load the categories">{error.message}</Banner>;
  if (!model) return <Spinner />;
  const cat = model.byCode.get(selected);
  const level = cat ? model.chain(cat.code).length : 0;
  const run = async (fn, ok, after) => {
    setBusy(true);
    try {
      const r = await fn();
      toast({ status: 'done', title: ok });
      await reload();
      onChanged();
      after?.(r);
    } catch (e) {
      toast({ status: 'failed', title: "That didn't work", detail: e.message });
    } finally {
      setBusy(false);
    }
  };
  const at = (code) => `categories/${encodeURIComponent(code)}`;
  const toggle = (code) =>
    setOpen((s) => {
      const next = new Set(s);
      next.has(code) ? next.delete(code) : next.add(code);
      return next;
    });
  const rows = (parent, depth) =>
    (model.kids.get(parent) ?? []).map((c) => {
      const children = model.kids.get(c.code);
      if (!children)
        return <RecordRow key={c.code} depth={depth} tile={n(c.products)} title={c.name} sub={`${LEVELS[depth] ?? 'Level ' + (depth + 1)} · ${n(c.products)} products`} selected={selected === c.code} onOpen={() => setSelected(c.code)} />;
      return (
        <React.Fragment key={c.code}>
          <GroupRow
            depth={depth}
            label={c.name}
            eyebrow={LEVELS[depth]}
            count={model.sum(c)}
            open={openKeys.has(c.code)}
            current={selected === c.code}
            onToggle={() => {
              toggle(c.code);
              setSelected(c.code);
            }}
          />
          {openKeys.has(c.code) && rows(c.code, depth + 1)}
        </React.Fragment>
      );
    });

  return (
    <>
      <PageHeader back={back} title="Category tree" sub={`Division › Class group › Category › Sub-category · ${n(data.length - 2)} categories`}>
        <Lookup id="find-category" list="find-category" value={null} options={model.options.filter((o) => o.code !== ROOT)} placeholder="Find a category" onChange={(c) => c && setSelected(c)} />
        <Button {...sm} variant="secondary" icon={<Plus size={14} />} onClick={() => setSelected(ROOT)}>
          New division
        </Button>
      </PageHeader>
      <PageHead sub="Counts include everything filed underneath. Moving a category takes its products with it." />
      <div className="pim-split">
        <ListPanel>{rows(ROOT, 0)}</ListPanel>
        <ListPanel>
          <div className="pim-pane">
            {!cat && <ReadValue>Pick a category to rename, move or add under it.</ReadValue>}
            {cat && selected !== ROOT && (
              <>
                <div className="pim-pane-title">{cat.name}</div>
                <div className="pim-mono">
                  {LEVELS[level - 1] ?? 'Level ' + level} · {model.chain(cat.code).slice(0, -1).map((c) => c.name).join(' › ') || 'top level'}
                </div>
                <FieldRow label="Products">
                  <ReadValue>{`${n(cat.products)} directly · ${n(model.sum(cat))} including below`}</ReadValue>
                </FieldRow>
                <FieldRow label="Name" htmlFor="cat-name">
                  <Input id="cat-name" {...sm} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                </FieldRow>
                <FieldRow label="Sits under" htmlFor="cat-parent">
                  <Lookup id="cat-parent" list="category-parent" value={draft.parent} options={model.options.filter((o) => o.code !== cat.code && !model.chain(o.code).some((c) => c.code === cat.code))} onChange={(parent) => setDraft({ ...draft, parent })} />
                </FieldRow>
                <div className="pim-actions">
                  <Button
                    {...sm}
                    variant="ghost"
                    icon={<Trash2 size={13} />}
                    disabled={busy || model.sum(cat) > 0 || model.kids.has(cat.code)}
                    title={model.kids.has(cat.code) ? 'Has sub-categories' : model.sum(cat) ? 'Products are filed here' : 'Delete'}
                    onClick={() => setConfirm(true)}
                  >
                    Delete
                  </Button>
                  <Button
                    {...sm}
                    disabled={busy || !draft.name.trim() || !draft.parent || (draft.name.trim() === cat.name && draft.parent === cat.parent)}
                    onClick={() => run(() => send(api, at(cat.code), 'PATCH', { name: draft.name, ...(draft.parent !== cat.parent ? { parent: draft.parent } : {}) }), 'Category saved')}
                  >
                    Save
                  </Button>
                </div>
              </>
            )}
            {cat && level < 4 && (
              <FieldRow label={selected === ROOT ? 'New division' : `Add ${LEVELS[level]?.toLowerCase() ?? 'sub-category'}`} htmlFor="cat-child">
                <div className="pim-inline">
                  <Input id="cat-child" {...sm} placeholder="Name" value={draft.child} onChange={(e) => setDraft({ ...draft, child: e.target.value })} />
                  <Button {...sm} variant="secondary" icon={<Plus size={14} />} disabled={busy || !draft.child.trim()} onClick={() => run(() => send(api, 'categories', 'POST', { name: draft.child, parent: cat.code }), 'Category added', (c) => setSelected(c.code))}>
                    Add
                  </Button>
                </div>
              </FieldRow>
            )}
          </div>
        </ListPanel>
      </div>
      <Modal
        open={confirm}
        title="Delete category?"
        width={400}
        onClose={() => setConfirm(false)}
        footer={
          <>
            <Button {...sm} variant="secondary" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <Button {...sm} variant="danger" disabled={busy} onClick={() => (setConfirm(false), run(() => send(api, at(cat.code), 'DELETE'), 'Category deleted', () => setSelected(null)))}>
              Delete
            </Button>
          </>
        }
      >
        <ReadValue>{`“${cat?.name}” has no products and no sub-categories. It will be removed.`}</ReadValue>
      </Modal>
    </>
  );
}
