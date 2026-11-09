// UnoPim admin API client, shared by the prototype server and the Dynamics migration.
import { readFileSync } from 'node:fs';

export const env = Object.fromEntries(
  readFileSync(new URL('./.env', import.meta.url), 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]),
);
export const BASE = env.UNOPIM_URL;

let token = null;
let tokenUntil = 0;
async function auth() {
  if (token && Date.now() < tokenUntil) return token;
  const body = new URLSearchParams({
    grant_type: 'password',
    client_id: env.UNOPIM_CLIENT_ID,
    client_secret: env.UNOPIM_CLIENT_SECRET,
    username: env.UNOPIM_USER,
    password: env.UNOPIM_PASSWORD,
  });
  const r = await fetch(`${BASE}/oauth/token`, { method: 'POST', body, headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error(`UnoPim sign-in failed (${r.status})`);
  const j = await r.json();
  token = j.access_token;
  tokenUntil = Date.now() + (j.expires_in - 60) * 1000;
  return token;
}

export async function uno(path, init = {}, tries = 6) {
  const r = await fetch(`${BASE}/api/v1/rest/${path}`, {
    ...init,
    headers: { Accept: 'application/json', ...(typeof init.body === 'string' && { 'Content-Type': 'application/json' }), Authorization: `Bearer ${await auth()}` },
  });
  if (r.status === 429 && tries > 1) {
    await new Promise((ok) => setTimeout(ok, (Number(r.headers.get('retry-after')) || 10) * 1000));
    return uno(path, init, tries - 1);
  }
  const text = await r.text();
  const json = text ? JSON.parse(text) : null;
  if (!r.ok) throw Object.assign(new Error(json?.message || json?.error || `UnoPim ${r.status}`), { status: r.status, detail: json });
  return json;
}

export async function all(path) {
  const out = [];
  for (let page = 1; ; page++) {
    const j = await uno(`${path}${path.includes('?') ? '&' : '?'}limit=100&page=${page}`);
    out.push(...j.data);
    if (page >= j.last_page) return out;
  }
}
