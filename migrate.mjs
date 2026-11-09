// Copies Zeus's product data from Dynamics (Zeus Product + Agora PIM + material breakdown) into the PIM.
//   node migrate.mjs plan       field-by-field mapping -> dynamics/mapping.json + mapping.md (writes nothing anywhere else)
//   node migrate.mjs setup      creates field groups, fields, choice lists, the zeus_product family and the category tree
//   node migrate.mjs copy [n|SKU,SKU]   copies n real products (default 50) or the listed ones, disabled, with images and files
// Dynamics is only ever read.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { pathOf, setIn } from './web/pim.js';

const file = (name) => new URL(`./dynamics/${name}`, import.meta.url);
const readJson = (name) => JSON.parse(readFileSync(file(name), 'utf8'));
const FV = '@OData.Community.Display.V1.FormattedValue';

export const slug = (s) =>
  String(s ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 50);

/** Gives each item a code unique within the list: slug of its label, then _2, _3… */
export function uniqueCodes(items, labelOf, fallback) {
  const used = new Set();
  return items.map((it) => {
    const base = slug(labelOf(it)) || fallback(it);
    let code = base;
    for (let i = 2; used.has(code); i++) code = `${base}_${i}`;
    used.add(code);
    return code;
  });
}

/** Dynamics fields that land on fields the PIM already has. */
export const STANDARD = {
  'zp_product.zp_name': 'sku',
  'zp_product.zp_stockshortdescription': 'name',
  'zp_product.zp_stocklongdescription': 'short_description',
  'zp_product.zp_productdescription': 'description',
  'zc_agorapim.zc_slug': 'url_key',
  'zc_agorapim.zc_metatitle': 'meta_title',
  'zc_agorapim.zc_metadescription': 'meta_description',
};
/** Product lookups that become the category tree instead of fields. */
export const TREE = { zc_division: 0, zc_classgroup: 1, zc_newcategory: 2, zc_subcategory: 3 };
const JOIN_KEYS = new Set(['zc_agorapim.zc_zeusproduct', 'zc_agorapim.zc_product']);
const LAYOUT_ONLY = /sectionheaderdummy$/;
/** Pricing is out of scope for the PIM (ERP / pricing module owns it, decided 2026-11-02). */
const PRICING = /price|cost|currency/i;
const RESERVED = new Set(['channel', 'locale', 'sku', 'type', 'parent', 'attribute_family', 'attribute_family_id', 'configurable_attributes', 'categories', 'up_sells', 'cross_sells', 'related_products', 'status']);

export const GROUPS = [
  ['media', 'Media', /pic\d/],
  ['zeus_web', 'Web shop (Agora)', /^@agora/],
  ['zeus_packaging', 'Packaging', /packaging|pallettype/],
  ['zeus_compliance', 'Compliance & certification', /eudr|singleuseplastic|affectedbysup|fcm|certif|comply|brccert|fsc|spacert|tricert|legislat|caution|allergen|claims|disrequired|specialattribute|abys/],
  ['sustainability', 'Sustainability', /co2|recycl|enviorn|disposal|virgin|materialbreakdown|repak|productionprocess/],
  ['zeus_trade', 'Trade & customs', /intrastat|ntrastat|commodity|deliveryterms|transport|natureoftransaction|portoforigin|secondaryport|countryoforigin|factorylocation/],
  ['zeus_supplier', 'Supplier & buying', /supplier|buyer|salesperson|salesrep|categorymanager|zeusentity|leadperiod/],
  ['zeus_cost', 'Cost & stock levels', /cost|price|minimumstock|maximumstock|recorderlevel|vaterate|currency/],
  ['logistics', 'Logistics', /case|pallet|layer|inner|weight|mass|dimension|volume|thick|unit|shape|capacity|baseum|uom|shelflife|storage|temperature/],
  ['zeus_documents', 'Documents', /sheet|sharepoint|review|revision|canvasapp/],
  ['zeus_classification', 'Classification', /category|group|application|materialtype|stockdepartment|division|classgroup|composability|webopenitem|brand|color|material/],
  ['general', 'General', /.*/],
];
/** The order the product page shows the groups in. */
export const TAB_ORDER = ['general', 'zeus_classification', 'zeus_supplier', 'logistics', 'zeus_packaging', 'zeus_compliance', 'sustainability', 'zeus_trade', 'zeus_cost', 'zeus_documents', 'zeus_web', 'media'];

