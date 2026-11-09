// Product rules shared by the page and the server: where values live, and the quality checks.

/** Where a value lives in UnoPim's product payload, from the attribute's scope flags. */
export function pathOf(attr, channel, locale) {
  if (attr.value_per_locale && attr.value_per_channel) return ['channel_locale_specific', channel, locale, attr.code];
  if (attr.value_per_locale) return ['locale_specific', locale, attr.code];
  if (attr.value_per_channel) return ['channel_specific', channel, attr.code];
  return ['common', attr.code];
}
export const getIn = (o, path) => path.reduce((v, k) => (v == null ? v : v[k]), o);
export function setIn(o, path, value) {
  const [head, ...rest] = path;
  return { ...o, [head]: rest.length ? setIn(o?.[head] ?? {}, rest, value) : value };
}

export const familyAttributes = (family, attrs) =>
  (family?.attribute_groups ?? []).flatMap((g) => g.custom_attributes.map(({ code }) => attrs.get(code)).filter(Boolean));

const empty = (v) => v == null || v === '' || (Array.isArray(v) && v.length === 0) || (typeof v === 'object' && !Array.isArray(v) && Object.values(v).every(empty));
export const plainText = (v) => (typeof v === 'string' ? v.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : '');

/** GS1 check digit for GTIN-8/12/13/14. */
export function gtinValid(code) {
  const s = String(code).trim();
  if (!/^(\d{8}|\d{12,14})$/.test(s)) return false;
  const digits = [...s].map(Number);
  const check = digits.pop();
  const sum = digits.reverse().reduce((n, d, i) => n + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}

const BARCODE = /^(ean|gtin|upc|barcode)/i;

/**
 * What stops a product going live on one channel and language, and what would make it better.
 * `block` issues gate publishing; `warn` issues only lower quality.
 */
export function issuesOf(product, meta, channel, locale) {
  const family = meta.families.find((f) => f.code === product.family);
  const currencies = meta.channels.find((c) => c.code === channel)?.currencies ?? [];
  const out = [];
  const add = (level, attr, text) => out.push({ level, code: attr?.code ?? null, text });
  let hasImage = false;
  for (const attr of familyAttributes(family, meta.attrs)) {
    const v = getIn(product.values, pathOf(attr, channel, locale));
    const name = meta.labelOf(attr);
    if (attr.type === 'image' || attr.type === 'gallery') hasImage ||= !empty(v);
    if (attr.type === 'price') {
      const bad = currencies.filter((c) => !(Number(v?.[c]) > 0));
      if (attr.is_required && bad.length) add('block', attr, `${name} is missing in ${bad.join(', ')}`);
      continue;
    }
    if (empty(v)) {
      if (attr.is_required) add('block', attr, `${name} is missing`);
      continue;
    }
    if (BARCODE.test(attr.code) && !gtinValid(v)) add('block', attr, `${name} "${v}" isn't a valid barcode (check digit is wrong)`);
    if (attr.code === 'name' && String(v).length > 120) add('warn', attr, `${name} is long for search results (${String(v).length} characters)`);
    if (attr.code === 'description' && plainText(v).length < 120) add('warn', attr, `${name} is thin (${plainText(v).length} characters)`);
    if (attr.code === 'meta_description' && plainText(v).length > 160) add('warn', attr, `${name} will be cut off in search results`);
  }
  if (!hasImage) out.push({ level: 'warn', code: 'image', text: 'No product image' });
  const score = product.completeness?.find((c) => c.channel === channel && c.locale === locale)?.score;
  if (score != null && score < 100 && !out.some((i) => i.level === 'block'))
    out.push({ level: 'block', code: null, text: `This channel still needs more details (${score}% complete)` });
  return out;
}

/**
 * Keeps only AI suggestions a person can safely review: known fields, real option codes, actual changes.
 * `at(attr)` reads the product's current value in the same channel and language.
 */
export function cleanSuggestions(raw, targets, opts, at, channel, locale) {
  const byCode = new Map(targets.map((a) => [a.code, a]));
  return (Array.isArray(raw) ? raw : []).flatMap(({ code, value, why } = {}) => {
    const a = byCode.get(code);
    if (!a || value == null || value === '') return [];
    if (opts[code]) {
      const list = (Array.isArray(value) ? value : [value]).filter((v) => opts[code].includes(v));
      if (!list.length) return [];
      value = a.type === 'select' ? list[0] : list;
    } else value = String(value).trim();
    if (!value || JSON.stringify(value) === JSON.stringify(at(a))) return [];
    return [{ code, key: pathOf(a, channel, locale).join('/'), current: at(a) ?? null, value, why: String(why ?? '') }];
  });
}

/** Tiny CSV reader: quotes, escaped quotes, commas/semicolons/tabs, CRLF. */
export function parseCsv(text) {
  const first = text.split(/\r?\n/, 1)[0];
  const sep = [',', ';', '\t'].reduce((a, b) => (first.split(b).length > first.split(a).length ? b : a));
  const rows = [[]];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') (cell += '"'), i++;
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) rows.at(-1).push(cell), (cell = '');
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      rows.at(-1).push(cell), (cell = ''), rows.push([]);
    } else cell += ch;
  }
  rows.at(-1).push(cell);
  const [headers, ...body] = rows.filter((r) => r.some((c) => c.trim() !== ''));
  return { headers: (headers ?? []).map((h) => h.trim()), rows: body };
}
