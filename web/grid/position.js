// Where the list was (page, current row, scroll) per view, so Back from a product returns there (§3.8).
const key = (viewId) => `pim.grid.pos.${viewId}`;

export function readPos(viewId) {
  try {
    return JSON.parse(sessionStorage.getItem(key(viewId)) ?? '{}') ?? {};
  } catch {
    return {}; // storage off: the list just opens at the top
  }
}

export function writePos(viewId, pos) {
  try {
    sessionStorage.setItem(key(viewId), JSON.stringify(pos));
  } catch {
    /* storage off */
  }
}