/** Extra columns read for a reference list: shown only when a name is repeated or missing. */
export const LABEL_EXTRA = {
  cr31c_vwportalcommoditycode: ['cr31c_name'],
  cr31c_rit_vwportalbuyer: ['cr31c_code', '_cr744_entity_code_value'],
  rit_productcategory: ['_rit_classgroup_value'],
  rit_productsubcategory: ['_rit_category_value'],
  rit_productapplication: ['_zc_nsubcategory_value'],
  rit_productmaterialtype: ['_zc_newsubcategory_value', '_zc_newcategory_value', '_cr744_division_value'],
};

/**
 * Options for a reference list. Codes come from the Dynamics id, so renaming a record in Dynamics never breaks
 * the link; labels are the record name, with its parent or code added when the name alone is repeated or empty.
 */
export function lookupOptions(rows, d, table) {
  const extra = (r) => (LABEL_EXTRA[table] ?? []).map((k) => r[`${k}${FV}`] ?? r[k]).filter(Boolean).join(' · ');
  const name = (r) => (table === 'cr31c_vwportalcommoditycode' ? `${r.cr31c_code ?? ''} ${r.cr31c_name ?? ''}` : String(r[d.title] ?? '')).trim();
  const counts = new Map();
  for (const r of rows) counts.set(name(r).toLowerCase(), (counts.get(name(r).toLowerCase()) ?? 0) + 1);
  return rows.map((r) => {
    const n = name(r) === '0' ? '' : name(r); // the PIM (PHP) drops a "0" label as empty
    const label = !n ? extra(r) || r[d.key] : counts.get(n.toLowerCase()) > 1 && extra(r) ? `${n} (${extra(r)})` : n;
    return { value: r[d.key], code: `r${r[d.key].replace(/-/g, '').slice(0, 16)}`, label };
  });
}

const groupOf = (table, field) => GROUPS.find(([, , re]) => re.test(table === 'zc_agorapim' ? '@agora' : field))[0];

/** Agora tab content holds HTML. */
const RICH = /tabbedcontent\d+content$/;
const SIMPLE = { String: ['text'], Memo: ['textarea'], Boolean: ['boolean'], DateTime: ['date'], Decimal: ['text', 'decimal'], Double: ['text', 'decimal'], Money: ['text', 'decimal'], Integer: ['text', 'number'], BigInt: ['text', 'number'] };

/**
 * The field-by-field mapping. Pure: schema in, mapping out.
 * kind: standard | value | choice | lookup (option list from a reference table) | text-lookup (display name) | image | file | category | breakdown
 */
