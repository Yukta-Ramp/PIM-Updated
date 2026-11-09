// Compares copied products field by field: Dynamics (expected) vs the PIM (stored). Read-only on both sides.
import { readFileSync } from 'node:fs';
import { connect } from './dynamics.mjs';
import { all, uno } from './unopim.mjs';
import { valueOf } from './migrate.mjs';
import { getIn, pathOf } from './web/pim.js';

const { get, getAll } = await connect();
const j = (n) => JSON.parse(readFileSync(new URL(`./dynamics/${n}`, import.meta.url), 'utf8'));
const { fields } = j('mapping.json');
const ctx = { options: j('options.json') };
const attrs = new Map((await all('attributes')).map((a) => [a.code, a]));
const report = j('copy-report.json');
const agora = new Map((await getAll('zc_agorapims')).map((a) => [a._zc_zeusproduct_value, a]));
const picks = [report.find((r) => r.web), report.find((r) => r.category), report.at(-1)];
let checked = 0;
const bad = [];
for (const { sku } of picks) {
  const rec = (await get(`zp_products?$filter=zp_name eq '${sku.replace(/'/g, "''")}'`)).value[0];
  const web = agora.get(rec.zp_productid);
  const p = await uno(`products/${encodeURIComponent(sku)}`);
  for (const f of fields) {
    if (!['value', 'choice', 'lookup', 'text-lookup', 'standard'].includes(f.kind) || f.code === 'sku') continue;
    const src = f.source.startsWith('zc_agorapim.') ? web : rec;
    if (!src) continue;
    const want = valueOf(f.kind === 'standard' ? { ...f, kind: 'value' } : f, src, ctx);
    const got = getIn(p.values, pathOf(attrs.get(f.code), 'default', 'en_US'));
    checked++;
    const norm = (v) => (v == null ? '' : String(v).replace(/\r\n/g, '\n').trim());
    const same = f.validation === 'decimal' || f.validation === 'number' ? Number(want ?? NaN) === Number(got ?? NaN) || (want == null && got == null) : norm(want) === norm(got) || (f.code === 'url_key' && want == null);
    if (!same) bad.push(`${sku} ${f.code}: Dynamics=${JSON.stringify(want)?.slice(0, 60)} PIM=${JSON.stringify(got)?.slice(0, 60)}`);
  }
}
console.log(`checked ${checked} values on ${picks.map((p) => p.sku).join(', ')}; mismatches: ${bad.length}`);
for (const b of bad.slice(0, 20)) console.log(' ', b);
