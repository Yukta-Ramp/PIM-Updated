// Client-side view evaluation (grid-design §3.3, §3.4, §6): one evaluator serves the grid and the
// sidebar counts. Plain JS so node can self-check it (filter.check.mjs).

/** Mirrors the DS FilterControl's filterFamily (that one is JSX; node can't import it here). */
export const familyOf = (type) => {
  if (type === 'select' || type === 'multiselect') return 'select';
  if (type === 'boolean') return 'boolean';
  if (type === 'number' || type === 'price') return 'number';
  if (type === 'date' || type === 'datetime') return 'date';
  return 'text';
};

const DAY = 86400000;
const isEmpty = (v) => v == null || v === '' || (Array.isArray(v) && v.length === 0);
const fold = (v) => String(v ?? '').toLowerCase();
/** Multiselect cells arrive as "A, B" display strings. */
const listOf = (v) => (Array.isArray(v) ? v : isEmpty(v) ? [] : String(v).split(', '));
const numberOf = (v) => {
  if (typeof v === 'number') return v;
  const m = /-?\d+(?:\.\d+)?/.exec(String(v ?? '').replace(/,/g, ''));
  return m ? Number(m[0]) : NaN;
};
const dayOf = (v) => {
  const t = typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? Date.parse(`${v}T00:00:00`) : Date.parse(v);
  if (Number.isNaN(t)) return NaN;
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};
const boolOf = (v) => (v === true || v === 'Yes' || v === 'true' ? true : v === false || v === 'No' || v === 'false' ? false : null);

function test(c, v, type, now) {
  if (c.cmp === 'empty') return isEmpty(v);
  if (c.cmp === 'not_empty') return !isEmpty(v);
  const family = familyOf(type);
  if (family === 'boolean') return boolOf(v) === (c.value ?? null);
  if (family === 'select' || c.cmp === 'in' || c.cmp === 'not_in') {
    const want = new Set(listOf(c.value).map(fold));
    const any = (family === 'select' ? listOf(v) : [v]).some((x) => want.has(fold(x)));
    if (c.cmp === 'in') return any;
    if (c.cmp === 'not_in') return !any;
  }
  if (family === 'number') {
    const n = numberOf(v);
    const [lo, hi] = Array.isArray(c.value) ? c.value.map(Number) : [Number(c.value)];
    if (Number.isNaN(n)) return false;
    switch (c.cmp) {
      case 'eq': return n === lo;
      case 'neq': return n !== lo;
      case 'gt': return n > lo;
      case 'gte': return n >= lo;
      case 'lt': return n < lo;
      case 'lte': return n <= lo;
      case 'between': return n >= Math.min(lo, hi) && n <= Math.max(lo, hi);
    }
  }
  if (family === 'date') {
    const d = dayOf(v);
    if (Number.isNaN(d)) return false;
    const today = dayOf(new Date(now).toISOString());
    if (c.cmp === 'last_days') return d >= today - (Number(c.value) - 1) * DAY && d <= today;
    const [lo, hi] = Array.isArray(c.value) ? c.value.map(dayOf) : [dayOf(c.value)];
    switch (c.cmp) {
      case 'on': return d === lo;
      case 'before': return d < lo;
      case 'after': return d > lo;
      case 'between': return d >= Math.min(lo, hi) && d <= Math.max(lo, hi);
    }
  }
  const s = fold(Array.isArray(v) ? v.join(', ') : v);
  const q = fold(c.value);
  switch (c.cmp) {
    case 'contains': return s.includes(q);
    case 'not_contains': return !s.includes(q);
    case 'eq': return s === q;
    case 'neq': return s !== q;
    case 'starts': return s.startsWith(q);
  }
  return true;
}

/** Whether `row` passes the filter tree. `get(row, code)` reads a value; `typeOf(code)` its type. */
export function evaluateFilter(tree, row, get, typeOf, now = Date.now()) {
  if (!tree?.items?.length) return true;
  const pass = (item) => (Array.isArray(item.items) ? evaluateFilter(item, row, get, typeOf, now) : test(item, get(row, item.code), typeOf(item.code), now));
  return tree.op === 'or' ? tree.items.some(pass) : tree.items.every(pass);
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

/** A comparator for one sort level by type; empties always sort last, whatever the direction. */
function comparer({ code, dir }, get, field) {
  const sign = dir === 'desc' ? -1 : 1;
  const family = familyOf(field?.type);
  const order = new Map((field?.options ?? []).map((o, i) => [fold(o.label), i]));
  const key = (v) => {
    if (isEmpty(v)) return null;
    if (family === 'number') return numberOf(v);
    if (family === 'date') return Date.parse(v);
    if (family === 'boolean') return boolOf(v) === null ? null : Number(boolOf(v));
    return v;
  };
  const cmp = (a, b) => {
    if (typeof a === 'number' && typeof b === 'number') return a - b;
    if (family === 'select' && order.size) {
      const ia = order.get(fold(a)) ?? order.size;
      const ib = order.get(fold(b)) ?? order.size;
      if (ia !== ib) return ia - ib;
    }
    return collator.compare(String(a), String(b));
  };
  return (ra, rb) => {
    const a = key(get(ra, code));
    const b = key(get(rb, code));
    const ea = a == null || Number.isNaN(a);
    const eb = b == null || Number.isNaN(b);
    if (ea || eb) return ea === eb ? 0 : ea ? 1 : -1;
    return sign * cmp(a, b);
  };
}

/** A sorted copy of `rows` by up to two levels (stable). `fieldOf(code)` gives type and options. */
export function sortRows(rows, sort, get, fieldOf) {
  if (!sort?.length) return rows;
  const levels = sort.map((s) => comparer(s, get, fieldOf(s.code)));
  return rows
    .map((row, i) => [row, i])
    .sort(([a, i], [b, j]) => {
      for (const level of levels) {
        const d = level(a, b);
        if (d) return d;
      }
      return i - j;
    })
    .map(([row]) => row);
}

/** Distinct values of a column with counts, in option order then A→Z: the select checklist. */
export function valueCounts(rows, get, code, field) {
  const counts = new Map();
  for (const row of rows) for (const v of familyOf(field?.type) === 'select' ? listOf(get(row, code)) : [get(row, code)]) if (!isEmpty(v)) counts.set(String(v), (counts.get(String(v)) ?? 0) + 1);
  const order = new Map((field?.options ?? []).map((o, i) => [fold(o.label), i]));
  return [...counts]
    .sort(([a], [b]) => (order.get(fold(a)) ?? order.size) - (order.get(fold(b)) ?? order.size) || collator.compare(a, b))
    .map(([value, count]) => ({ value, label: value, count }));
}
