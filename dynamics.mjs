// Reads the PIM schema out of Dataverse (read-only), starting at DATAVERSE_START (zp_product) and following its links: node dynamics.mjs
// Writes dynamics/schema.json (everything) and dynamics/schema.md (tables, fields, choices, relationship diagram).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const label = (l) => l?.UserLocalizedLabel?.Label ?? l?.LocalizedLabels?.[0]?.Label ?? '';

/** The app's own tables first; product tables Dynamics ships always come along because PIMs build on them. */
export const STANDARD = ['product', 'productpricelevel', 'pricelevel', 'uom', 'uomschedule', 'dynamicproperty', 'productassociation', 'productsubstitute'];

/** Turns raw EntityDefinitions into the shape the plan needs; drops virtual name columns (AttributeOf set). */
export function summarise(entities, choices) {
  const names = new Set(entities.map((e) => e.LogicalName));
  const targets = (e, field) => e.ManyToOneRelationships.filter((r) => r.ReferencingAttribute === field).map((r) => r.ReferencedEntity);
  const tables = entities.map((e) => ({
    table: e.LogicalName,
    name: label(e.DisplayName),
    custom: e.IsCustomEntity,
    key: e.PrimaryIdAttribute,
    title: e.PrimaryNameAttribute,
    fields: e.Attributes.filter((a) => !a.AttributeOf).map((a) => ({
      field: a.LogicalName,
      name: label(a.DisplayName),
      type: a.AttributeType,
      custom: a.IsCustomAttribute,
      required: a.RequiredLevel?.Value === 'ApplicationRequired' || a.RequiredLevel?.Value === 'SystemRequired',
      ...(a.AttributeType === 'Lookup' || a.AttributeType === 'Owner' || a.AttributeType === 'Customer' ? { to: targets(e, a.LogicalName) } : {}),
      ...(choices[`${e.LogicalName}.${a.LogicalName}`] && { choices: choices[`${e.LogicalName}.${a.LogicalName}`] }),
    })),
  }));
  const seen = new Set();
  const links = entities.flatMap((e) => [
    ...e.ManyToOneRelationships.map((r) => ({ name: r.SchemaName, from: r.ReferencingEntity, field: r.ReferencingAttribute, to: r.ReferencedEntity, kind: 'many-to-one' })),
    ...e.ManyToManyRelationships.map((r) => ({ name: r.SchemaName, from: r.Entity1LogicalName, to: r.Entity2LogicalName, via: r.IntersectEntityName, kind: 'many-to-many' })),
  ]).filter((l) => names.has(l.from) && names.has(l.to) && !seen.has(l.name) && seen.add(l.name));
  return { tables, links };
}

export function markdown({ tables, links }) {
  const out = ['# PIM schema from Dynamics', '', `${tables.length} tables, ${links.length} links between them.`, '', '```mermaid', 'erDiagram'];
  for (const l of links) out.push(`  ${l.to} ${l.kind === 'many-to-many' ? '}o--o{' : '||--o{'} ${l.from} : "${l.field ?? l.via}"`);
  out.push('```', '');
  for (const t of tables) {
    out.push(`## ${t.name || t.table} (\`${t.table}\`)${t.custom ? ' · custom' : ''}`, '', '| Field | Name | Type | Required | Custom | Choices / points to |', '|---|---|---|---|---|---|');
    for (const f of t.fields)
      out.push(`| \`${f.field}\` | ${f.name} | ${f.type} | ${f.required ? 'yes' : ''} | ${f.custom ? 'yes' : ''} | ${f.to ? `→ ${f.to.join(' / ')}` : (f.choices ?? []).map((c) => `${c.value}=${c.label}`).join(', ')} |`);
    out.push('');
  }
  return out.join('\n');
}

