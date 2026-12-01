// Throwaway PIM prototype backend: holds the UnoPim API keys server-side and
// exposes a small /api surface to the Clane DS page. Node 20+, no dependencies.
import http from 'node:http';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { BASE, IS_LOCAL, all, env, uno } from './unopim.mjs';
import { localThumbSvg } from './local-pim.mjs';
import { LLM, ask as llm } from './llm.mjs';
import { FAMILY as ZEUS, applyRules } from './web/zeus.js';
import { categoriesApi, categoryUsage, job, optionUsage, optionsApi, slugCode, startJob, swapOption, valuePaths } from './master.mjs';
import { cellOf, setDefaultView, viewsWrite } from './views.mjs';
import { MAX_BULK, cleanBulkValue, exportName, planBulk, planStage, runPlan, toCsv, toXlsx, valuesFor } from './bulk.mjs';
import { cleanSuggestions, familyAttributes, getIn, issuesOf, parseCsv, pathOf, plainText, setIn } from './web/pim.js';

const PORT = 5190;

// shortcut: whole catalogue cached in memory (242 demo products); a real build pages and searches server-side.
let catalogue = null;
async function products() {
  if (catalogue) return catalogue;
  const [simple, configurable] = await Promise.all([
    all('products?with_completeness=true'),
    all('configurable-products?with_completeness=true'),
  ]);
  catalogue = [...configurable, ...simple];
  return catalogue;
}

const meta = {};
async function cached(key, load) {
  meta[key] ??= load().catch((e) => {
    delete meta[key];
    throw e;
  });
  return meta[key];
}

async function metaAll() {
  const [attributes, families, channels, groups, categories] = await Promise.all([
    cached('attributes', () => all('attributes')),
    cached('families', () => all('families')),
    cached('channels', () => all('channels')),
    cached('groups', () => all('attribute-groups')),
    cached('categories', () => all('categories')),
  ]);
  return { attributes, families, channels, groups, categories };
}
const labelOf = (o) => o?.labels?.en_US ?? Object.values(o?.labels ?? {})[0] ?? o?.code;
const options = (code) => cached(`options:${code}`, async () => (await uno(`attributes/${encodeURIComponent(code)}/options`)) ?? []);
const fail = (status, message) => Object.assign(new Error(message), { status });


export function jsonFrom(text) {
  const s = text.indexOf('{');
  const e = text.lastIndexOf('}');
  if (s < 0 || e < s) throw fail(502, 'The AI answer had no data in it');
  return JSON.parse(text.slice(s, e + 1));
}

async function ask(system, user) {
  return jsonFrom(await llm(system, user));
}

const SUGGEST_TYPES = new Set(['text', 'textarea', 'select', 'multiselect', 'checkbox']);
const NEVER_GUESS = /^(sku|ean|gtin|upc|hs_code|url_key|product_number|tax_category_id)$/;
const SYSTEM_SUGGEST = `You write product content for a product information system.
Fill empty fields and improve weak ones for ONE product, in the requested language.
Rules:
- Use only facts present in the product data you are given. Never invent specifications, measurements, certifications, materials, claims or numbers.
- If a field cannot be filled from the given facts, leave it out.
- When the same field exists in another language, translate it rather than writing something new.
- For a field with options, answer with option codes from its list only.
- Descriptions: clear and specific, 2-3 short paragraphs separated by a blank line, no superlatives.
- meta_description: at most 155 characters.
Answer with JSON only: {"suggestions":[{"code":"<field code>","value":<string, or array of option codes>,"why":"<one short sentence>"}]}`;