export function plan(schema, existing) {
  const byTable = new Map(schema.tables.map((t) => [t.table, t]));
  const used = new Set([...existing, ...RESERVED]);
  const codeFor = (table, field) => {
    let base = field.replace(/^(zp_attribute_|attriibute_|zp_|zc_|cr744_|cr31c_|rit_)/, '').replace(/^attriibute_/, '');
    if (table === 'zc_agorapim') base = `web_${base}`;
    let code = used.has(base) ? `zeus_${base}` : base;
    for (let i = 2; used.has(code); i++) code = `zeus_${base}_${i}`;
    used.add(code);
    return code;
  };
  const fields = [];
  const dropped = [];
  for (const table of ['zp_product', 'zc_agorapim']) {
    for (const f of byTable.get(table).fields) {
      const key = `${table}.${f.field}`;
      const base = { source: key, name: f.name, dynamicsType: f.type };
      if (STANDARD[key]) {
        fields.push({ ...base, kind: 'standard', code: STANDARD[key] });
        continue;
      }
      if (table === 'zp_product' && f.field in TREE) {
        fields.push({ ...base, kind: 'category', level: TREE[f.field], lookup: f.to[0] });
        continue;
      }
      const reason = !f.custom
        ? 'Dynamics system field'
        : /deprecated/i.test(f.name)
          ? 'Marked (Deprecated) in Dynamics'
          : JOIN_KEYS.has(key)
            ? 'Join key between Agora PIM and Zeus Product'
            : LAYOUT_ONLY.test(key)
              ? 'Screen layout helper, holds no data'
              : PRICING.test(`${f.field} ${f.name}`)
                ? 'Pricing is out of scope for the PIM (ERP / pricing module)'
                : null;
      if (reason) {
        dropped.push({ ...base, reason });
        continue;
      }
      const group = groupOf(table, f.field);
      const label = f.name || f.field;
      if (f.type === 'Uniqueidentifier' && /pic\d+id$/.test(f.field)) {
        const column = f.field.slice(0, -2);
        fields.push({ ...base, kind: 'image', column, code: codeFor(table, column), type: 'image', label: `High resolution picture ${column.at(-1)}`, group });
      } else if (f.choices) {
        const codes = uniqueCodes(f.choices, (c) => c.label, (c) => `v${c.value}`);
        const options = f.choices.map((c, i) => ({ value: c.value, code: codes[i], label: c.label }));
        fields.push({ ...base, kind: 'choice', code: codeFor(table, f.field), type: f.type === 'Virtual' ? 'multiselect' : 'select', label, group, options });
      } else if (f.type === 'Virtual') {
        fields.push({ ...base, kind: 'file', code: codeFor(table, f.field), type: 'file', label, group: 'zeus_documents' });
      } else if (f.type === 'Lookup' || f.type === 'Owner' || f.type === 'Customer') {
        const inSchema = byTable.get(f.to?.[0]);
        fields.push(
          inSchema
            ? { ...base, kind: 'lookup', code: codeFor(table, f.field), type: 'select', label, group, lookup: inSchema.table, title: inSchema.title }
            : { ...base, kind: 'text-lookup', code: codeFor(table, f.field), type: 'text', label, group, note: `Name of the linked ${f.to?.join('/') ?? 'record'}` },
        );
      } else if (SIMPLE[f.type]) {
        const [type, validation] = RICH.test(f.field) ? ['textarea'] : SIMPLE[f.type];
        fields.push({ ...base, kind: 'value', code: codeFor(table, f.field), type, ...(validation && { validation }), ...(RICH.test(f.field) && { wysiwyg: true }), label, group });
      } else dropped.push({ ...base, reason: `No matching field type for ${f.type}` });
    }
  }
  fields.push({
    source: 'zp_zeusproductmaterialbreakdown (child rows)',
    name: 'Material breakdown, one line per material',
    dynamicsType: 'Table',
    kind: 'breakdown',
    code: codeFor('zp_product', 'materialbreakdown_detail'),
    type: 'textarea',
    label: 'Material breakdown (detail)',
    group: 'sustainability',
  });
  return { fields, dropped };
}

export function mappingMarkdown({ fields, dropped }, notes) {
  const target = (f) =>
    f.kind === 'category' ? `category tree, level ${f.level + 1}` : f.kind === 'standard' ? `\`${f.code}\` (existing)` : `\`${f.code}\` ${f.type}${f.validation ? ` (${f.validation} only)` : ''}`;
  const how = (f) =>
    ({
      choice: `${f.options?.length} choices`,
      lookup: `choice list from \`${f.lookup}\``,
      'text-lookup': f.note,
      image: 'image copied',
      file: 'file copied',
      breakdown: 'material · category · % · virgin/recycled · country',
    })[f.kind] ?? '';
  const out = [
    '# Zeus PIM: Dynamics → PIM field mapping',
    '',
    `${fields.length} fields carried over, ${dropped.length} left out. Review the groups and the left-out list; everything else is mechanical.`,
    '',
    ...notes.map((n) => `- ${n}`),
    '',
    '| Dynamics field | Dynamics name | Dynamics type | PIM field | Group | How |',
    '|---|---|---|---|---|---|',
    ...fields.map((f) => `| \`${f.source}\` | ${f.name} | ${f.dynamicsType} | ${target(f)} | ${f.group ?? ''} | ${how(f)} |`),
    '',
    '## Left out',
    '',
    '| Dynamics field | Dynamics name | Why |',
    '|---|---|---|',
    ...dropped.map((d) => `| \`${d.source}\` | ${d.name} | ${d.reason} |`),
  ];
  return out.join('\n');
}

