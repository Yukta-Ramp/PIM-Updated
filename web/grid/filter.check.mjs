import assert from 'node:assert/strict';
import { evaluateFilter, sortRows, valueCounts } from './filter.js';

const TYPES = { sku: 'text', stage: 'select', tags: 'multiselect', ok: 'boolean', price: 'price', updated: 'date', n: 'number' };
const typeOf = (c) => TYPES[c];
const get = (r, c) => r[c];
const NOW = Date.parse('2026-11-04T12:00:00');
const rows = [
  { sku: 'A10', stage: 'Draft', tags: 'Red, Blue', ok: 'Yes', price: 'GBP 1.20', updated: '2026-11-03T09:00:00Z', n: 5 },
  { sku: 'a2', stage: 'Submitted', tags: 'Blue', ok: 'No', price: 'GBP 12', updated: '2026-09-01T09:00:00Z', n: 1 },
  { sku: 'B1', stage: null, tags: null, ok: null, price: null, updated: null, n: null },
];
const match = (tree) => rows.filter((r) => evaluateFilter(tree, r, get, typeOf, NOW)).map((r) => r.sku);
const one = (c) => match({ op: 'and', items: [c] });

assert.deepEqual(match({ op: 'and', items: [] }), ['A10', 'a2', 'B1']);
assert.deepEqual(one({ code: 'sku', cmp: 'contains', value: 'a' }), ['A10', 'a2']);
assert.deepEqual(one({ code: 'sku', cmp: 'not_contains', value: 'a' }), ['B1']);
assert.deepEqual(one({ code: 'sku', cmp: 'eq', value: 'b1' }), ['B1']);
assert.deepEqual(one({ code: 'sku', cmp: 'starts', value: 'a1' }), ['A10']);
assert.deepEqual(one({ code: 'stage', cmp: 'in', value: ['draft'] }), ['A10']);
assert.deepEqual(one({ code: 'stage', cmp: 'not_in', value: ['Draft'] }), ['a2', 'B1']);
assert.deepEqual(one({ code: 'stage', cmp: 'empty' }), ['B1']);
assert.deepEqual(one({ code: 'stage', cmp: 'not_empty' }), ['A10', 'a2']);
assert.deepEqual(one({ code: 'tags', cmp: 'in', value: ['Red'] }), ['A10']);
assert.deepEqual(one({ code: 'sku', cmp: 'in', value: ['a2', 'B1'] }), ['a2', 'B1'], 'a list of stock codes (the failed-items filter)');
assert.deepEqual(one({ code: 'tags', cmp: 'in', value: ['Blue'] }), ['A10', 'a2']);
assert.deepEqual(one({ code: 'ok', cmp: 'is', value: true }), ['A10']);
assert.deepEqual(one({ code: 'ok', cmp: 'is', value: false }), ['a2']);
assert.deepEqual(one({ code: 'ok', cmp: 'is', value: null }), ['B1']);
assert.deepEqual(one({ code: 'price', cmp: 'gt', value: '2' }), ['a2']);
assert.deepEqual(one({ code: 'price', cmp: 'between', value: ['1', '2'] }), ['A10']);
assert.deepEqual(one({ code: 'n', cmp: 'lte', value: 1 }), ['a2']);
assert.deepEqual(one({ code: 'updated', cmp: 'last_days', value: 7 }), ['A10']);
assert.deepEqual(one({ code: 'updated', cmp: 'before', value: '2026-10-01' }), ['a2']);
assert.deepEqual(one({ code: 'updated', cmp: 'between', value: ['2026-08-01', '2026-09-30'] }), ['a2']);
assert.deepEqual(one({ code: 'updated', cmp: 'on', value: '2026-11-03' }), ['A10']);
assert.deepEqual(match({ op: 'or', items: [{ code: 'sku', cmp: 'eq', value: 'B1' }, { code: 'stage', cmp: 'in', value: ['Draft'] }] }), ['A10', 'B1']);
assert.deepEqual(match({ op: 'and', items: [{ code: 'tags', cmp: 'in', value: ['Blue'] }, { op: 'or', items: [{ code: 'ok', cmp: 'is', value: false }, { code: 'n', cmp: 'gt', value: 4 }] }] }), ['A10', 'a2']);

const fields = { stage: { type: 'select', options: [{ label: 'Submitted' }, { label: 'Draft' }] } };
const fieldOf = (c) => fields[c] ?? { type: TYPES[c] };
const order = (sort) => sortRows(rows, sort, get, fieldOf).map((r) => r.sku);
assert.deepEqual(order([{ code: 'sku', dir: 'asc' }]), ['a2', 'A10', 'B1'], 'locale-aware, numeric');
assert.deepEqual(order([{ code: 'sku', dir: 'desc' }]), ['B1', 'A10', 'a2']);
assert.deepEqual(order([{ code: 'stage', dir: 'asc' }]), ['a2', 'A10', 'B1'], 'option order, empties last');
assert.deepEqual(order([{ code: 'stage', dir: 'desc' }]), ['A10', 'a2', 'B1'], 'empties last even descending');
assert.deepEqual(order([{ code: 'price', dir: 'desc' }]), ['a2', 'A10', 'B1']);
assert.deepEqual(order([{ code: 'updated', dir: 'asc' }]), ['a2', 'A10', 'B1']);
assert.deepEqual(order([{ code: 'ok', dir: 'asc' }]), ['a2', 'A10', 'B1'], 'false < true');
const two = [{ k: 'x', n: 2 }, { k: 'y', n: 1 }, { k: 'x', n: 1 }];
assert.deepEqual(sortRows(two, [{ code: 'k', dir: 'asc' }, { code: 'n', dir: 'desc' }], get, (c) => ({ type: c === 'n' ? 'number' : 'text' })).map((r) => `${r.k}${r.n}`), ['x2', 'x1', 'y1'], 'two levels');
assert.equal(sortRows(rows, [], get, fieldOf), rows);

assert.deepEqual(valueCounts(rows, get, 'stage', fields.stage), [
  { value: 'Submitted', label: 'Submitted', count: 1 },
  { value: 'Draft', label: 'Draft', count: 1 },
]);
assert.deepEqual(valueCounts(rows, get, 'tags', { type: 'multiselect' }).map((o) => `${o.value}:${o.count}`), ['Blue:2', 'Red:1']);
console.log('filter ok');
