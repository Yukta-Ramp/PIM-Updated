// System views (code, not DB — grid-design §3.1) and how a product-list row reads a field.
import { evaluateFilter } from './filter.js';

const SYS_COLUMNS = [
  { code: 'sku', width: 150 },
  { code: 'description', width: 300 },
  { code: 'division', width: 140 },
  { code: 'classgroup', width: 150 },
  { code: 'category', width: 170 },
  { code: 'salesperson', width: 140 },
  { code: 'supplieraccount', width: 180 },
  { code: 'zeus_status', width: 140 },
  { code: 'checks', width: 110 },
  { code: 'updated_at', width: 100 },
];

const system = (id, name, sub, items) => ({
  id,
  entity: 'product',
  name,
  sub,
  scope: 'system',
  columns: SYS_COLUMNS,
  frozen: 1,
  sort: [],
  filter: { op: 'and', items },
  groupBy: null,
  density: 'default',
  pageSize: 100,
});

export const SYSTEM_VIEWS = [
  system('sys:all', 'All products', 'Every active Zeus product', []),
  system('sys:drafts', 'Drafts', 'Supplier registration started, not submitted', [{ code: 'zeus_status', cmp: 'in', value: ['Draft'] }]),
  system('sys:submitted', 'Submitted', 'Waiting for buyer and QA review', [{ code: 'zeus_status', cmp: 'in', value: ['Submitted'] }]),
  system('sys:attention', 'Needs attention', 'Products with checks to fix', [{ code: 'checks', cmp: 'in', value: ['To fix'] }]),
];
export const SYSTEM_BY_ID = new Map(SYSTEM_VIEWS.map((v) => [v.id, v]));

/** Sidebar screens that open a system view. */
export const ROUTE_VIEWS = { products: 'sys:all', drafts: 'sys:drafts', submitted: 'sys:submitted', attention: 'sys:attention' };
export const routeOfView = (id) => Object.entries(ROUTE_VIEWS).find(([r, v]) => v === id && r !== 'products')?.[0] ?? `products/${encodeURIComponent(id)}`;

export const checksOf = (p) => (p.blocks > 0 ? 'To fix' : p.warns > 0 ? 'Tips' : 'Ready');

/** The fields every list row already carries (server rowOf); anything else is fetched per code. */
const CORE = {
  sku: (p) => p.sku,
  updated_at: (p) => p.updated_at,
  checks: checksOf,
};
for (const c of ['description', 'division', 'classgroup', 'category', 'salesperson', 'supplieraccount', 'zeus_status']) CORE[c] = (p) => p.zeus?.[c] ?? null;
export const isCore = (code) => code in CORE;
export const coreValue = (p, code) => CORE[code]?.(p);

const CORE_TYPES = { zeus_status: 'select', checks: 'select', updated_at: 'date' };

/** Sidebar counts: the system views' filters over the core fields, the same evaluator as the grid. */
export const countOf = (products, id) => {
  const v = SYSTEM_BY_ID.get(id);
  return products.filter((p) => evaluateFilter(v.filter, p, coreValue, (c) => CORE_TYPES[c] ?? 'text')).length;
};