const NOTES = [
  'Category tree: Division → Class Group → Category → Sub-Category (the `rit_` tables); each product sits in its deepest filled level.',
  'Numbers become text fields that only accept numbers: the PIM has no plain number type.',
  'Prices, costs and currency are left out: pricing is owned by ERP / the pricing module.',
  'Buyer, sales representative and supplier account point outside the product data, so the PIM keeps their names as text.',
  'Not carried yet: the Supplier Stock Registration approval stages (they belong in the approval workflow), the raw-material recipe table (0 rows), and Dynamics’ own Product table (64 rows, only linked from Agora).',
];

async function planCmd() {
  const { all } = await import('./unopim.mjs');
  // Fields an earlier setup created are ours, not clashes, so re-planning keeps their codes.
  const ours = new Set(existsSync(file('created.json')) ? readJson('created.json') : []);
  const existing = new Set((await all('attributes')).map((a) => a.code).filter((c) => !ours.has(c)));
  const mapping = plan(readJson('schema.json'), existing);
  writeFileSync(file('mapping.json'), JSON.stringify(mapping, null, 2));
  writeFileSync(file('mapping.md'), mappingMarkdown(mapping, NOTES));
  console.log(`mapping: ${mapping.fields.length} fields, ${mapping.dropped.length} left out -> dynamics/mapping.md`);
  return mapping;
}

/** Entity set names and primary keys, read once from Dynamics. */
async function tables(get) {
  const defs = (await get('EntityDefinitions?$select=LogicalName,EntitySetName,PrimaryIdAttribute,PrimaryNameAttribute')).value;
  return Object.fromEntries(defs.map((d) => [d.LogicalName, { set: d.EntitySetName, key: d.PrimaryIdAttribute, title: d.PrimaryNameAttribute }]));
}