async function suggest(sku, { channel, locale }) {
  const product = (await products()).find((p) => p.sku === sku);
  if (!product) throw fail(404, 'No such product');
  const meta = await metaAll();
  const attrs = new Map(meta.attributes.map((a) => [a.code, a]));
  const family = meta.families.find((f) => f.code === product.family);
  const fields = familyAttributes(family, attrs);
  const at = (a, l = locale) => getIn(product.values, pathOf(a, channel, l));
  const known = Object.fromEntries(
    fields.map((a) => [a.code, at(a)]).filter(([, v]) => v != null && v !== '').map(([c, v]) => [c, typeof v === 'string' ? plainText(v) : v]),
  );
  const otherLanguages = {};
  for (const a of fields.filter((a) => a.value_per_locale && SUGGEST_TYPES.has(a.type))) {
    for (const l of meta.channels.find((c) => c.code === channel)?.locales ?? []) {
      const v = l !== locale && at(a, l);
      if (v) (otherLanguages[l] ??= {})[a.code] = plainText(v);
    }
  }
  const targets = fields.filter((a) => SUGGEST_TYPES.has(a.type) && !NEVER_GUESS.test(a.code));
  const opts = Object.fromEntries(
    await Promise.all(targets.filter((a) => a.type !== 'text' && a.type !== 'textarea').map(async (a) => [a.code, (await options(a.code)).map((o) => o.code)])),
  );
  const brief = {
    language: locale,
    family: labelOf(family),
    categories: product.values?.categories ?? [],
    known,
    otherLanguages,
    fields: targets.map((a) => ({ code: a.code, label: labelOf(a), type: a.type, required: !!a.is_required, current: known[a.code] ?? null, ...(opts[a.code] ? { options: opts[a.code] } : {}) })),
  };
  const { suggestions = [] } = await ask(SYSTEM_SUGGEST, JSON.stringify(brief));
  return cleanSuggestions(suggestions, targets, opts, at, channel, locale);
}

const SYSTEM_MAP = `You map a supplier's product spreadsheet onto a product information system.
Given the sheet's column headers, a few sample rows, and the available product families and fields, decide:
- which family fits the sheet best
- for each column, the field code it fills, or null when nothing fits. Use each field code at most once. The column holding the supplier's product code or item number maps to "sku".
Answer with JSON only: {"family":"<family code>","columns":{"<header>":"<field code or null>"},"notes":"<one sentence on anything the person should check>"}`;

async function mapSheet(csv) {
  const sheet = parseCsv(csv);
  if (!sheet.headers.length || !sheet.rows.length) throw fail(400, 'That sheet has no rows');
  const meta = await metaAll();
  const attrs = new Map(meta.attributes.map((a) => [a.code, a]));
  const brief = {
    headers: sheet.headers,
    sample: sheet.rows.slice(0, 5),
    families: meta.families.map((f) => ({ code: f.code, label: labelOf(f), fields: familyAttributes(f, attrs).map((a) => a.code) })),
    fields: meta.attributes.filter((a) => !['image', 'gallery', 'file'].includes(a.type)).map((a) => ({ code: a.code, label: labelOf(a), type: a.type })),
  };
  const answer = await ask(SYSTEM_MAP, JSON.stringify(brief));
  const used = new Set();
  const columns = Object.fromEntries(
    sheet.headers.map((h) => {
      const code = answer.columns?.[h];
      const ok = !!code && attrs.has(code) && !used.has(code);
      if (ok) used.add(code);
      return [h, ok ? code : null];
    }),
  );
  const family = meta.families.some((f) => f.code === answer.family) ? answer.family : meta.families[0].code;
  return { ...sheet, family, columns, notes: String(answer.notes ?? '') };
}

/** A UnoPim value from one sheet cell, or null when the cell can't go into that field as it is. */
async function cellValue(attr, cell, currencies) {
  const v = cell.trim();
  if (!v) return null;
  if (attr.type === 'price') {
    const n = v.replace(',', '.').replace(/[^\d.]/g, '');
    // shortcut: a sheet price goes into the channel's first currency only; other currencies stay for a person or a rate table.
    return n && currencies[0] ? { [currencies[0]]: n } : null;
  }
  if (attr.type === 'boolean') return String(/^(1|y|yes|true|ja|oui)$/i.test(v)); // UnoPim takes booleans as "true"/"false"
  if (attr.type === 'select' || attr.type === 'multiselect' || attr.type === 'checkbox') {
    const list = await options(attr.code);
    const lc = (x) => x.toLowerCase();
    const find = (x) => list.find((o) => lc(o.code) === lc(x) || Object.values(o.labels ?? {}).some((l) => lc(l) === lc(x)))?.code;
    const codes = v.split(/[,|;]/).map((x) => find(x.trim())).filter(Boolean);
    if (!codes.length) return null;
    return attr.type === 'select' ? codes[0] : codes;
  }
  if (['measurement', 'image', 'gallery', 'file', 'date', 'datetime'].includes(attr.type)) return null;
  return v;
}

