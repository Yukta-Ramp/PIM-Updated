// Self-check for the shared rules: node check.mjs
import assert from 'node:assert/strict';
import { gtinValid, parseCsv, issuesOf } from './web/pim.js';

assert.equal(gtinValid('4006381333931'), true);
assert.equal(gtinValid('4006381333932'), false);
assert.equal(gtinValid('96385074'), true);
assert.equal(gtinValid('036000291452'), true);
assert.equal(gtinValid('12345'), false);

const c = parseCsv('SKU;Title;Notes\r\nA1;"Lamp, big";"say ""hi"""\r\n\r\nA2;Chair;\n');
assert.deepEqual(c.headers, ['SKU', 'Title', 'Notes']);
assert.deepEqual(c.rows, [['A1', 'Lamp, big', 'say "hi"'], ['A2', 'Chair', '']]);

const attrs = [
  { code: 'name', type: 'text', is_required: true, value_per_locale: true, value_per_channel: true },
  { code: 'ean', type: 'text' },
  { code: 'price', type: 'price', is_required: true, value_per_channel: true, value_per_locale: true },
];
const meta = {
  families: [{ code: 'f', attribute_groups: [{ custom_attributes: attrs.map(({ code }) => ({ code })) }] }],
  channels: [{ code: 'web', currencies: ['EUR'] }],
  attrs: new Map(attrs.map((a) => [a.code, a])),
  labelOf: (a) => a.code,
};
const issues = issuesOf({ family: 'f', values: { common: { ean: '4006381333932' } } }, meta, 'web', 'en_US');
assert.deepEqual(issues.filter((i) => i.level === 'block').map((i) => i.code), ['name', 'ean', 'price']);
console.log('ok');

const { cleanSuggestions } = await import('./web/pim.js');
const targets = [
  { code: 'name', type: 'text', value_per_locale: true, value_per_channel: true },
  { code: 'color', type: 'select' },
  { code: 'features', type: 'multiselect' },
];
const now = { name: 'Lamp' };
const kept = cleanSuggestions(
  [
    { code: 'name', value: 'Lamp', why: 'same' },
    { code: 'name', value: ' Arc lamp ', why: 'better' },
    { code: 'weight', value: '3kg' },
    { code: 'color', value: 'purple-ish' },
    { code: 'color', value: ['black', 'white'] },
    { code: 'features', value: ['dimmer', 'made-up'] },
  ],
  targets,
  { color: ['black', 'white'], features: ['dimmer'] },
  (a) => now[a.code],
  'web',
  'en_US',
);
assert.deepEqual(kept.map((k) => [k.code, k.value]), [['name', 'Arc lamp'], ['color', 'black'], ['features', ['dimmer']]]);
assert.equal(kept[0].key, 'channel_locale_specific/web/en_US/name');
assert.deepEqual(cleanSuggestions('nonsense', targets, {}, () => null, 'web', 'en_US'), []);
console.log('suggestions ok');

