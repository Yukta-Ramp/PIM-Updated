// Master data: the pick lists (select/multiselect options) and the category tree, with how many products use each entry.
// Writes go to UnoPim; product rewrites for a merge run as a background job the page polls.
import { uno } from './unopim.mjs';

const SCOPES = ['common', 'channel_specific', 'locale_specific', 'channel_locale_specific'];

/** Every [path, value] a product holds for one attribute, whatever its channel/locale scope. */
export function valuePaths(values, code) {
  const out = [];
  const walk = (node, path, depth) => {
    if (!node || typeof node !== 'object') return;
    if (depth === 0) {
      if (code in node) out.push([[...path, code], node[code]]);
      return;
    }
    for (const [k, v] of Object.entries(node)) walk(v, [...path, k], depth - 1);
  };
  const depth = { common: 0, channel_specific: 1, locale_specific: 1, channel_locale_specific: 2 };
  for (const s of SCOPES) walk(values?.[s], [s], depth[s]);
  return out;
}

const codesIn = (v) => (Array.isArray(v) ? v : v == null || v === '' ? [] : String(v).split(','));

/** code -> Map(optionCode -> product count) for the given attributes, in one pass over the catalogue. */
export function optionUsage(products, attrCodes) {
  const usage = new Map(attrCodes.map((c) => [c, new Map()]));
  for (const p of products)
    for (const code of attrCodes) {
      const seen = new Set(valuePaths(p.values, code).flatMap(([, v]) => codesIn(v)));
      const m = usage.get(code);
      for (const o of seen) m.set(o, (m.get(o) ?? 0) + 1);
    }
  return usage;
}

/** category code -> products filed directly under it. */
export function categoryUsage(products) {
  const m = new Map();
  for (const p of products) for (const c of p.values?.categories ?? []) m.set(c, (m.get(c) ?? 0) + 1);
  return m;
}

export const slugCode = (label, prefix = 'm') =>
  `${prefix}_${String(label).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40) || 'item'}_${Math.random().toString(16).slice(2, 8)}`;

/** Replaces option `from` with `to` in one product's values; returns the patch values or null when untouched. */
export function swapOption(values, code, from, to) {
  let patch = null;
  for (const [path, v] of valuePaths(values, code)) {
    const list = codesIn(v);
    if (!list.includes(from)) continue;
    const next = Array.isArray(v) ? [...new Set(list.map((c) => (c === from ? to : c)))] : to;
    patch ??= {};
    let node = patch;
    for (const k of path.slice(0, -1)) node = node[k] ??= {};
    node[path.at(-1)] = next;
  }
  return patch;
}

const jobs = new Map();
export const job = (id) => jobs.get(id) ?? null;

/** Starts a background job over `items`, `parallel` at a time; the page polls job(id) for progress. */
export function startJob(items, work, parallel = 4) {
  const id = Math.random().toString(36).slice(2, 10);
  const state = { id, total: items.length, done: 0, failed: [], finished: false };
  jobs.set(id, state);
  const queue = [...items];
  Promise.all(
    Array.from({ length: parallel }, async () => {
      while (queue.length) {
        const item = queue.shift();
        try {
          await work(item);
        } catch (e) {
          state.failed.push({ item: item.sku ?? String(item), error: e.message });
        }
        state.done++;
      }
    }),
  ).then(async () => {
    try {
      await state.after?.();
    } catch (e) {
      state.failed.push({ item: 'finish', error: e.message });
    }
    state.finished = true;
  });
  return state;
}

export const optionsApi = {
  create: (code, option) => uno(`attributes/${encodeURIComponent(code)}/options`, { method: 'POST', body: JSON.stringify([option]) }),
  update: (code, option) => uno(`attributes/${encodeURIComponent(code)}/options`, { method: 'PUT', body: JSON.stringify([option]) }),
  remove: (code, option) => uno(`attributes/${encodeURIComponent(code)}/options/${encodeURIComponent(option)}`, { method: 'DELETE' }),
};

export const categoriesApi = {
  create: (body) => uno('categories', { method: 'POST', body: JSON.stringify(body) }),
  patch: (code, body) => uno(`categories/${encodeURIComponent(code)}`, { method: 'PATCH', body: JSON.stringify(body) }),
  remove: (code) => uno(`categories/${encodeURIComponent(code)}`, { method: 'DELETE' }),
};