async function importSheet({ family, columns, rows, headers, channel, locale }) {
  const meta = await metaAll();
  const attrs = new Map(meta.attributes.map((a) => [a.code, a]));
  const currencies = meta.channels.find((c) => c.code === channel)?.currencies ?? [];
  const skuCol = headers.findIndex((h) => columns[h] === 'sku');
  if (skuCol < 0) throw fail(400, 'Pick the column that holds the product code (SKU) first');
  const results = [];
  for (const row of rows) {
    const sku = row[skuCol]?.trim();
    if (!sku) {
      results.push({ sku: null, ok: false, error: 'No SKU in this row' });
      continue;
    }
    let values = { common: { sku } };
    const skipped = [];
    for (const [i, h] of headers.entries()) {
      const attr = attrs.get(columns[h]);
      if (!attr || attr.code === 'sku') continue;
      const v = await cellValue(attr, row[i] ?? '', currencies);
      if (v != null) values = setIn(values, pathOf(attr, channel, locale), v);
      else if ((row[i] ?? '').trim()) skipped.push(labelOf(attr));
    }
    try {
      // New products arrive disabled: nothing a supplier sends goes live before someone checks it.
      await uno('products', { method: 'POST', body: JSON.stringify({ status: false, parent: null, family, values }) });
      results.push({ sku, ok: true, skipped });
    } catch (e) {
      const detail = e.detail?.errors ? Object.values(e.detail.errors).flat().join(' ') : e.message;
      results.push({ sku, ok: false, error: detail });
    }
  }
  if (results.some((r) => r.ok)) catalogue = null;
  return results;
}

// shortcut: who-wrote-what lives in a local JSON file; a real build keeps it in the product history.
const AI_LOG = new URL('./ai-log.json', import.meta.url);
const aiLog = existsSync(AI_LOG) ? JSON.parse(readFileSync(AI_LOG, 'utf8')) : {};
/** Marks accepted AI values; a value a person types over loses its AI mark. */
function recordAi(sku, keys, body) {
  const at = new Date().toISOString();
  const entry = (aiLog[sku] ??= {});
  for (const k of Object.keys(entry)) if (getIn(body.values, k.split('/')) !== undefined && !keys.includes(k)) delete entry[k];
  for (const k of keys) entry[k] = { at, model: LLM.model };
  writeFileSync(AI_LOG, JSON.stringify(aiLog, null, 2));
}

const endpointOf = (p) => (p.type === 'configurable' ? 'configurable-products' : 'products');

/** List columns of Dynamics' "Active Products" view, plus the registration status its Draft/Submitted views filter on. */
const LIST_SELECTS = ['zeusentity', 'salesperson', 'zeus_status'];
const LIST_TEXT = ['uniquestockcode', 'supplieraccount', 'supplierstockcode'];

async function listContext(channel, locale) {
  const m = await metaAll();
  const attrs = new Map(m.attributes.map((a) => [a.code, a]));
  const ctx = { ...m, attrs, labelOf: labelOf };
  const optionLabels = Object.fromEntries(await Promise.all(LIST_SELECTS.filter((c) => attrs.has(c)).map(async (c) => [c, new Map((await options(c)).map((o) => [o.code, labelOf(o)]))])));
  const cats = new Map(m.categories.map((c) => [c.code, c]));
  const catName = (c) => c?.additional_data?.locale_specific?.en_US?.name ?? c?.name ?? c?.code;
  // Zeus tree codes start z0_..z3_ (Division → Class Group → Category → Sub-Category).
  const treeOf = (code) => {
    const out = [];
    for (let c = cats.get(code); c && c.code !== 'zeus' && c.code !== 'root'; c = cats.get(c.parent)) {
      const lvl = /^z(\d)_/.exec(c.code)?.[1];
      if (lvl) out[lvl] = catName(c);
    }
    return out;
  };
  const read = (p, code) => {
    const a = attrs.get(code);
    return a ? getIn(p.values, pathOf(a, channel, locale)) : undefined;
  };
  return { ctx, optionLabels, treeOf, read };
}

