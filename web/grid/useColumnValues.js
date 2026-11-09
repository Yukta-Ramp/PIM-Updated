// Values of columns beyond the core row (grid-design §3.2): fetched by code once per session,
// cached, and shimmering until they land.
import React from 'react';

const BATCH = 20;
const cache = new Map(); // code -> { [sku]: text }
const failed = new Set();
const inFlight = new Set();
const listeners = new Set();
const notify = () => listeners.forEach((fn) => fn());

async function load(api, codes) {
  codes.forEach((c) => {
    inFlight.add(c);
    failed.delete(c);
  });
  notify();
  try {
    const cells = await api(`cells?fields=${codes.map(encodeURIComponent).join(',')}`);
    const out = new Map(codes.map((c) => [c, {}]));
    for (const [sku, row] of Object.entries(cells)) for (const c of codes) out.get(c)[sku] = row[c] ?? null;
    out.forEach((values, c) => cache.set(c, values));
  } catch {
    codes.forEach((c) => failed.add(c));
  } finally {
    codes.forEach((c) => inFlight.delete(c));
    notify();
  }
}

/** Drops cached values (after a bulk edit wrote them) so the next render fetches them again. */
export const forgetColumns = (codes) => {
  codes.forEach((c) => cache.delete(c));
  notify();
};

/** `codes` are the non-core fields the view needs. Returns `get(sku, code)`, the loading and failed
 * code sets, and `retry()` for the failed ones. */
export function useColumnValues(api, codes) {
  const [, tick] = React.useReducer((n) => n + 1, 0);
  React.useEffect(() => {
    listeners.add(tick);
    return () => listeners.delete(tick);
  }, []);
  const key = codes.join(',');
  React.useEffect(() => {
    const missing = codes.filter((c) => !cache.has(c) && !inFlight.has(c) && !failed.has(c));
    for (let i = 0; i < missing.length; i += BATCH) load(api, missing.slice(i, i + BATCH));
  }, [key]);
  const loading = new Set(codes.filter((c) => !cache.has(c) && !failed.has(c)));
  const errors = new Set(codes.filter((c) => failed.has(c)));
  return {
    get: (sku, code) => cache.get(code)?.[sku] ?? null,
    loading,
    errors,
    retry: () => {
      const again = [...errors];
      for (let i = 0; i < again.length; i += BATCH) load(api, again.slice(i, i + BATCH));
    },
  };
}
