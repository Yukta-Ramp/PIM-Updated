// The current view's spec, its unsaved draft (sessionStorage) and the save actions (grid-design §3.1).
import React from 'react';
import { SYSTEM_BY_ID, SYSTEM_VIEWS } from './views.js';

const SPEC_KEYS = ['columns', 'frozen', 'sort', 'filter', 'groupBy', 'density', 'pageSize'];
const draftKey = (id) => `pim.view.${id}.draft`;
const LAST = 'pim.view.last';
const specOf = (v) => Object.fromEntries(SPEC_KEYS.map((k) => [k, v[k]]));
const same = (a, b) => JSON.stringify(specOf(a)) === JSON.stringify(specOf(b));

const store = (s, fn) => {
  try {
    return fn(s);
  } catch {
    return null; // storage off: drafts and the last view are conveniences
  }
};
const readDraft = (id) => store(sessionStorage, (s) => JSON.parse(s.getItem(draftKey(id)) ?? 'null'));
const writeDraft = (id, spec) => store(sessionStorage, (s) => (spec ? s.setItem(draftKey(id), JSON.stringify(spec)) : s.removeItem(draftKey(id))));
const readLast = () => store(localStorage, (s) => s.getItem(LAST));
const COUNTS = 'pim.view.counts';
const readCounts = () => store(localStorage, (s) => JSON.parse(s.getItem(COUNTS) ?? '{}')) ?? {};
/** Remembers a view's row count from its last load, for the switcher (§3.1). */
export const rememberCount = (id, n) => store(localStorage, (s) => s.setItem(COUNTS, JSON.stringify({ ...readCounts(), [id]: n })));

/** `routeId` is the view the address names (null = the default, then the last opened, then All). */
export function useView({ api, routeId, navigate }) {
  const [state, setState] = React.useState({ saved: [], defaultViewId: null, loaded: false, error: null });
  const [, redraw] = React.useReducer((n) => n + 1, 0);
  const reload = React.useCallback(
    () =>
      api('views').then(
        (r) => setState({ saved: r.views, defaultViewId: r.defaultViewId, loaded: true, error: null }),
        (error) => setState((s) => ({ ...s, loaded: true, error })),
      ),
    [api],
  );
  React.useEffect(() => {
    reload();
  }, [reload]);

  const byId = new Map([...SYSTEM_VIEWS, ...state.saved].map((v) => [v.id, v]));
  const wanted = routeId ?? state.defaultViewId ?? readLast() ?? 'sys:all';
  const id = byId.has(wanted) ? wanted : 'sys:all';
  const base = byId.get(id);
  const draft = readDraft(id);
  const spec = draft ? { ...base, ...draft } : base;

  React.useEffect(() => {
    if (state.loaded) store(localStorage, (s) => s.setItem(LAST, id));
  }, [id, state.loaded]);

  const setSpec = (next) => {
    writeDraft(id, same(next, base) ? null : specOf(next));
    redraw();
  };
  const replace = (v) => setState((s) => ({ ...s, saved: s.saved.some((x) => x.id === v.id) ? s.saved.map((x) => (x.id === v.id ? v : x)) : [...s.saved, v] }));
  const setDefault = async (viewId) => {
    const r = await api('me/default-view', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ viewId }) });
    setState((s) => ({ ...s, defaultViewId: r.defaultViewId }));
  };
  const send = (path, method, body) => api(path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

  return {
    loaded: state.loaded,
    error: state.error,
    id,
    base,
    spec,
    modified: !!draft,
    canSave: base.scope !== 'system',
    counts: readCounts(),
    views: [...SYSTEM_VIEWS, ...state.saved],
    drafts: new Set([...byId.keys()].filter((k) => readDraft(k))),
    defaultViewId: state.defaultViewId,
    update: (fn) => setSpec(fn(spec)),
    reset: () => setSpec(base),
    async save() {
      const v = await send(`views/${encodeURIComponent(id)}`, 'PUT', { ...specOf(spec), name: base.name, version: base.version });
      writeDraft(id, null);
      replace(v);
    },
    async saveAs({ name, scope, makeDefault }) {
      const v = await send('views', 'POST', { ...specOf(spec), name, scope });
      writeDraft(id, null);
      replace(v);
      if (makeDefault) await setDefault(v.id);
      navigate(v.id);
    },
    async rename(viewId, name, scope) {
      const v = byId.get(viewId);
      replace(await send(`views/${encodeURIComponent(viewId)}`, 'PUT', { ...specOf(v), name, scope: scope ?? v.scope, version: v.version }));
    },
    /** Share a personal view, or make a shared one personal again. */
    async share(viewId) {
      const v = byId.get(viewId);
      replace(await send(`views/${encodeURIComponent(viewId)}`, 'PUT', { ...specOf(v), name: v.name, scope: v.scope === 'shared' ? 'personal' : 'shared', version: v.version }));
    },
    async duplicate(viewId) {
      const v = byId.get(viewId);
      const copy = await send('views', 'POST', { ...specOf(v), name: `${v.name} copy` });
      replace(copy);
      navigate(copy.id);
    },
    async remove(viewId) {
      const r = await api(`views/${encodeURIComponent(viewId)}`, { method: 'DELETE' });
      writeDraft(viewId, null);
      setState((s) => ({ ...s, saved: s.saved.filter((x) => x.id !== viewId), defaultViewId: r.defaultViewId }));
      if (viewId === id) navigate('sys:all');
    },
    setDefault,
    reload,
    isSystem: (viewId) => SYSTEM_BY_ID.has(viewId),
  };
}
