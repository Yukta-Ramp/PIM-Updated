// Bulk edit, stage moves and export (grid-design §3.6, §3.7). Planning is pure so bulk.check.mjs can
// assert it without touching UnoPim; the writes go through the caller's product PATCH path.
import { createRequire } from 'node:module';
import { STAGES, allowedMoves } from './web/zeus.js';
import { pathOf, setIn } from './web/pim.js';

const bad = (status, message) => Object.assign(new Error(message), { status });
export const MAX_BULK = 20000;
/** Types a bulk edit can set; the rest (images, files, prices, measurements) need the record page. */
export const BULK_TYPES = new Set(['text', 'textarea', 'select', 'multiselect', 'boolean', 'date', 'number']);
/** Never set in bulk: identity, the stage (Move stage owns it) and fields rules derive. */
export const NOT_BULK = new Set(['sku', 'zeus_status', 'uniquestockcode', 'infosheetrevno', 'revisiondate', 'productdimensions', 'short_description', 'url_key']);

const codesOf = (stockcodes) => {
  if (!Array.isArray(stockcodes) || !stockcodes.length) throw bad(422, 'Pick at least one product.');
  if (stockcodes.length > MAX_BULK) throw bad(422, `At most ${MAX_BULK} products at once.`);
  return [...new Set(stockcodes.map(String))];
};

/** Writes `value` into every path the attribute is held in (every channel/locale for scoped attributes). */
export function valuesFor(attr, value, scopes) {
  const paths = attr.value_per_channel || attr.value_per_locale ? scopes.map(([c, l]) => pathOf(attr, c, l)) : [pathOf(attr)];
  return paths.reduce((v, p) => setIn(v, p, value), {});
}

/** Checks a bulk edit request against the attribute and its options; returns the stored value. */
export function cleanBulkValue(attr, value, optionCodes) {
  if (!attr) throw bad(422, 'No such field.');
  if (!BULK_TYPES.has(attr.type) || NOT_BULK.has(attr.code)) throw bad(422, `${attr.code} can't be set in bulk.`);
  if (value == null || value === '') return null;
  if (attr.type === 'boolean') {
    if (typeof value !== 'boolean') throw bad(422, 'A Yes/No field takes true or false.');
    return value;
  }
  if (attr.type === 'select' || attr.type === 'multiselect') {
    const list = attr.type === 'multiselect' ? (Array.isArray(value) ? value : [value]) : [value];
    const unknown = list.filter((c) => !optionCodes.has(String(c)));
    if (unknown.length) throw bad(422, `Not in the ${attr.code} list: ${unknown.join(', ')}`);
    return attr.type === 'multiselect' ? list.map(String).join(',') : String(value);
  }
  if (attr.type === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(String(value))) throw bad(422, 'A date is YYYY-MM-DD.');
  if (attr.type === 'number' && Number.isNaN(Number(value))) throw bad(422, 'Not a number.');
  const s = String(value);
  if (s.length > 10000) throw bad(422, 'Too long.');
  return s;
}

/** Splits a bulk request into products that exist and the codes that don't. */
export function planBulk(stockcodes, bySku) {
  const codes = codesOf(stockcodes);
  return { items: codes.filter((c) => bySku.has(c)).map((sku) => ({ sku })), failed: codes.filter((c) => !bySku.has(c)).map((item) => ({ item, error: 'No such product' })) };
}

/** Which products may move to `stage` (each product's own allowed transitions), and why the rest can't. */
export function planStage(stockcodes, stage, bySku, stageOf) {
  if (!STAGES.some((s) => s.code === stage)) throw bad(422, 'No such stage.');
  const codes = codesOf(stockcodes);
  const items = [];
  const failed = [];
  for (const sku of codes) {
    if (!bySku.has(sku)) failed.push({ item: sku, error: 'No such product' });
    else if (!allowedMoves(stageOf(bySku.get(sku))).includes(stage)) failed.push({ item: sku, error: `Can't move from ${STAGES.find((s) => s.code === stageOf(bySku.get(sku)))?.label ?? 'no stage'} to ${STAGES.find((s) => s.code === stage).label}` });
    else items.push({ sku });
  }
  return { items, failed };
}

/** Runs `write(sku)` for each planned item as a job; the up-front failures are in the job's failed list. */
export function runPlan(plan, write, startJob) {
  const state = startJob(plan.items, ({ sku }) => write(sku), 4);
  state.failed.push(...plan.failed);
  state.total += plan.failed.length;
  state.done += plan.failed.length;
  return { jobId: state.id, total: state.total, skipped: plan.failed.length };
}

// ---- export ----------------------------------------------------------------------------------------
const csvCell = (v) => {
  const s = v == null ? '' : String(v);
  return /[",\n\r]/.test(s) || /^[=+\-@]/.test(s) ? `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"` : s;
};
/** CSV with a BOM so Excel opens UTF-8; formula-looking cells are quoted and prefixed (CSV injection). */
export const toCsv = (header, rows) => '\ufeff' + [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';

// shortcut: exceljs is borrowed from clane-client's node_modules (the prototype installs nothing); a real build adds it.
const exceljs = () => createRequire('C:/git/clane.ai/clane-client/package.json')('exceljs');
export async function toXlsx(header, rows, sheet = 'Products') {
  const ExcelJS = exceljs();
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(sheet.slice(0, 31) || 'Products');
  ws.addRow(header).font = { bold: true };
  rows.forEach((r) => ws.addRow(r.map((v) => (v == null ? '' : v))));
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  return Buffer.from(await wb.xlsx.writeBuffer());
}

export const exportName = (view, format) => `products-${String(view || 'view').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'view'}-${new Date().toISOString().slice(0, 10)}.${format}`;