/** Everything the product list needs, without the 200+ values per product. */
function rowOf(p, { ctx, optionLabels, treeOf, read }, channel, locale) {
  const issues = issuesOf(p, ctx, channel, locale);
  const tree = treeOf(p.values?.categories?.[0]);
  return {
    sku: p.sku,
    family: p.family,
    type: p.type,
    parent: p.parent,
    status: p.status,
    variants: p.variants?.length ?? 0,
    created_at: p.created_at,
    updated_at: p.updated_at,
    name: read(p, 'name') ?? p.sku,
    image: p.values?.common?.image ?? null,
    score: p.completeness?.find((c) => c.channel === channel && c.locale === locale)?.score ?? null,
    blocks: issues.filter((i) => i.level === 'block').length,
    warns: issues.length,
    zeus: {
      ...Object.fromEntries(LIST_SELECTS.map((c) => [c, optionLabels[c]?.get(read(p, c)) ?? null])),
      ...Object.fromEntries(LIST_TEXT.map((c) => [c, read(p, c) ?? null])),
      description: plainText(read(p, 'description') ?? '').slice(0, 160),
      division: tree[0] ?? null,
      classgroup: tree[1] ?? null,
      category: tree[2] ?? null,
      subcategory: tree[3] ?? null,
    },
  };
}

async function rows(url) {
  const channel = url.searchParams.get('channel') || 'ecommerce';
  const locale = url.searchParams.get('locale') || 'en_US';
  const lc = await listContext(channel, locale);
  return (await products()).map((p) => rowOf(p, lc, channel, locale));
}

// ---- master data -------------------------------------------------------------------------------
const PICK = new Set(['select', 'multiselect', 'checkbox']);
async function pickLists() {
  const m = await metaAll();
  const inFamily = new Map();
  for (const f of m.families) for (const g of f.attribute_groups) for (const a of g.custom_attributes) inFamily.set(a.code, g.code);
  const groups = new Map(m.groups.map((g) => [g.code, labelOf(g)]));
  return m.attributes.filter((a) => PICK.has(a.type) && inFamily.has(a.code)).map((a) => ({ attr: a, group: groups.get(inFamily.get(a.code)) ?? inFamily.get(a.code) }));
}
const optionLabel = (o) => o.labels?.en_US ?? Object.values(o.labels ?? {})[0] ?? o.code;
const cleanLabel = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const holds = (p, code, option) => valuePaths(p.values, code).some(([, v]) => (Array.isArray(v) ? v : String(v ?? '').split(',')).includes(option));

async function masterIndex() {
  const lists = await pickLists();
  const usage = optionUsage(await products(), lists.map((l) => l.attr.code));
  const opts = await Promise.all(lists.map((l) => options(l.attr.code)));
  return lists.map((l, i) => {
    const used = usage.get(l.attr.code);
    return { code: l.attr.code, label: labelOf(l.attr), group: l.group, type: l.attr.type, entries: opts[i].length, inUse: used.size };
  });
}

async function masterList(code) {
  const list = (await pickLists()).find((l) => l.attr.code === code);
  if (!list) throw fail(404, 'No such list');
  const used = optionUsage(await products(), [code]).get(code);
  const opts = await options(code);
  return { code, label: labelOf(list.attr), group: list.group, type: list.attr.type, options: opts.map((o) => ({ code: o.code, label: optionLabel(o), sort: o.sort_order, products: used.get(o.code) ?? 0 })) };
}