const { summarise, markdown } = await import('./dynamics.mjs');
const L = (s) => ({ UserLocalizedLabel: { Label: s } });
const ent = (t, attrs, m2o = [], m2m = []) => ({ LogicalName: t, DisplayName: L(t), IsCustomEntity: true, PrimaryIdAttribute: `${t}id`, PrimaryNameAttribute: 'name', Attributes: attrs, ManyToOneRelationships: m2o, ManyToManyRelationships: m2m });
const s = summarise(
  [
    ent('zeus_item', [{ LogicalName: 'zeus_colour', DisplayName: L('Colour'), AttributeType: 'Picklist', IsCustomAttribute: true, RequiredLevel: { Value: 'ApplicationRequired' } }, { LogicalName: 'zeus_familyname', AttributeOf: 'zeus_family' }],
      [{ SchemaName: 'r1', ReferencingEntity: 'zeus_item', ReferencingAttribute: 'zeus_family', ReferencedEntity: 'zeus_family' }, { SchemaName: 'r2', ReferencingEntity: 'zeus_item', ReferencingAttribute: 'ownerid', ReferencedEntity: 'systemuser' }],
      [{ SchemaName: 'm1', Entity1LogicalName: 'zeus_item', Entity2LogicalName: 'zeus_family', IntersectEntityName: 'zeus_x' }]),
    ent('zeus_family', [], [], [{ SchemaName: 'm1', Entity1LogicalName: 'zeus_item', Entity2LogicalName: 'zeus_family', IntersectEntityName: 'zeus_x' }]),
  ],
  { 'zeus_item.zeus_colour': [{ value: 1, label: 'Red' }] },
);
assert.equal(s.tables[0].fields.length, 1);
assert.deepEqual(s.tables[0].fields[0], { field: 'zeus_colour', name: 'Colour', type: 'Picklist', custom: true, required: true, choices: [{ value: 1, label: 'Red' }] });
assert.deepEqual(s.links.map((l) => l.name), ['r1', 'm1']);
assert.match(markdown(s), /zeus_family \|\|--o\{ zeus_item : "zeus_family"/);
console.log('dynamics ok');

const m = await import('./migrate.mjs');
assert.deepEqual(m.uniqueCodes([{ l: 'Red' }, { l: 'red' }, { l: '' }], (x) => x.l, () => 'v0'), ['red', 'red_2', 'v0']);
const schema = {
  tables: [
    { table: 'zp_product', title: 'zp_name', fields: [
      { field: 'zp_name', name: 'Zeus Stock Code', type: 'String', custom: true },
      { field: 'zp_attribute_color', name: 'Color', type: 'String', custom: true },
      { field: 'zp_attribute_casequantity', name: 'Case Quantity', type: 'Integer', custom: true },
      { field: 'zp_attribute_material', name: '(Deprecated)Material', type: 'String', custom: true },
      { field: 'createdon', name: 'Created On', type: 'DateTime', custom: false },
      { field: 'zp_status', name: 'Status', type: 'Picklist', custom: true, choices: [{ value: 1, label: 'Live' }, { value: 2, label: 'On hold' }] },
      { field: 'zp_attribute_certifications', name: 'Certifications', type: 'Virtual', custom: true, choices: [{ value: 7, label: 'FSC' }, { value: 8, label: 'BRC' }] },
      { field: 'zp_attribute_countryoforigin', name: 'Country of Origin', type: 'Lookup', custom: true, to: ['cr31c_rit_portalorigincountry'] },
      { field: 'zp_buyer', name: 'Buyer', type: 'Lookup', custom: true, to: ['systemuser'] },
      { field: 'zc_division', name: 'Division', type: 'Lookup', custom: true, to: ['rit_divisionmaster'] },
      { field: 'zp_attribute_highresolutionpic1id', name: '', type: 'Uniqueidentifier', custom: true },
    ] },
    { table: 'zc_agorapim', fields: [{ field: 'zc_slug', name: 'Slug', type: 'String', custom: true }, { field: 'zc_tag1', name: 'Tag 1', type: 'String', custom: true }, { field: 'zc_zeusproduct', name: 'Zeus Product', type: 'Lookup', custom: true, to: ['zp_product'] }] },
    { table: 'cr31c_rit_portalorigincountry', title: 'cr31c_name', fields: [] },
  ],
};
const mp = m.plan(schema, new Set(['color', 'status']));
const by = Object.fromEntries(mp.fields.map((f) => [f.source, f]));
assert.equal(by['zp_product.zp_name'].code, 'sku');
assert.equal(by['zp_product.zp_attribute_color'].code, 'zeus_color');
assert.deepEqual([by['zp_product.zp_attribute_casequantity'].type, by['zp_product.zp_attribute_casequantity'].validation, by['zp_product.zp_attribute_casequantity'].group], ['text', 'number', 'logistics']);
assert.equal(by['zp_product.zp_status'].code, 'zeus_status');
assert.equal(by['zp_product.zp_attribute_certifications'].type, 'multiselect');
assert.equal(by['zp_product.zp_attribute_countryoforigin'].kind, 'lookup');
assert.equal(by['zp_product.zp_buyer'].kind, 'text-lookup');
assert.equal(by['zp_product.zc_division'].kind, 'category');
assert.deepEqual([by['zp_product.zp_attribute_highresolutionpic1id'].kind, by['zp_product.zp_attribute_highresolutionpic1id'].code], ['image', 'highresolutionpic1']);
assert.deepEqual([by['zc_agorapim.zc_slug'].code, by['zc_agorapim.zc_tag1'].code, by['zc_agorapim.zc_tag1'].group], ['url_key', 'web_tag1', 'zeus_web']);
assert.deepEqual(mp.dropped.map((d) => d.reason), ['Marked (Deprecated) in Dynamics', 'Dynamics system field', 'Join key between Agora PIM and Zeus Product']);
const ctx = { options: { zeus_status: { 1: 'live', 2: 'on_hold' }, certifications: { 7: 'fsc', 8: 'brc' }, countryoforigin: { 'g-1': 'ireland' } } };
const FVk = '@OData.Community.Display.V1.FormattedValue';
const rec = { zp_status: 2, zp_attribute_certifications: '7,8', _zp_attribute_countryoforigin_value: 'g-1', _zp_buyer_value: 'u-1', [`_zp_buyer_value${FVk}`]: 'Ann Buyer', zp_attribute_casequantity: 12 };
assert.equal(m.valueOf(by['zp_product.zp_status'], rec, ctx), 'on_hold');
assert.equal(m.valueOf(by['zp_product.zp_attribute_certifications'], rec, ctx), 'fsc,brc');
assert.equal(m.valueOf(by['zp_product.zp_attribute_countryoforigin'], rec, ctx), 'ireland');
assert.equal(m.valueOf(by['zp_product.zp_buyer'], rec, ctx), 'Ann Buyer');
assert.equal(m.valueOf(by['zp_product.zp_attribute_casequantity'], rec, ctx), '12');
assert.equal(m.valueOf(by['zp_product.zp_attribute_color'], rec, ctx), undefined);
assert.equal(m.breakdownText([{ [`_zp_material_value${FVk}`]: 'Paper', zp_breakdown: 60, [`zp_virginorrecycled${FVk}`]: 'Recycled' }]), 'Paper 60% Recycled');
console.log('migrate ok');

const opts = m.lookupOptions(
  [
    { id: 'aaaaaaaa-1111-2222-3333-444444444444', nm: 'BAGS', '_rit_classgroup_value@OData.Community.Display.V1.FormattedValue': 'Retail' },
    { id: 'bbbbbbbb-1111-2222-3333-444444444444', nm: 'Bags', '_rit_classgroup_value@OData.Community.Display.V1.FormattedValue': 'Catering' },
    { id: 'cccccccc-1111-2222-3333-444444444444', nm: 'Cups' },
    { id: 'dddddddd-1111-2222-3333-444444444444', nm: null },
    { id: 'eeeeeeee-1111-2222-3333-444444444444', nm: '0', '_rit_classgroup_value@OData.Community.Display.V1.FormattedValue': 'Retail' },
  ],
  { key: 'id', title: 'nm' },
  'rit_productcategory',
);
assert.deepEqual(opts.map((o) => o.label), ['BAGS (Retail)', 'Bags (Catering)', 'Cups', 'dddddddd-1111-2222-3333-444444444444', 'Retail']);
assert.equal(opts[0].code, 'raaaaaaaa11112222');
console.log('lookup options ok');

{
  const { applyRules } = await import('./web/zeus.js');
  const A = (code, type = 'text', scoped = false) => [code, { code, type, value_per_channel: scoped, value_per_locale: scoped }];
  const attrs = new Map([
    A('productdimensionl'), A('productdimensionw'), A('productdimensionh'), A('productdimensions'), A('zeus_brand'), A('zeus_color'), A('thickness'),
    A('name', 'text', true), A('short_description', 'textarea', true), A('description', 'textarea', true), A('netmass'), A('grossweight'), A('volumebaseum'),
    A('infosheetrevno'), A('infosheetrevreason'), A('revisiondate', 'date'), A('zeus_status', 'select'), A('supplieraccount'), A('web_webopenitem', 'boolean'),
  ]);
  const scopes = [['default', 'en_US'], ['ecommerce', 'en_US']];
  const run = (before, edits) => applyRules({ before, edits, attrs, scopes, today: '2026-11-02' });
  const before = { common: { zeus_brand: 'Agora', thickness: 'N/A', infosheetrevno: '3', infosheetrevreason: 'old', volumebaseum: '0,5' }, channel_locale_specific: { default: { en_US: { name: 'Cup 8oz' } } } };

  let r = run(before, { common: { productdimensionl: '30', productdimensionw: '20', productdimensionh: '10' } });
  assert.equal(r.values.common.productdimensions, '30x20x10');
  assert.deepEqual(r.errors, []);

  r = run(before, { common: { zeus_color: 'White' } });
  assert.equal(r.values.channel_locale_specific.ecommerce.en_US.short_description, 'Agora White Cup 8oz', 'N/A parts are skipped');

  r = run(before, { channel_locale_specific: { default: { en_US: { description: 'new spec' } } } });
  assert.equal(r.errors[0].code, 'infosheetrevreason', 'spec change needs a new justification');
  assert.equal(r.values.common.infosheetrevno, '4');
  r = run(before, { common: { infosheetrevreason: 'old' }, channel_locale_specific: { default: { en_US: { description: 'new spec' } } } });
  assert.equal(r.errors[0]?.code, 'infosheetrevreason', 're-using the old text does not count');
  r = run(before, { common: { infosheetrevreason: 'Supplier changed board' }, channel_locale_specific: { default: { en_US: { description: 'new spec' } } } });
  assert.deepEqual(r.errors, []);
  assert.equal(r.values.common.revisiondate, '2026-11-02');

  r = run(before, { common: { netmass: '60' } });
  assert.equal(r.errors[0].code, 'netmass', '60 > 0.5 x 100');
  assert.deepEqual(run(before, { common: { netmass: '40' } }).errors, []);

  r = run(before, { common: { zeus_status: 'buyer_reviewing' } });
  assert.deepEqual(r.errors.map((e) => e.code), ['supplieraccount', 'short_description'], 'booleans and filled fields pass');
  assert.deepEqual(run(before, { common: { zeus_status: 'qa_reviewing' } }).errors, []);
  console.log('zeus rules ok');
}

{
  const { optionUsage, swapOption, valuePaths, categoryUsage } = await import('./master.mjs');
  const a = { values: { common: { mat: 'r1', tags: ['x', 'y'] }, channel_locale_specific: { web: { en_US: { mat: 'r2' } } }, categories: ['c1'] } };
  const b = { values: { common: { mat: 'r1', tags: 'y,z' } } };
  assert.equal(valuePaths(a.values, 'mat').length, 2, 'finds the value in every scope');
  const u = optionUsage([a, b], ['mat', 'tags']);
  assert.deepEqual([...u.get('mat')], [['r1', 2], ['r2', 1]]);
  assert.deepEqual([...u.get('tags')].sort(), [['x', 1], ['y', 2], ['z', 1]]);
  assert.deepEqual(swapOption(a.values, 'mat', 'r2', 'r1'), { channel_locale_specific: { web: { en_US: { mat: 'r1' } } } });
  assert.deepEqual(swapOption(a.values, 'tags', 'x', 'y'), { common: { tags: ['y'] } }, 'merge into an entry already held dedupes');
  assert.equal(swapOption(b.values, 'mat', 'r9', 'r1'), null, 'untouched product needs no write');
  assert.equal(categoryUsage([a, b]).get('c1'), 1);
  console.log('master data ok');
}
