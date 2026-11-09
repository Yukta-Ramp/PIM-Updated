// Zeus product rules rebuilt from Dynamics (see dynamics/behaviour.md). Shared by the server (enforces) and the page (shows).
import { getIn, pathOf, setIn } from './pim.js';

export const FAMILY = 'zeus_product';

/**
 * Supplier Stock Registration stages. Dynamics kept stage and status as two hand-synced pieces of state;
 * here the status IS the stage. Submitted sits between Draft and Buyer Reviewing (the supplier hand-off).
 */
export const STAGES = [
  { code: 'draft', label: 'Draft' },
  { code: 'submitted', label: 'Submitted' },
  { code: 'buyer_reviewing', label: 'Buyer Review' },
  { code: 'qa_reviewing', label: 'QA Review' },
  { code: 'erp_upload', label: 'ERP Upload' },
];

/** Business rule "If Status equal Buyer Review make fields mandatory" (prices left out: pricing is not in the PIM). */
export const BUYER_REVIEW_REQUIRED = ['supplieraccount', 'leadperiod', 'web_webopenitem', 'name', 'short_description', 'zeusbarcode', 'web_sellingasfsc', 'sellingunit'];

/** Columns the RevisionNumber plugin watches: changing any of them raises the specification revision. */
export const REVISION_FIELDS = [
  'zeus_application', 'zeus_brand', 'zeus_capacity', 'casedimh', 'casediml', 'casedimw', 'casequantity', 'zeus_certifications', 'zeus_color',
  'countryoforigin', 'materialtype', 'packagingtype', 'packagingtypeumdescription', 'packaging_primary_material', 'packaging_primary_materialbreakdown',
  'packaging_secondary_material', 'packaging_secondary_materialbreakdown', 'packaging_tertiary_material', 'packaging_tertiary_materialbreakdown',
  'description', 'productdimensions', 'productweight', 'web_recycledpercentage', 'web_storagecondition', 'application', 'web_enviornmentalbreakdown',
  'grossweight', 'supplierbarcode', 'applicablelegislations', 'cautionstatement', 'materialbreakdownsummary',
];

/** Business rule: these are hidden when the pallet type is Not Applicable. */
export const PALLET_FIELDS = ['palletquantity', 'quantityperlayer', 'layerquantity', 'palletgrossweight', 'palletheight'];
export const hiddenFields = (read) => new Set(read('web_pallettype') === 'not_applicable' ? PALLET_FIELDS : []);

const LONG_DESCRIPTION_PARTS = ['zeus_brand', 'zeus_capacity', 'zeus_color', 'thickness', 'name'];
const blank = (v) => v == null || v === '' || (Array.isArray(v) && !v.length) || /^n\/?a$/i.test(String(v).trim());
const num = (v) => (blank(v) ? null : Number(String(v).replace(',', '.')));

/**
 * Applies the Dynamics save rules to one save.
 * before: the stored values; edits: the partial values being saved; scopes: [[channel, locale]] the product is held in.
 * Returns the edits plus derived values, and the errors that must stop the save.
 */
export function applyRules({ before = {}, edits = {}, attrs, scopes, today }) {
  const errors = [];
  let out = edits;
  const pathsOf = (a) => (a.value_per_channel || a.value_per_locale ? scopes.map(([c, l]) => pathOf(a, c, l)) : [pathOf(a)]);
  const has = (code) => attrs.has(code);
  const stored = (code) => pathsOf(attrs.get(code)).map((p) => getIn(before, p)).find((v) => !blank(v));
  const now = (code) => {
    const a = attrs.get(code);
    for (const p of pathsOf(a)) {
      const e = getIn(out, p);
      if (e !== undefined) return e;
    }
    return stored(code);
  };
  const touched = (code) => has(code) && pathsOf(attrs.get(code)).some((p) => getIn(edits, p) !== undefined && JSON.stringify(getIn(edits, p) ?? '') !== JSON.stringify(getIn(before, p) ?? ''));
  const set = (code, v) => {
    for (const p of pathsOf(attrs.get(code))) out = setIn(out, p, v);
  };

  if (['productdimensionl', 'productdimensionw', 'productdimensionh'].some(touched)) {
    const lwh = ['productdimensionl', 'productdimensionw', 'productdimensionh'].map(now);
    if (lwh.every((v) => !blank(v))) set('productdimensions', lwh.map((v) => String(v).trim()).join('x'));
  }

  if (LONG_DESCRIPTION_PARTS.some(touched) && has('short_description')) {
    const text = LONG_DESCRIPTION_PARTS.filter(has).map(now).filter((v) => !blank(v)).map((v) => String(v).trim()).join(' ');
    if (text) set('short_description', text);
  }

  const volume = num(now('volumebaseum'));
  if (volume != null && (touched('netmass') || touched('grossweight') || touched('volumebaseum'))) {
    if (num(now('netmass')) > volume * 100) errors.push({ code: 'netmass', text: 'Net Weight seems inconsistent with Volume. Please check decimal separator.' });
    else if (num(now('grossweight')) > volume * 100) errors.push({ code: 'grossweight', text: 'Gross Weight seems inconsistent with Volume. Please check decimal separator.' });
  }

  const spec = REVISION_FIELDS.filter(touched).concat(touched('sku') ? ['sku'] : []);
  if (spec.length && has('infosheetrevno')) {
    const reason = now('infosheetrevreason');
    if (blank(reason) || !touched('infosheetrevreason'))
      errors.push({ code: 'infosheetrevreason', text: `This change raises the specification revision, so a NEW Revision Justification is required (changed: ${spec.join(', ')}).` });
    set('infosheetrevno', String((parseInt(stored('infosheetrevno'), 10) || 0) + 1));
    if (has('revisiondate')) set('revisiondate', today);
  }

  if (has('zeus_status') && now('zeus_status') === 'buyer_reviewing')
    for (const code of BUYER_REVIEW_REQUIRED.filter(has))
      if (blank(now(code)) && attrs.get(code).type !== 'boolean') errors.push({ code, text: `${code} is required at Buyer Review` });

  return { values: out, errors };
}

/** Stages a product at `stage` can move to: one step on, or one back (never out of ERP Upload, as the record page). */
export function allowedMoves(stage) {
  const at = STAGES.findIndex((s) => s.code === stage);
  if (at < 0) return [STAGES[0].code];
  return [at > 0 && stage !== 'erp_upload' ? STAGES[at - 1].code : null, STAGES[at + 1]?.code ?? null].filter(Boolean);
}
