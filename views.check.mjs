import assert from 'node:assert/strict';
import { cellOf } from './views.mjs';
const pt = (s) => s.replace(/<[^>]+>/g, '');
const L = new Map([['a', 'Alpha'], ['b', 'Beta']]);
assert.equal(cellOf({ type: 'select' }, 'a', L, pt), 'Alpha');
assert.equal(cellOf({ type: 'multiselect' }, 'a,b', L, pt), 'Alpha, Beta');
assert.equal(cellOf({ type: 'multiselect' }, ['b'], L, pt), 'Beta');
assert.equal(cellOf({ type: 'boolean' }, 'true', L, pt), 'Yes');
assert.equal(cellOf({ type: 'boolean' }, false, L, pt), 'No');
assert.equal(cellOf({ type: 'textarea' }, '<p>Hi</p>', L, pt), 'Hi');
assert.equal(cellOf({ type: 'price' }, [{ currency: 'GBP', amount: '1.20' }], L, pt), 'GBP 1.20');
assert.equal(cellOf({ type: 'text' }, '', L, pt), null);
console.log('views ok');

// §6 views: shape validation, optimistic version (409), default view.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { viewStore, cleanView } from './views.mjs';

const dir = mkdtempSync(join(tmpdir(), 'pim-views-'));
const s = viewStore(join(dir, 'views.json'));
const status = (fn) => {
  try {
    fn();
    return 200;
  } catch (e) {
    return e.status;
  }
};
const spec = { name: 'Mine', columns: [{ code: 'sku', width: 140 }, { code: 'brand' }], sort: [{ code: 'sku', dir: 'desc' }, { code: 'brand' }, { code: 'x' }], filter: { op: 'and', items: [{ code: 'zeus_status', cmp: 'in', value: ['Draft'] }] }, pageSize: 250, density: 'dense', frozen: 9 };
const v = s.write('POST', undefined, spec);
assert.equal(v.version, 1);
assert.equal(v.scope, 'personal');
assert.equal(cleanView({ ...spec, scope: 'shared' }).scope, 'shared');
assert.equal(cleanView({ ...spec, scope: 'org' }).scope, 'personal');
assert.equal(v.entity, 'product');
assert.equal(v.sort.length, 2);
assert.equal(v.sort[1].dir, 'asc');
assert.equal(v.frozen, 2);
assert.equal(v.pageSize, 250);
assert.equal(v.density, 'dense');
assert.equal(cleanView({ ...spec, pageSize: 7 }).pageSize, 100);
assert.equal(status(() => cleanView({ ...spec, name: ' ' })), 422);
assert.equal(status(() => cleanView({ ...spec, columns: [] })), 422);
assert.equal(status(() => cleanView({ ...spec, columns: [{ code: 'a' }, { code: 'a' }] })), 422);
assert.equal(status(() => cleanView({ ...spec, columns: [{ code: 'a', width: 5 }] })), 422);
assert.equal(status(() => cleanView({ ...spec, filter: { op: 'and', items: [{ code: 'a', cmp: 'drop' }] } })), 422);
assert.equal(status(() => cleanView({ ...spec, filter: { op: 'and', items: [{ code: 'a', cmp: 'eq', value: { $x: 1 } }] } })), 422);
assert.equal(status(() => cleanView({ ...spec, filter: { op: 'and', items: [{ op: 'or', items: [{ op: 'and', items: [{ op: 'or', items: [] }] }] }] } })), 422);
assert.deepEqual(cleanView({ ...spec, filter: null }).filter, { op: 'and', items: [] });

const renamed = s.write('PUT', v.id, { ...v, name: 'Renamed' });
assert.equal(renamed.version, 2);
assert.equal(renamed.name, 'Renamed');
assert.equal(status(() => s.write('PUT', v.id, { ...v, name: 'Stale' })), 409);
const shared = s.write('PUT', v.id, { ...renamed, scope: 'shared' });
assert.equal(shared.scope, 'shared');
assert.equal(shared.version, 3);
assert.equal(s.write('GET').views[0].name, 'Renamed');

assert.equal(s.setDefault(v.id).defaultViewId, v.id);
assert.equal(s.setDefault('sys:drafts').defaultViewId, 'sys:drafts');
assert.equal(status(() => s.setDefault('nope')), 422);
s.setDefault(v.id);
assert.equal(s.write('DELETE', v.id).defaultViewId, null);
assert.equal(status(() => s.write('DELETE', v.id)), 404);
assert.equal(viewStore(join(dir, 'views.json')).write('GET').views.length, 0);
rmSync(dir, { recursive: true });
console.log('views §6 ok');
