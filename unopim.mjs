// Standalone-first PIM client: uses local JSON store (local-pim.mjs) when UNOPIM_URL is not configured.
import { existsSync, readFileSync } from 'node:fs';
import { localUno } from './local-pim.mjs';

const ENV_FILE = new URL('./.env', import.meta.url);
export const env = existsSync(ENV_FILE)
  ? Object.fromEntries(
      readFileSync(ENV_FILE, 'utf8')
        .split(/\r?\n/)
        .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
        .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
    )
  : {};
export const BASE = env.UNOPIM_URL || '';
export const IS_LOCAL = !BASE;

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
  if (IS_LOCAL) return localUno(path, init);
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