async function masterWrite(method, code, option, body) {
  if (!(await pickLists()).some((l) => l.attr.code === code)) throw fail(404, 'No such list');
  const opts = await options(code);
  const forget = () => delete meta[`options:${code}`];
  const taken = (label, except) => opts.some((o) => o.code !== except && optionLabel(o).toLowerCase() === label.toLowerCase());
  if (method === 'POST' && !option) {
    const label = cleanLabel(body.label);
    if (!label) throw fail(400, 'Give the entry a name.');
    if (taken(label)) throw fail(409, `“${label}” is already in this list.`);
    const created = { code: slugCode(label, 'o'), sort_order: opts.length + 1, labels: { en_US: label } };
    await optionsApi.create(code, created);
    forget();
    return created;
  }
  const current = opts.find((o) => o.code === option);
  if (!current) throw fail(404, 'No such entry');
  if (method === 'PUT') {
    const label = cleanLabel(body.label);
    if (!label) throw fail(400, 'Give the entry a name.');
    if (taken(label, option)) throw fail(409, `“${label}” is already in this list. Merge them instead.`);
    await optionsApi.update(code, { ...current, labels: { ...current.labels, en_US: label } });
    forget();
    return { ok: true };
  }
  const users = (await products()).filter((p) => holds(p, code, option));
  if (method === 'DELETE') {
    if (users.length) throw fail(409, `${users.length} products use this entry. Merge it into another entry instead.`);
    await optionsApi.remove(code, option);
    forget();
    return { ok: true };
  }
  if (method === 'MERGE') {
    const into = body.into;
    if (!into || into === option || !opts.some((o) => o.code === into)) throw fail(400, 'Pick the entry to merge into.');
    const state = startJob(users, async (p) => {
      const patch = swapOption(p.values, code, option, into);
      if (!patch) return;
      await uno(`${endpointOf(p)}/${encodeURIComponent(p.sku)}`, { method: 'PATCH', body: JSON.stringify({ values: patch }) });
      for (const [path, v] of valuePaths(patch, code)) p.values = setIn(p.values, path, v);
    });
    // The old entry goes only when every product moved; a partial merge leaves it for a retry.
    state.after = async () => {
      if (!state.failed.length) await optionsApi.remove(code, option);
      forget();
    };
    return state;
  }
  throw fail(405, 'Not allowed');
}

async function categoryTree() {
  const { categories } = await metaAll();
  const used = categoryUsage(await products());
  return categories.map((c) => ({ code: c.code, parent: c.parent ?? null, name: c.additional_data?.locale_specific?.en_US?.name ?? c.code, products: used.get(c.code) ?? 0 }));
}

async function categoryWrite(method, code, body) {
  const { categories } = await metaAll();
  const byCode = new Map(categories.map((c) => [c.code, c]));
  const forget = () => delete meta.categories;
  const name = cleanLabel(body?.name);
  if (method === 'POST') {
    if (!name) throw fail(400, 'Give the category a name.');
    const parent = body.parent ?? 'zeus';
    if (!byCode.has(parent)) throw fail(400, 'No such parent category.');
    const created = { code: slugCode(name, 'c'), parent, additional_data: { locale_specific: { en_US: { name } } } };
    await categoriesApi.create(created);
    forget();
    return created;
  }
  const cat = byCode.get(code);
  if (!cat) throw fail(404, 'No such category');
  if (method === 'PATCH') {
    const next = { ...cat };
    if (name) next.additional_data = { ...cat.additional_data, locale_specific: { ...cat.additional_data?.locale_specific, en_US: { ...cat.additional_data?.locale_specific?.en_US, name } } };
    if (body.parent !== undefined) {
      if (!byCode.has(body.parent)) throw fail(400, 'No such parent category.');
      for (let c = byCode.get(body.parent); c; c = byCode.get(c.parent)) if (c.code === code) throw fail(400, 'A category can’t move under itself.');
      next.parent = body.parent;
    }
    await categoriesApi.patch(code, next);
    forget();
    return { ok: true };
  }
  if (method === 'DELETE') {
    if (categories.some((c) => c.parent === code)) throw fail(409, 'Move or delete its sub-categories first.');
    const n = categoryUsage(await products()).get(code) ?? 0;
    if (n) throw fail(409, `${n} products are filed here. Move them first.`);
    await categoriesApi.remove(code);
    forget();
    return { ok: true };
  }
  throw fail(405, 'Not allowed');
}

// ---- grid fields -------------------------------------------------------------------------------
/** The product-row fields every list row carries (rowOf), so they can be shown, moved and removed. */
const CORE_FIELDS = [
  { code: 'sku', label: 'Stock code', type: 'text' },
  { code: 'description', label: 'Description', type: 'text' },
  { code: 'division', label: 'Division', type: 'select' },
  { code: 'classgroup', label: 'Class group', type: 'select' },
  { code: 'category', label: 'Category', type: 'select' },
  { code: 'salesperson', label: 'Buyer', type: 'select', optionsOf: 'salesperson' },
  { code: 'supplieraccount', label: 'Supplier', type: 'text' },
  { code: 'zeus_status', label: 'Registration', type: 'select', optionsOf: 'zeus_status' },
  { code: 'checks', label: 'Checks', type: 'select', options: ['To fix', 'Tips', 'Ready'].map((l) => ({ value: l, label: l })) },
  { code: 'updated_at', label: 'Updated', type: 'date' },
];
const HIDDEN_TYPES = new Set(['image', 'gallery', 'file']);
const optionList = async (code) => (await options(code).catch(() => [])).map((o) => ({ value: o.code, label: labelOf(o) }));

