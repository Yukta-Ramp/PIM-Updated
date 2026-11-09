// Saved list views (grid-design §6; personal and shared, single-user prototype so no owner checks) and per-field list cells.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

const bad = (status, message) => Object.assign(new Error(message), { status });

const CMPS = new Set(['contains', 'not_contains', 'eq', 'neq', 'starts', 'empty', 'not_empty', 'in', 'not_in', 'is', 'gt', 'gte', 'lt', 'lte', 'between', 'on', 'before', 'after', 'last_days']);
const PAGE_SIZES = new Set([50, 100, 250]);
const MAX_SORT = 2;
const MAX_DEPTH = 3;
const SCALAR = (v) => v === null || ['string', 'number', 'boolean'].includes(typeof v);
const code = (c, what) => {
  if (typeof c !== 'string' || !c.trim() || c.length > 100) throw bad(422, `${what} needs a field code.`);
  return c.trim();
};

function cleanTree(t, depth = 1) {
  if (t == null) return { op: 'and', items: [] };
  if (typeof t !== 'object' || !Array.isArray(t.items)) throw bad(422, 'A filter is { op, items }.');
  if (depth > MAX_DEPTH) throw bad(422, 'Filters nest at most three levels.');
  return {
    op: t.op === 'or' ? 'or' : 'and',
    items: t.items.map((c) => {
      if (Array.isArray(c?.items)) return cleanTree(c, depth + 1);
      if (!CMPS.has(c?.cmp)) throw bad(422, `Unknown filter operator "${c?.cmp}".`);
      const value = c.value ?? null;
      if (!(SCALAR(value) || (Array.isArray(value) && value.length <= 1000 && value.every(SCALAR)))) throw bad(422, 'A filter value is a string, number, boolean or a list of them.');
      return { code: code(c.code, 'A filter'), cmp: c.cmp, value };
    }),
  };
}

/** The §6 spec from a request body; throws 422 on anything it can't keep. */
export function cleanView(b) {
  const name = String(b.name ?? '').trim();
  if (!name) throw bad(422, 'A view needs a name.');
  if (name.length > 120) throw bad(422, 'A view name is at most 120 characters.');
  if (!Array.isArray(b.columns) || !b.columns.length) throw bad(422, 'A view needs at least one column.');
  const columns = b.columns.map((c) => {
    const w = c.width == null ? null : Math.round(Number(c.width));
    if (w != null && !(w >= 40 && w <= 2000)) throw bad(422, 'A column width is 40–2000.');
    return { code: code(c.code, 'A column'), ...(w ? { width: w } : {}) };
  });
  if (new Set(columns.map((c) => c.code)).size !== columns.length) throw bad(422, 'A column is listed twice.');
  const sort = (Array.isArray(b.sort) ? b.sort : []).slice(0, MAX_SORT).map((s) => ({ code: code(s.code, 'A sort'), dir: s.dir === 'desc' ? 'desc' : 'asc' }));
  const frozen = Math.min(columns.length, Math.max(1, Math.round(Number(b.frozen) || 1)));
  return {
    entity: 'product',
    name,
    scope: b.scope === 'shared' ? 'shared' : 'personal',
    columns,
    frozen,
    sort,
    filter: cleanTree(b.filter),
    groupBy: typeof b.groupBy === 'string' && b.groupBy ? b.groupBy : null,
    density: b.density === 'dense' ? 'dense' : 'default',
    pageSize: PAGE_SIZES.has(Number(b.pageSize)) ? Number(b.pageSize) : 100,
  };
}

/** A file-backed store: { views, defaultViewId }. Single user, no auth (prototype). */
export function viewStore(file) {
  const raw = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  // shortcut: the pre-§6 file was a bare array of old-shape views; they are dropped, not migrated.
  let state = Array.isArray(raw) ? { views: [], defaultViewId: null } : { views: raw.views ?? [], defaultViewId: raw.defaultViewId ?? null };
  const save = () => writeFileSync(file, JSON.stringify(state, null, 2));
  const find = (id) => {
    const at = state.views.findIndex((v) => v.id === id);
    if (at < 0) throw bad(404, 'No such view');
    return at;
  };
  return {
    write(method, id, body = {}) {
      if (method === 'GET' && !id) return state;
      if (method === 'GET') return state.views[find(id)];
      if (method === 'POST' && !id) {
        const now = new Date().toISOString();
        const v = { id: `vw_${randomUUID().slice(0, 8)}`, ...cleanView(body), ownerId: 'me', version: 1, createdAt: now, updatedAt: now };
        state.views.push(v);
        save();
        return v;
      }
      if (!id) throw bad(405, 'Not allowed');
      const at = find(id);
      if (method === 'PUT') {
        const prev = state.views[at];
        if (Number(body.version) !== prev.version) throw Object.assign(bad(409, 'This view changed since you opened it.'), { detail: { current: prev } });
        const v = { ...prev, ...cleanView({ ...prev, ...body }), version: prev.version + 1, updatedAt: new Date().toISOString() };
        state.views[at] = v;
        save();
        return v;
      }
      if (method === 'DELETE') {
        state.views.splice(at, 1);
        if (state.defaultViewId === id) state.defaultViewId = null;
        save();
        return { ok: true, defaultViewId: state.defaultViewId };
      }
      throw bad(405, 'Not allowed');
    },
    setDefault(viewId) {
      if (viewId != null && !(typeof viewId === 'string' && (viewId.startsWith('sys:') || state.views.some((v) => v.id === viewId)))) throw bad(422, 'No such view');
      state = { ...state, defaultViewId: viewId ?? null };
      save();
      return { defaultViewId: state.defaultViewId };
    },
  };
}

const store = viewStore(new URL('./views.json', import.meta.url));
export const viewsWrite = (method, id, body) => store.write(method, id, body);
export const setDefaultView = (viewId) => store.setDefault(viewId);

/** One display string per product for a field, so any attribute can be a list column. */
export function cellOf(attr, raw, labels, plainText) {
  if (raw == null || raw === '') return null;
  switch (attr.type) {
    case 'select':
      return labels?.get(raw) ?? raw;
    case 'multiselect':
      return (Array.isArray(raw) ? raw : String(raw).split(',')).map((c) => labels?.get(c) ?? c).join(', ');
    case 'boolean':
      return raw === true || raw === 'true' || raw === 1 || raw === '1' ? 'Yes' : 'No';
    case 'textarea':
      return plainText(String(raw)).slice(0, 160);
    case 'price':
      return Array.isArray(raw) ? raw.map((p) => `${p.currency ?? ''} ${p.amount ?? ''}`.trim()).join(', ') : typeof raw === 'object' ? Object.entries(raw).map(([c, a]) => `${c} ${a}`).join(', ') : String(raw);
    default:
      return typeof raw === 'object' ? JSON.stringify(raw) : String(raw);
  }
}