async function setupCmd() {
  const { uno, all } = await import('./unopim.mjs');
  const { connect } = await import('./dynamics.mjs');
  const { get, getAll } = await connect();
  const defs = await tables(get);
  const mapping = existsSync(file('mapping.json')) ? readJson('mapping.json') : await planCmd();
  const own = mapping.fields.filter((f) => f.type && f.kind !== 'standard');

  const groups = new Set((await all('attribute-groups')).map((g) => g.code));
  for (const [code, label] of GROUPS)
    if (!groups.has(code) && own.some((f) => f.group === code)) await uno('attribute-groups', { method: 'POST', body: JSON.stringify({ code, labels: { en_US: label } }) });

  const attrs = new Set((await all('attributes')).map((a) => a.code));
  const optionMap = {};
  for (const [i, f] of own.entries()) {
    if (!attrs.has(f.code))
      await uno('attributes', {
        method: 'POST',
        body: JSON.stringify({ code: f.code, type: f.type, labels: { en_US: f.label }, ...(f.validation && { validation: f.validation }), ...(f.wysiwyg && { enable_wysiwyg: true }), is_required: false, is_unique: false, value_per_locale: false, value_per_channel: false, position: i + 1 }),
      });
    let options = f.options;
    if (f.kind === 'lookup') {
      const d = defs[f.lookup];
      const rows = await getAll(`${d.set}?$select=${[d.key, d.title, ...(LABEL_EXTRA[f.lookup] ?? [])].join(',')}`);
      options = lookupOptions(rows, d, f.lookup).sort((a, b) => a.label.localeCompare(b.label));
    }
    if (!options) continue;
    optionMap[f.code] = Object.fromEntries(options.map((o) => [o.value, o.code]));
    const have = new Map(((await uno(`attributes/${f.code}/options`)) ?? []).map((o) => [o.code, o.labels?.en_US]));
    const rows = options.map((o, j) => ({ code: o.code, sort_order: j + 1, labels: { en_US: o.label } }));
    // Reference-list codes are Dynamics ids (unique across fields), so they can be upserted to pick up renamed records;
    // the PIM's update finds options by code across all fields, so short choice codes like "yes" are only ever added.
    const send = f.kind === 'lookup' ? rows.filter((o) => have.get(o.code) !== o.labels.en_US) : rows.filter((o) => !have.has(o.code));
    for (let j = 0; j < send.length; j += 100)
      await uno(`attributes/${f.code}/options`, { method: f.kind === 'lookup' ? 'PUT' : 'POST', body: JSON.stringify(send.slice(j, j + 100)) });
    process.stdout.write('.');
  }
  writeFileSync(file('options.json'), JSON.stringify(optionMap, null, 2));
  writeFileSync(file('created.json'), JSON.stringify(own.map((f) => f.code)));

  const standard = ['sku', 'name', 'url_key', 'short_description', 'description', 'meta_title', 'meta_description'];
  const family = {
    code: 'zeus_product',
    labels: { en_US: 'Zeus product' },
    attribute_groups: TAB_ORDER.map((code, position) => ({
      code,
      position: position + 1,
      custom_attributes: [...(code === 'general' ? standard : []), ...own.filter((f) => f.group === code).map((f) => f.code)].map((c, i) => ({ code: c, position: i + 1 })),
    })).filter((g) => g.custom_attributes.length),
  };
  const families = new Set((await all('families')).map((x) => x.code));
  if (families.has('zeus_product')) await uno('families/zeus_product', { method: 'PUT', body: JSON.stringify(family) });
  else await uno('families', { method: 'POST', body: JSON.stringify(family) });

  const cats = new Set((await all('categories')).map((c) => c.code));
  const make = async (code, parent, name) => {
    if (!cats.has(code)) await uno('categories', { method: 'POST', body: JSON.stringify({ code, parent, additional_data: { locale_specific: { en_US: { name } } } }) });
    cats.add(code);
  };
  await make('zeus', 'root', 'Zeus');
  const levels = [
    ['rit_divisionmaster', []],
    ['rit_productclassgroup', ['_rit_division_value']],
    ['rit_productcategory', ['_rit_classgroup_value', '_rit_division_value']],
    ['rit_productsubcategory', ['_rit_category_value', '_rit_classgroup_value', '_rit_division_value']],
  ];
  const catMap = {};
  for (const [lvl, [t, parents]] of levels.entries()) {
    const d = defs[t];
    for (const r of await getAll(`${d.set}?$select=${[d.key, d.title, ...parents].join(',')}`)) {
      const code = `z${lvl}_${slug(r[d.title]).slice(0, 40)}_${r[d.key].slice(0, 6)}`;
      const parent = parents.map((p) => catMap[r[p]]).find(Boolean) ?? 'zeus';
      await make(code, parent, r[d.title] ?? code);
      catMap[r[d.key]] = code;
    }
    process.stdout.write('|');
  }
  writeFileSync(file('categories.json'), JSON.stringify(catMap, null, 2));
  console.log(`\nsetup done: ${own.length} fields, family zeus_product, ${Object.keys(catMap).length} categories`);
}

