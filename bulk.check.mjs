// Self-check for bulk edit, stage moves and export. Writes go to a mocked writer: nothing touches UnoPim.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { job, startJob } from './master.mjs';
import { allowedMoves } from './web/zeus.js';
import { cleanBulkValue, exportName, planBulk, planStage, runPlan, toCsv, toXlsx, valuesFor } from './bulk.mjs';

const status = (fn) => {
  try {
    fn();
    return 200;
  } catch (e) {
    return e.status;
  }
};

// allowed transitions: one on, one back, never back out of ERP Upload; no stage → Draft
assert.deepEqual(allowedMoves(null), ['draft']);
assert.deepEqual(allowedMoves('draft'), ['submitted']);
assert.deepEqual(allowedMoves('submitted'), ['draft', 'buyer_reviewing']);
assert.deepEqual(allowedMoves('erp_upload'), []);

// values
const text = { code: 'zeus_brand', type: 'text' };
const sel = { code: 'brand', type: 'select' };
const multi = { code: 'tags', type: 'multiselect' };
const opts = new Set(['a', 'b']);
assert.equal(cleanBulkValue(text, 'Agora', opts), 'Agora');
assert.equal(cleanBulkValue(text, '', opts), null);
assert.equal(cleanBulkValue(sel, 'a', opts), 'a');
assert.equal(status(() => cleanBulkValue(sel, 'zz', opts)), 422);
assert.equal(cleanBulkValue(multi, ['a', 'b'], opts), 'a,b');
assert.equal(cleanBulkValue({ code: 'x', type: 'boolean' }, false, opts), false);
assert.equal(status(() => cleanBulkValue({ code: 'x', type: 'boolean' }, 'yes', opts)), 422);
assert.equal(status(() => cleanBulkValue({ code: 'd', type: 'date' }, '4/11/26', opts)), 422);
assert.equal(status(() => cleanBulkValue({ code: 'img', type: 'image' }, 'x', opts)), 422);
assert.equal(status(() => cleanBulkValue({ code: 'zeus_status', type: 'select' }, 'draft', opts)), 422);
assert.equal(status(() => cleanBulkValue({ code: 'sku', type: 'text' }, 'x', opts)), 422);
assert.equal(status(() => cleanBulkValue(undefined, 'x', opts)), 422);
assert.deepEqual(valuesFor({ code: 'zeus_brand', type: 'text' }, 'A', [['ecommerce', 'en_US']]), { common: { zeus_brand: 'A' } });
const scoped = valuesFor({ code: 'name', type: 'text', value_per_channel: true, value_per_locale: true }, 'N', [['ecommerce', 'en_US'], ['ecommerce', 'fr_FR']]);
assert.equal(scoped.channel_locale_specific.ecommerce.en_US.name, 'N');
assert.equal(scoped.channel_locale_specific.ecommerce.fr_FR.name, 'N');

// planning
const bySku = new Map([
  ['P1', { stage: 'draft' }],
  ['P2', { stage: 'submitted' }],
  ['P3', { stage: 'erp_upload' }],
  ['P4', { stage: null }],
]);
const stageOf = (p) => p.stage;
assert.equal(status(() => planBulk([], bySku)), 422);
const pb = planBulk(['P1', 'P1', 'NOPE'], bySku);
assert.deepEqual(pb.items, [{ sku: 'P1' }]);
assert.deepEqual(pb.failed, [{ item: 'NOPE', error: 'No such product' }]);
const ps = planStage(['P1', 'P2', 'P3', 'P4', 'NOPE'], 'submitted', bySku, stageOf);
assert.deepEqual(ps.items.map((i) => i.sku), ['P1']);
assert.deepEqual(ps.failed.map((f) => f.item), ['P2', 'P3', 'P4', 'NOPE']);
assert.match(ps.failed[1].error, /Can't move from ERP Upload to Submitted/);
assert.equal(status(() => planStage(['P1'], 'shipped', bySku, stageOf)), 422);

// the job runs the planned writes with a mock writer and reports failures (planned + thrown)
const written = [];
const write = async (sku) => {
  if (sku === 'P2') throw new Error('Rule: buyer review needs a supplier');
  written.push(sku);
};
const run = runPlan({ items: [{ sku: 'P1' }, { sku: 'P2' }], failed: [{ item: 'NOPE', error: 'No such product' }] }, write, startJob);
assert.equal(run.total, 3);
await new Promise((r) => setTimeout(r, 50));
const state = job(run.jobId);
assert.equal(state.finished, true);
assert.equal(state.done, 3);
assert.deepEqual(written, ['P1']);
assert.deepEqual(state.failed.map((f) => f.item).sort(), ['NOPE', 'P2']);

// export
const csv = toCsv(['Stock code', 'Note'], [['A1', 'a, "b"'], ['A2', '=SUM(1)'], ['A3', null]]);
assert.ok(csv.startsWith('\ufeffStock code,Note\r\n'));
assert.ok(csv.includes('A1,"a, ""b"""'));
assert.ok(csv.includes(`A2,"'=SUM(1)"`), 'formula cells are neutralised');
assert.ok(csv.includes('A3,\r\n'));
const buf = await toXlsx(['Stock code', 'Brand'], [['A1', 'Agora'], ['A2', null]]);
const ExcelJS = createRequire('C:/git/clane.ai/clane-client/package.json')('exceljs');
const wb = new ExcelJS.Workbook();
await wb.xlsx.load(buf);
const ws = wb.worksheets[0];
assert.equal(ws.getCell('A1').value, 'Stock code');
assert.equal(ws.getCell('B2').value, 'Agora');
assert.equal(ws.rowCount, 3);
assert.match(exportName('Submitted · Huhtamaki', 'xlsx'), /^products-submitted-huhtamaki-\d{4}-\d{2}-\d{2}\.xlsx$/);
console.log('bulk ok');