/** Signs in to Dataverse with the app in zeus.env; get() reads one page, getAll() follows paging. Read-only. */
export async function connect() {
  const env = {
    ...Object.fromEntries(
      readFileSync(new URL('./zeus.env', import.meta.url), 'utf8')
        .split(/\r?\n/)
        .filter((l) => l.includes('=') && !l.startsWith('#'))
        .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]),
    ),
    ...process.env,
  };
  const url = (env.DATAVERSE_URL || 'https://zeus.crm4.dynamics.com').replace(/\/$/, '');
  const missing = ['DATAVERSE_TENANT_ID', 'DATAVERSE_CLIENT_ID', 'DATAVERSE_CLIENT_SECRET'].filter((k) => !env[k]);
  if (missing.length) throw new Error(`Add ${missing.join(', ')} to pim-proto/zeus.env first.`);

  const tok = await fetch(`https://login.microsoftonline.com/${env.DATAVERSE_TENANT_ID}/oauth2/v2.0/token`, {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: env.DATAVERSE_CLIENT_ID, client_secret: env.DATAVERSE_CLIENT_SECRET, scope: `${url}/.default` }),
  }).then((r) => r.json());
  if (!tok.access_token) throw new Error(`Sign-in refused: ${tok.error_description?.split('\r\n')[0] ?? tok.error}`);
  const api = `${url}/api/data/v9.2/`;
  const call = async (u) => {
    const r = await fetch(u, { headers: { Authorization: `Bearer ${tok.access_token}`, Accept: 'application/json', 'OData-MaxVersion': '4.0', 'OData-Version': '4.0', Prefer: 'odata.include-annotations="OData.Community.Display.V1.FormattedValue",odata.maxpagesize=5000' } });
    if (!r.ok) throw new Error(`${r.status} on ${u.slice(api.length).split('?')[0]}: ${(await r.text()).slice(0, 300)}`);
    return r;
  };
  const get = async (path) => (await call(api + path)).json();
  const getAll = async (path) => {
    const out = [];
    for (let next = api + path; next; ) {
      const j = await (await call(next)).json();
      out.push(...j.value);
      next = j['@odata.nextLink'];
    }
    return out;
  };
  const bytes = async (path) => Buffer.from(await (await call(api + path)).arrayBuffer());
  return { env, url, get, getAll, bytes };
}

async function main() {
  const { env, url, get } = await connect();
  // Product data = the start table, its child tables, and every custom table any of them looks up (recursively).
  // Children are followed only from the start table, and never through "regarding" links, so invoices and POs stay out.
  const start = env.DATAVERSE_START || 'zp_product';
  const custom = new Set((await get('EntityDefinitions?$select=LogicalName,IsCustomEntity')).value.filter((e) => e.IsCustomEntity).map((e) => e.LogicalName));
  const prefixes = (env.DATAVERSE_PREFIXES || 'zp_,zc_,rit_,cr31c_,cr744_').split(',');
  const follow = (n) => (custom.has(n) && prefixes.some((p) => n.startsWith(p))) || STANDARD.includes(n);
  const expand =
    'Attributes($select=LogicalName,DisplayName,AttributeType,IsCustomAttribute,RequiredLevel,AttributeOf),' +
    'ManyToOneRelationships($select=SchemaName,ReferencingEntity,ReferencingAttribute,ReferencedEntity),' +
    'OneToManyRelationships($select=ReferencingEntity,ReferencingAttribute),' +
    'ManyToManyRelationships($select=SchemaName,Entity1LogicalName,Entity2LogicalName,IntersectEntityName)';
  const entities = [];
  const choices = {};
  const depth = new Map([[start, 0]]);
  const queue = [start];
  const seenTables = new Set(queue);
  for (const t of queue) {
    const e = await get(`EntityDefinitions(LogicalName='${t}')?$select=LogicalName,DisplayName,IsCustomEntity,PrimaryIdAttribute,PrimaryNameAttribute&$expand=${expand}`);
    entities.push(e);
    const near = [
      ...e.ManyToOneRelationships.map((r) => r.ReferencedEntity),
      ...(t === start
        ? [
            ...e.OneToManyRelationships.filter((r) => r.ReferencingAttribute !== 'regardingobjectid').map((r) => r.ReferencingEntity),
            ...e.ManyToManyRelationships.flatMap((r) => [r.Entity1LogicalName, r.Entity2LogicalName]),
          ]
        : []),
    ];
    // shortcut: two steps out from the product table; raise the 2 if a reference table turns up missing.
    if (depth.get(t) < 2) for (const n of near) if (follow(n) && !seenTables.has(n)) seenTables.add(n), depth.set(n, depth.get(t) + 1), queue.push(n);
    for (const cast of ['PicklistAttributeMetadata', 'MultiSelectPicklistAttributeMetadata', 'StatusAttributeMetadata', 'StateAttributeMetadata']) {
      const { value } = await get(`EntityDefinitions(LogicalName='${t}')/Attributes/Microsoft.Dynamics.CRM.${cast}?$select=LogicalName&$expand=OptionSet($select=Options)`);
      for (const a of value) choices[`${t}.${a.LogicalName}`] = (a.OptionSet?.Options ?? []).map((o) => ({ value: o.Value, label: label(o.Label) }));
    }
    process.stdout.write('.');
  }
  const schema = summarise(entities, choices);
  mkdirSync(new URL('./dynamics/', import.meta.url), { recursive: true });
  writeFileSync(new URL('./dynamics/schema.json', import.meta.url), JSON.stringify({ url, read: new Date().toISOString(), ...schema }, null, 2));
  writeFileSync(new URL('./dynamics/schema.md', import.meta.url), markdown(schema));
  console.log(`\nWrote dynamics/schema.json and dynamics/schema.md: ${schema.tables.length} tables, ${schema.links.length} links.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((e) => (console.error(e.message), process.exit(1)));