/** One PIM value from a Dynamics record, or undefined when there is nothing to copy. */
export function valueOf(f, rec, ctx) {
  const field = f.source.split('.')[1];
  if (f.kind === 'lookup' || f.kind === 'text-lookup') {
    const id = rec[`_${field}_value`];
    if (!id) return undefined;
    return f.kind === 'lookup' ? ctx.options[f.code]?.[id] : rec[`_${field}_value${FV}`];
  }
  const v = rec[field];
  if (v == null || v === '') return undefined;
  if (f.kind === 'choice') {
    const codes = String(v)
      .split(',')
      .map((x) => ctx.options[f.code]?.[Number(x)])
      .filter(Boolean);
    return f.type === 'multiselect' ? codes.join(',') || undefined : codes[0]; // the PIM API takes multi-choice values as one comma list
  }
  if (f.dynamicsType === 'Boolean') return String(v);
  if (f.dynamicsType === 'DateTime') return String(v).slice(0, 10);
  return String(v);
}

export function breakdownText(rows) {
  return rows
    .map((r) =>
      [
        r[`_zp_material_value${FV}`],
        r[`_zp_category_value${FV}`] && `(${r[`_zp_category_value${FV}`]})`,
        r.zp_breakdown != null && `${r.zp_breakdown}%`,
        r[`zp_virginorrecycled${FV}`],
        r[`_zp_countryoforigin_value${FV}`],
      ]
        .filter(Boolean)
        .join(' '),
    )
    .join('\n');
}

