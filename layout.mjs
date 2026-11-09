// Asks Claude Fable for a logical grouping of the Zeus family's fields and writes web/layout.json,
// which the product page uses instead of UnoPim's attribute groups. UnoPim is not changed.
// Run: node layout.mjs   (then reload the product page; no server restart needed)
import { readFileSync, writeFileSync } from 'node:fs';
import { all } from './unopim.mjs';
import { ask } from './llm.mjs';
import { FAMILY } from './web/zeus.js';

const OUT = new URL('./web/layout.json', import.meta.url);
const CATEGORY = 'categories'; // the category tree picker: not an attribute, but it needs a home too
const label = (o, fb) => o?.labels?.en_US ?? Object.values(o?.labels ?? {})[0] ?? fb;

const [families, attributes, groups] = await Promise.all([all('families'), all('attributes'), all('attribute-groups')]);
const family = families.find((f) => f.code === FAMILY);
if (!family) throw new Error(`No family ${FAMILY} in UnoPim`);
const attrs = new Map(attributes.map((a) => [a.code, a]));
const fields = [{ code: CATEGORY, label: 'Category (category tree)', type: 'category', group: 'Classification' }];
for (const g of family.attribute_groups) {
  for (const { code } of g.custom_attributes) {
    const a = attrs.get(code);
    if (a && code !== 'zeus_status') fields.push({ code, label: label(a, code), type: a.type, group: label(groups.find((x) => x.code === g.code), g.code) });
  }
}
const codes = new Set(fields.map((f) => f.code));

const SYSTEM = `You are a senior information architect for a B2B product information system (PIM).
The company distributes packaging and catering supplies. Buyers, QA and web-shop staff edit one product at a time on a long form.
Regroup the given fields into sections a professional would expect, in the order they work through a product:
- First an identity section (SKU, name, URL key, IDs and codes) laid out in ONE column so each field stacks under the previous one, starting with SKU then Name.
- Then descriptive content (descriptions, meta/SEO), then classification, then commercial (supplier, buying), then physical (dimensions, weights, units), packaging, palletisation, compliance and certifications, sustainability, trade and customs, stock, documents, web shop, media.
- Inside a section, order fields so related ones sit together: length/width/height together, each primary/secondary/tertiary packaging block together, gross/net weights together, numbered fields (image 1, image 2, tag 1, tag 2...) in number order.
- Split a section that would hold more than about 30 fields into clearer sub-themes (e.g. web shop: listing, customisation options, tabbed content, images, tags).
- Section titles: short, plain English, sentence case.
- In a 2-column section fields fill rows of two, left then right: list them so each consecutive pair belongs on one row (a value next to its unit, length next to width, primary material next to its breakdown). When a related set has an odd count, put its last field with an empty partner by pairing it with the next most related field, never splitting a pair across rows.
- columns: 1 for identity and long-text sections, 2 for data sections.
Every given field code must appear exactly once. Use only the given codes.
Answer with JSON only: {"groups":[{"code":"<kebab-case id>","title":"<title>","columns":1|2,"fields":["<code>", ...]}]}`;

console.log(`Asking Claude Fable to group ${fields.length} fields…`);
const text = await ask(SYSTEM, JSON.stringify(fields), { model: 'claude-fable-5-1', maxTokens: 64000 });
const json = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));

// Trust boundary: keep known codes once each; anything the model dropped goes to a last section so no field disappears.
const seen = new Set();
const out = json.groups
  .map((g) => ({
    code: String(g.code),
    title: String(g.title),
    columns: g.columns === 1 ? 1 : 2,
    fields: g.fields.filter((c) => codes.has(c) && !seen.has(c) && seen.add(c)),
  }))
  .filter((g) => g.fields.length);
const missed = [...codes].filter((c) => !seen.has(c));
if (missed.length) out.push({ code: 'other', title: 'Other', columns: 2, fields: missed });

let saved = {};
try { saved = JSON.parse(readFileSync(OUT, 'utf8')); } catch {}
writeFileSync(OUT, JSON.stringify({ ...saved, [FAMILY]: out }, null, 2) + '\n');
console.log(`${out.length} sections, ${seen.size} fields placed${missed.length ? `, ${missed.length} the model missed went to "Other"` : ''} -> web/layout.json`);
for (const g of out) console.log(`  ${g.title} (${g.fields.length})`);