/** Grid field definitions: the core row fields, then the Zeus family's attributes by group. */
const fields = () =>
  cached('fields', async () => {
    const m = await metaAll();
    const attrs = new Map(m.attributes.map((a) => [a.code, a]));
    const groups = new Map(m.groups.map((g) => [g.code, labelOf(g)]));
    const family = m.families.find((f) => f.code === ZEUS) ?? m.families[0];
    const core = await Promise.all(CORE_FIELDS.map(async ({ optionsOf, ...f }) => ({ ...f, group: 'Product', ...(optionsOf ? { options: await optionList(optionsOf) } : {}) })));
    const taken = new Set(core.map((f) => f.code));
    const rest = (family?.attribute_groups ?? []).flatMap((g) =>
      g.custom_attributes
        .map(({ code }) => attrs.get(code))
        .filter((a) => a && !taken.has(a.code) && !HIDDEN_TYPES.has(a.type))
        .map((a) => ({ code: a.code, label: labelOf(a), type: a.type, group: groups.get(g.code) ?? g.code })),
    );
    const withOptions = await Promise.all(rest.map(async (f) => (/select/.test(f.type) ? { ...f, options: await optionList(f.code) } : f)));
    return [...core, ...withOptions];
  });

/** Values of the requested fields for every product: { sku: { code: text } }. */
async function cells(url) {
  const channel = url.searchParams.get('channel') || 'ecommerce';
  const locale = url.searchParams.get('locale') || 'en_US';
  const m = await metaAll();
  const attrs = new Map(m.attributes.map((a) => [a.code, a]));
  const codes = (url.searchParams.get('fields') ?? '').split(',').filter((c) => attrs.has(c)).slice(0, 60);
  const labels = Object.fromEntries(await Promise.all(codes.filter((c) => /select/.test(attrs.get(c).type)).map(async (c) => [c, new Map((await options(c)).map((o) => [o.code, labelOf(o)]))])));
  const out = {};
  for (const p of await products()) {
    const row = {};
    for (const c of codes) row[c] = cellOf(attrs.get(c), getIn(p.values, pathOf(attrs.get(c), channel, locale)), labels[c], plainText);
    out[p.sku] = row;
  }
  return out;
}

