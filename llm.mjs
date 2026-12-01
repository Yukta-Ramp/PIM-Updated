// LLM engine: uses Anthropic when ANTHROPIC_API_KEY is set, or a deterministic offline mapper/suggester otherwise.
import Anthropic from '@anthropic-ai/sdk';
import { env } from './unopim.mjs';

const fail = (status, message) => Object.assign(new Error(message), { status });

let anthropic;

const PROVIDERS = {
  anthropic: {
    keyName: 'ANTHROPIC_API_KEY',
    model: 'claude-opus-5-5',
    async ask(key, model, system, user, maxTokens) {
      anthropic ??= new Anthropic({ apiKey: key });
      const fallback = /^claude-(opus-5|fable-5|sonnet-5-5)/.test(model)
        ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }
        : {};
      try {
        const r = await anthropic.beta.messages
          .stream({ model, max_tokens: maxTokens, system, messages: [{ role: 'user', content: user }], ...fallback })
          .finalMessage();
        if (r.stop_reason === 'refusal') throw fail(502, `Anthropic declined (${r.stop_details?.category ?? 'no reason given'})`);
        if (r.stop_reason === 'max_tokens') throw fail(502, 'The AI answer was cut off (max_tokens)');
        return r.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
      } catch (e) {
        if (e instanceof Anthropic.APIError) throw fail(502, `Anthropic refused (${e.status}): ${e.message}`);
        throw e;
      }
    },
  },
};

function localMapSheet(brief) {
  const hints = [
    [/^(sku|item\s*no|stock\s*code|product\s*code|part)/i, 'sku'],
    [/^(title|name|article\s*description|short\s*desc)/i, 'name'],
    [/^(long\s*text|desc|product\s*description)/i, 'description'],
    [/colou?r/i, 'zeus_color'],
    [/brand/i, 'zeus_brand'],
    [/^(ean|gtin|upc|barcode)/i, 'zeusbarcode'],
    [/material/i, 'materialtype'],
    [/supplier.*code/i, 'supplierstockcode'],
    [/supplier/i, 'supplieraccount'],
    [/case\s*qty|case\s*quantity/i, 'casequantity'],
  ];
  const fields = brief.fields ?? [];
  const used = new Set();
  const columns = {};
  for (const h of brief.headers ?? []) {
    let pick = null;
    for (const [re, code] of hints) {
      if (re.test(h) && !used.has(code) && fields.some((f) => f.code === code)) {
        pick = code;
        break;
      }
    }
    if (!pick) {
      const norm = h.toLowerCase().replace(/[^a-z0-9]/g, '');
      const exact = fields.find((f) => !used.has(f.code) && (f.code.replace(/[^a-z0-9]/g, '') === norm || f.label.toLowerCase().replace(/[^a-z0-9]/g, '') === norm));
      if (exact) pick = exact.code;
    }
    if (pick) used.add(pick);
    columns[h] = pick;
  }
  const family = brief.families?.find((f) => f.code === 'zeus_product')?.code ?? brief.families?.[0]?.code ?? 'zeus_product';
  return JSON.stringify({
    family,
    columns,
    notes: 'Mapped locally using header matching (offline mode). Review each column before creating products.',
  });
}

function localSuggestProduct(brief) {
  const known = brief.known ?? {};
  const suggestions = [];
  const name = known.name || '';
  const sku = known.sku || '';
  const hasField = (c) => brief.fields?.find((f) => f.code === c);

  if (hasField('url_key') && !known.url_key && (name || sku)) {
    const slug = `${sku || ''}-${name || ''}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60);
    if (slug) suggestions.push({ code: 'url_key', value: slug, why: 'Built a clean URL key from the SKU and product name.' });
  }
  if (hasField('meta_title') && !known.meta_title && name) {
    suggestions.push({ code: 'meta_title', value: `${name} | Zeus Packaging`, why: 'Derived search title from the product name.' });
  }
  if (hasField('meta_description') && !known.meta_description && (known.description || known.short_description || name)) {
    const base = (known.description || known.short_description || name).replace(/\s+/g, ' ').trim();
    suggestions.push({ code: 'meta_description', value: base.slice(0, 152) + (base.length > 152 ? '…' : ''), why: 'Summarised existing product details within 155 characters.' });
  }
  if (hasField('short_description') && !known.short_description && name) {
    const parts = [known.zeus_brand, known.zeus_capacity, known.zeus_color, known.thickness, name].filter(Boolean);
    suggestions.push({ code: 'short_description', value: parts.join(' '), why: 'Assembled long description from brand, size, colour and name.' });
  }
  if (hasField('description') && (!known.description || known.description.length < 120) && name) {
    const details = [
      known.zeus_brand ? `Brand: ${known.zeus_brand}.` : null,
      known.zeus_color ? `Colour: ${known.zeus_color}.` : null,
      known.casequantity ? `Supplied in cases of ${known.casequantity}.` : null,
      known.productdimensions ? `Dimensions: ${known.productdimensions} mm.` : null,
    ]
      .filter(Boolean)
      .join(' ');
    suggestions.push({
      code: 'description',
      value: `${name} supplied by Zeus Packaging for commercial and distribution use.\n\n${details || 'Full technical specification held in the Zeus PIM record.'}`.trim(),
      why: 'Expanded product description strictly from existing specification fields.',
    });
  }
  return JSON.stringify({ suggestions });
}

const name = env.LLM_PROVIDER || 'anthropic';
const provider = PROVIDERS[name];
if (!provider) throw new Error(`LLM_PROVIDER=${name} is unknown; use one: ${Object.keys(PROVIDERS).join(', ')}`);
const key = env[provider.keyName];

export const LLM = key ? { provider: name, model: env.LLM_MODEL || provider.model, on: true } : { provider: 'local', model: 'offline-rules', on: true };

/** `model` overrides LLM_MODEL for one call, e.g. a stronger model for an offline job. */
export async function ask(system, user, { model = LLM.model, maxTokens = 16000 } = {}) {
  if (!key) {
    const brief = JSON.parse(user);
    if (Array.isArray(brief.headers) && Array.isArray(brief.families)) return localMapSheet(brief);
    return localSuggestProduct(brief);
  }
  return provider.ask(key, model, system, user, maxTokens);
}