async function copyCmd(n, skus) {
  const { uno, all } = await import('./unopim.mjs');
  const { connect } = await import('./dynamics.mjs');
  const { get, getAll, bytes } = await connect();
  const { fields } = readJson('mapping.json');
  const ctx = { options: readJson('options.json') };
  const catMap = readJson('categories.json');
  const channels = (await all('channels')).filter((c) => c.locales.includes('en_US'));
  const attrs = new Map((await all('attributes')).map((a) => [a.code, a]));

  const agora = await getAll('zc_agorapims');
  const agoraOf = new Map(agora.filter((a) => a._zc_zeusproduct_value).map((a) => [a._zc_zeusproduct_value, a]));
  const half = Math.ceil(n / 2);
  const picked = n === Infinity
    ? await getAll('zp_products?$filter=statecode eq 0')
    : skus
    ? await Promise.all(skus.map(async (sku) => (await get(`zp_products?$filter=zp_name eq '${sku.replace(/'/g, "''")}'`)).value[0]))
    : [
        ...(await Promise.all([...agoraOf.keys()].slice(0, half).map((id) => get(`zp_products(${id})`).catch(() => null)))),
        ...(await get(`zp_products?$filter=statecode eq 0 and _zc_subcategory_value ne null&$top=${n}`)).value,
      ];
  const seen = new Set();
  const records = picked.filter((r) => r?.zp_name && !seen.has(r.zp_productid) && seen.add(r.zp_productid)).slice(0, skus ? Infinity : n);
  const breakdownOf = Map.groupBy(await getAll('zp_zeusproductmaterialbreakdowns'), (r) => r._zp_product_value);
  const existing = new Set((await all('products')).map((p) => p.sku));
  // A full run resumes: products already copied by an earlier full run are skipped.
  const reportFile = n === Infinity ? 'copy-report-all.json' : 'copy-report.json';
  const done = n === Infinity && existsSync(file(reportFile)) ? readJson(reportFile).filter((r) => r.ok) : [];
  const skip = new Set(done.map((r) => r.sku));
  const report = [...done];
  const save = () => writeFileSync(file(reportFile), JSON.stringify(report, null, 2));
  console.log(`${records.length} products, ${skip.size} already copied`);
  const one = async (rec) => {
    if (skip.has(rec.zp_name.trim())) return;
    if (report.length % 100 === 0) save();
    const sku = rec.zp_name.trim();
    const web = agoraOf.get(rec.zp_productid);
    let values = { common: { sku } };
    // Language/channel-specific values go to every channel that has English, so each channel shows the same Dynamics text.
    const put = (code, v) => {
      const a = attrs.get(code);
      if (!a || v === undefined) return;
      for (const c of a.value_per_channel ? channels : [channels[0]]) values = setIn(values, pathOf(a, c.code, 'en_US'), v);
    };
    const tree = [];
    const media = [];
    for (const f of fields) {
      const src = f.source.startsWith('zc_agorapim.') ? web : rec;
      if (f.kind === 'breakdown' || !src) continue;
      if (f.kind === 'category') {
        tree[f.level] = catMap[src[`_${f.source.split('.')[1]}_value`]];
        continue;
      }
      if (f.kind === 'image' || f.kind === 'file') {
        if (src[f.source.split('.')[1]]) media.push(f);
        continue;
      }
      if (f.code === 'sku') continue;
      put(f.code, f.kind === 'standard' ? valueOf({ ...f, kind: 'value' }, src, ctx) : valueOf(f, src, ctx));
    }
    if (!values.common.url_key) put('url_key', slug(sku).replace(/_/g, '-'));
    const rows = breakdownOf.get(rec.zp_productid) ?? [];
    const breakdown = fields.find((f) => f.kind === 'breakdown');
    if (rows.length) put(breakdown.code, breakdownText(rows));
    const deepest = tree.filter(Boolean).at(-1);
    if (deepest) values.categories = [deepest];

    const result = { sku, web: !!web, fields: leaves(values).length, category: deepest ?? null, media: [] };
    // Dynamics/Agora reuse slugs; the PIM needs them unique, so a taken one gets the stock code appended.
    const write = () =>
      existing.has(sku)
        ? uno(`products/${encodeURIComponent(sku)}`, { method: 'PATCH', body: JSON.stringify({ family: 'zeus_product', values }) })
        : uno('products', { method: 'POST', body: JSON.stringify({ status: false, parent: null, family: 'zeus_product', values }) }).then(() => existing.add(sku));
    try {
      await write().catch((e) => {
        if (!e.detail?.errors?.['common.url_key']) throw e;
        values = setIn(values, ['common', 'url_key'], `${values.common.url_key}-${slug(sku).replace(/_/g, '-')}`);
        result.urlKeyChanged = values.common.url_key;
        return write();
      });
      result.ok = true;
    } catch (e) {
      result.ok = false;
      result.error = e.detail?.errors ? JSON.stringify(e.detail.errors).slice(0, 400) : e.message;
      report.push(result);
      return;
    }
    for (const f of media) {
      const column = f.kind === 'image' ? f.column : f.source.split('.')[1];
      const data = await bytes(`zp_products(${rec.zp_productid})/${column}/$value${f.kind === 'image' ? '?size=full' : ''}`).catch(() => null);
      if (!data?.length) continue;
      const form = new FormData();
      form.append('sku', sku);
      form.append('attribute', f.code);
      form.append('file', new Blob([data]), rec[`${column}_name`] ?? `${f.code}.jpg`);
      const up = await uno('media-files/product', { method: 'POST', body: form }).then(() => 'ok', (e) => e.message);
      result.media.push(`${f.code}: ${up}`);
    }
    report.push(result);
    process.stdout.write(result.ok ? '.' : 'x');
  };
  // A few products at a time: the PIM handles parallel saves, and 429s are retried in uno().
  const queue = [...records];
  await Promise.all(Array.from({ length: Number(process.env.COPY_PARALLEL) || 4 }, async () => {
    while (queue.length) await one(queue.shift());
  }));
  save();
  const ok = report.filter((r) => r.ok).length;
  console.log(`\ncopied ${ok}/${report.length} (with web-shop data: ${report.filter((r) => r.ok && r.web).length}) -> dynamics/${reportFile}`);
}

const leaves = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.values(v).flatMap(leaves) : [v]);

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, n] = process.argv.slice(2);
  const run = { plan: planCmd, setup: setupCmd, copy: () => (n === 'all' ? copyCmd(Infinity) : /^\d*$/.test(n ?? '') ? copyCmd(Number(n) || 50) : copyCmd(0, n.split(','))) }[cmd];
  if (!run) console.log('usage: node migrate.mjs plan | setup | copy [n | all | SKU,SKU]');
  else run().catch((e) => (console.error(e.message, e.detail ? JSON.stringify(e.detail).slice(0, 600) : ''), process.exit(1)));
}