/** The one product write path: Zeus rules (422 on errors), UnoPim PATCH, then refresh the cached row. */
async function patchProduct(id, body, ai = []) {
  const list = await products();
  const at = list.findIndex((p) => p.sku === id);
  if (at < 0) throw fail(404, 'No such product');
  if (list[at].family === ZEUS && body.values) {
    const m = await metaAll();
    const attrs = new Map(m.attributes.map((a) => [a.code, a]));
    const scopes = m.channels.flatMap((c) => c.locales.map((l) => [c.code, l]));
    const r = applyRules({ before: list[at].values, edits: body.values, attrs, scopes, today: new Date().toISOString().slice(0, 10) });
    if (r.errors.length) throw Object.assign(fail(422, r.errors.map((e) => e.text.replace(/^\w+(?= is required)/, (c) => labelOf(attrs.get(c))).replace(/\(changed: ([^)]*)\)/, (_, l) => `(changed: ${l.split(', ').map((c) => labelOf(attrs.get(c)) ?? c).join(', ')})`)).join(' · ')), { detail: { errors: r.errors } });
    body.values = r.values;
  }
  await uno(`${endpointOf(list[at])}/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(body) });
  const fresh = await uno(`${endpointOf(list[at])}/${encodeURIComponent(id)}`);
  const scored = await uno(
    `${endpointOf(list[at])}?with_completeness=true&filters=${encodeURIComponent(JSON.stringify({ sku: [{ operator: '=', value: id }] }))}`,
  ).catch(() => null);
  if (body.values) recordAi(id, ai, body);
  list[at] = { ...fresh, completeness: scored?.data?.[0]?.completeness ?? list[at].completeness };
  return list[at];
}

// ---- bulk, stage, export (grid slice 2) ----------------------------------------------------------
const bySkuMap = async () => new Map((await products()).map((p) => [p.sku, p]));
const scopesOf = (m) => m.channels.flatMap((c) => c.locales.map((l) => [c.code, l]));

async function bulkEdit({ stockcodes, set } = {}) {
  const m = await metaAll();
  const attr = m.attributes.find((a) => a.code === set?.code);
  const opts = attr && /select/.test(attr.type) ? new Set((await options(attr.code)).map((o) => o.code)) : new Set();
  const value = cleanBulkValue(attr, set?.value, opts);
  const values = valuesFor(attr, value, scopesOf(m));
  return runPlan(planBulk(stockcodes, await bySkuMap()), (sku) => patchProduct(sku, { values }), startJob);
}

async function moveStage({ stockcodes, stage, dryRun } = {}) {
  const m = await metaAll();
  const attr = m.attributes.find((a) => a.code === 'zeus_status');
  if (!attr) throw fail(422, 'This catalogue has no registration stage.');
  const stageOf = (p) => getIn(p.values, pathOf(attr, 'ecommerce', 'en_US')) ?? null;
  const plan = planStage(stockcodes, stage, await bySkuMap(), stageOf);
  if (dryRun) return { ok: plan.items.map((i) => i.sku), failed: plan.failed };
  const values = valuesFor(attr, stage, scopesOf(m));
  return runPlan(plan, (sku) => patchProduct(sku, { values }), startJob);
}

const CORE_EXPORT = { sku: (r) => r.sku, updated_at: (r) => r.updated_at, checks: (r) => (r.blocks > 0 ? 'To fix' : r.warns > 0 ? 'Tips' : 'Ready') };

/** The file for a view or a selection: rows in the order the page sends, the columns it shows. */
async function exportFile({ columns, stockcodes, format, view } = {}) {
  if (!Array.isArray(columns) || !columns.length || columns.length > 300) throw fail(422, 'Export needs the columns.');
  if (!Array.isArray(stockcodes) || stockcodes.length > MAX_BULK) throw fail(422, 'Export needs the products.');
  const fmt = format === 'csv' ? 'csv' : 'xlsx';
  const channel = 'ecommerce';
  const locale = 'en_US';
  const lc = await listContext(channel, locale);
  const m = await metaAll();
  const attrs = new Map(m.attributes.map((a) => [a.code, a]));
  const codes = columns.map((c) => String(c.code));
  const extra = codes.filter((c) => !(c in CORE_EXPORT) && attrs.has(c) && !['description', 'division', 'classgroup', 'category', 'salesperson', 'supplieraccount', 'zeus_status'].includes(c));
  const labels = Object.fromEntries(await Promise.all(extra.filter((c) => /select/.test(attrs.get(c).type)).map(async (c) => [c, new Map((await options(c)).map((o) => [o.code, labelOf(o)]))])));
  const bySku = await bySkuMap();
  const rows = stockcodes.map(String).filter((s) => bySku.has(s)).map((sku) => {
    const p = bySku.get(sku);
    const row = rowOf(p, lc, channel, locale);
    return codes.map((c) => (c in CORE_EXPORT ? CORE_EXPORT[c](row) : extra.includes(c) ? cellOf(attrs.get(c), getIn(p.values, pathOf(attrs.get(c), channel, locale)), labels[c], plainText) : (row.zeus?.[c] ?? null)));
  });
  const header = columns.map((c) => String(c.label ?? c.code));
  const body = fmt === 'csv' ? Buffer.from(toCsv(header, rows), 'utf8') : await toXlsx(header, rows);
  return { __file: { name: exportName(view, fmt), type: fmt === 'csv' ? 'text/csv; charset=utf-8' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', body } };
}

async function route(req, url) {
  const parts = url.pathname.split('/').filter(Boolean).slice(1).map(decodeURIComponent);
  const [what, id, sub] = parts;
  if (req.method === 'GET' && what === 'products' && !id) return rows(url);
  if (req.method === 'GET' && what === 'rows' && id) {
    const p = (await products()).find((x) => x.sku === id);
    if (!p) throw fail(404, 'No such product');
    const channel = url.searchParams.get('channel') || 'ecommerce';
    const locale = url.searchParams.get('locale') || 'en_US';
    return rowOf(p, await listContext(channel, locale), channel, locale);
  }
  if (req.method === 'GET' && what === 'cells') return cells(url);
  if (req.method === 'GET' && what === 'fields') return fields();
  if (req.method === 'PUT' && what === 'me' && id === 'default-view') return setDefaultView(JSON.parse((await read(req)) || '{}').viewId ?? null);
  if (what === 'views') return viewsWrite(req.method, id, req.method === 'GET' || req.method === 'DELETE' ? {} : JSON.parse((await read(req)) || '{}'));
  if (req.method === 'GET' && what === 'meta') return { ...(await metaAll()), ai: LLM };
  if (req.method === 'GET' && what === 'options' && id) return options(id);
  if (req.method === 'GET' && what === 'ai-log') return aiLog;
  if (what === 'master') {
    if (req.method === 'GET') return id ? masterList(id) : masterIndex();
    const body = req.method === 'DELETE' ? {} : JSON.parse((await read(req)) || '{}');
    return masterWrite(req.method === 'POST' && parts[3] === 'merge' ? 'MERGE' : req.method, id, sub, body);
  }
  if (what === 'categories') {
    if (req.method === 'GET') return categoryTree();
    return categoryWrite(req.method, id, req.method === 'DELETE' ? {} : JSON.parse((await read(req)) || '{}'));
  }
  if (req.method === 'GET' && what === 'jobs' && id) {
    const j = job(id);
    if (!j) throw fail(404, 'No such job');
    return j;
  }
  if (req.method === 'POST' && what === 'ai' && id === 'suggest' && sub) return suggest(sub, JSON.parse(await read(req)));
  if (req.method === 'POST' && what === 'ai' && id === 'map') return mapSheet(JSON.parse(await read(req)).csv ?? '');
  if (req.method === 'POST' && what === 'import') return importSheet(JSON.parse(await read(req)));
  if (req.method === 'POST' && what === 'products' && id === 'bulk' && !sub) return bulkEdit(JSON.parse((await read(req)) || '{}'));
  if (req.method === 'POST' && what === 'products' && id === 'stage' && !sub) return moveStage(JSON.parse((await read(req)) || '{}'));
  if (req.method === 'POST' && what === 'export') return exportFile(JSON.parse((await read(req)) || '{}'));
  if (what === 'products' && id) {
    const list = await products();
    const at = list.findIndex((p) => p.sku === id);
    if (at < 0) throw Object.assign(new Error('No such product'), { status: 404 });
    if (req.method === 'GET') return list[at];
    if (req.method === 'PATCH') {
      const { ai = [], ...body } = JSON.parse(await read(req));
      return patchProduct(id, body, ai);
    }
  }
  throw Object.assign(new Error('Not found'), { status: 404 });
}

const read = (req) =>
  new Promise((ok, fail) => {
    let s = '';
    req.on('data', (c) => (s += c));
    req.on('end', () => ok(s));
    req.on('error', fail);
  });

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (url.pathname.startsWith('/storage/')) {
      if (IS_LOCAL) {
        const sku = url.pathname.split('/').pop()?.replace(/\.[^.]+$/, '') || 'ITEM';
        const svg = localThumbSvg(sku);
        res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'max-age=3600' });
        return res.end(svg);
      }
      const r = await fetch(`${BASE}${url.pathname}`);
      res.writeHead(r.status, { 'Content-Type': r.headers.get('content-type') ?? 'application/octet-stream', 'Cache-Control': 'max-age=3600' });
      return res.end(Buffer.from(await r.arrayBuffer()));
    }
    if (!url.pathname.startsWith('/api/')) {
      res.writeHead(404);
      return res.end();
    }
    try {
      const data = await route(req, url);
      if (data?.__file) {
        const f = data.__file;
        res.writeHead(200, { 'Content-Type': f.type, 'Content-Disposition': `attachment; filename="${f.name}"`, 'Content-Length': f.body.length });
        return res.end(f.body);
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(data));
    } catch (e) {
      res.writeHead(e.status ?? 500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: e.message, detail: e.detail ?? null }));
    }
  })
  .listen(PORT, '127.0.0.1', () => console.log(`pim-proto api on http://127.0.0.1:${PORT}`));
