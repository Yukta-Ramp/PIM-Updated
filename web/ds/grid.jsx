import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  GripVertical,
  Lock,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Star,
  X,
} from 'lucide-react';
import {
  Button,
  Checkbox,
  Chip,
  Drawer,
  Input,
  Select,
  StatusChip,
} from './primitives.jsx';
import { GroupRow } from './shell.jsx';
import { Lookup } from './sheet.jsx';

const DATE_FMT = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

export function cellText(type, val) {
  if (val == null || val === '' || (Array.isArray(val) && val.length === 0)) return '—';
  if (Array.isArray(val)) return val.join(', ');
  if (type === 'boolean') {
    if (val === true || val === 'true' || val === 'Yes' || val === '1' || val === 1) return 'Yes';
    if (val === false || val === 'false' || val === 'No' || val === '0' || val === 0) return 'No';
    return '—';
  }
  if (type === 'date' || type === 'datetime') {
    const t = typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val) ? Date.parse(`${val}T00:00:00`) : Date.parse(val);
    if (!Number.isNaN(t)) return DATE_FMT.format(new Date(t));
  }
  if (typeof val === 'object') {
    if (val.amount != null) return `${val.amount} ${val.symbol ?? val.unit ?? ''}`.trim();
    const parts = Object.entries(val)
      .filter(([, v]) => v != null && v !== '')
      .map(([k, v]) => `${v} ${k}`);
    return parts.length ? parts.join(' · ') : '—';
  }
  return String(val);
}

export function groupItems(rows = [], groupLabel, groupOpen = new Set()) {
  const buckets = new Map();
  for (const r of rows) {
    const raw = groupLabel?.(r);
    const key = raw == null || raw === '' ? '—' : String(raw);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(r);
  }
  const keys = [...buckets.keys()].sort((a, b) => {
    if (a === '—' && b !== '—') return 1;
    if (b === '—' && a !== '—') return -1;
    return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
  });
  const out = [];
  for (const key of keys) {
    const list = buckets.get(key);
    const open = groupOpen.has(key);
    out.push({ band: true, key, label: key, count: list.length, open });
    if (open) out.push(...list);
  }
  return out;
}

export function Grid({
  label = 'Grid',
  columns = [],
  rows = [],
  rowKey = 'sku',
  cellValue,
  sort = [],
  onSort,
  selected = new Set(),
  onSelect,
  frozen = 1,
  density = 'default',
  onResize,
  onReorder,
  onOpenColumnMenu,
  menuOpen,
  onRowOpen,
  rowHref,
  currentKey,
  onCurrent,
  page = 1,
  pageSize = 100,
  cellLoading,
  groupBy,
  groupOpen,
  onToggleGroup,
  initialScroll,
  onScrollPos,
  banner,
  emptyState,
  loading = false,
}) {
  const scrollRef = React.useRef(null);
  const [scrolledX, setScrolledX] = React.useState(false);
  const [dragCol, setDragCol] = React.useState(null);
  const [dropCol, setDropCol] = React.useState(null);
  const [resizePreview, setResizePreview] = React.useState(null);
  const lastCheckKey = React.useRef(null);
  const colMap = React.useMemo(() => new Map(columns.map((c) => [c.code, c])), [columns]);

  React.useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || !initialScroll) return;
    if (typeof initialScroll.top === 'number') el.scrollTop = initialScroll.top;
    if (typeof initialScroll.left === 'number') {
      el.scrollLeft = initialScroll.left;
      setScrolledX(initialScroll.left > 0);
    }
  }, [initialScroll]);

  const flatItems = React.useMemo(() => {
    if (!groupBy) return rows;
    const gCol = colMap.get(groupBy) ?? { code: groupBy, type: 'text' };
    return groupItems(rows, (r) => cellText(gCol.type, cellValue?.(r, gCol)), groupOpen);
  }, [rows, groupBy, groupOpen, colMap, cellValue]);

  const pageItems = React.useMemo(() => {
    const start = Math.max(0, (page - 1) * pageSize);
    return flatItems.slice(start, start + pageSize);
  }, [flatItems, page, pageSize]);

  const pageDataRows = React.useMemo(() => pageItems.filter((it) => !it.band), [pageItems]);
  const allOnPageSelected = pageDataRows.length > 0 && pageDataRows.every((r) => selected.has(r[rowKey]));
  const someOnPageSelected = !allOnPageSelected && pageDataRows.some((r) => selected.has(r[rowKey]));

  const widthOf = (c) => (resizePreview?.code === c.code ? resizePreview.width : c.width || 160);
  const frozenOffsets = React.useMemo(() => {
    let acc = 0;
    return columns.map((c, idx) => {
      const prev = acc;
      acc += widthOf(c);
      return idx === 0 ? 'var(--grid-check-w)' : `calc(var(--grid-check-w) + ${prev}px)`;
    });
  }, [columns, resizePreview]);

  const toggleAllOnPage = () => {
    const next = new Set(selected);
    if (allOnPageSelected) {
      for (const r of pageDataRows) next.delete(r[rowKey]);
    } else {
      for (const r of pageDataRows) next.add(r[rowKey]);
    }
    onSelect?.(next);
  };

  const toggleOneRow = (row, e) => {
    const key = row[rowKey];
    const next = new Set(selected);
    if (e?.shiftKey && lastCheckKey.current != null) {
      const keys = pageDataRows.map((r) => r[rowKey]);
      const a = keys.indexOf(lastCheckKey.current);
      const b = keys.indexOf(key);
      if (a >= 0 && b >= 0) {
        const [lo, hi] = a < b ? [a, b] : [b, a];
        const targetState = !selected.has(key);
        for (let i = lo; i <= hi; i++) {
          if (targetState) next.add(keys[i]);
          else next.delete(keys[i]);
        }
        onSelect?.(next);
        lastCheckKey.current = key;
        return;
      }
    }
    if (next.has(key)) next.delete(key);
    else next.add(key);
    lastCheckKey.current = key;
    onSelect?.(next);
  };

  const handleSortClick = (col, e) => {
    if (col.sortable === false || !onSort) return;
    const curIdx = sort.findIndex((s) => s.code === col.code);
    const curDir = curIdx >= 0 ? sort[curIdx].dir : null;
    const nextDir = curDir === 'asc' ? 'desc' : curDir === 'desc' ? null : 'asc';
    if (e.shiftKey && sort.length > 0 && (curIdx !== 0 || sort.length > 1)) {
      const primary = sort[0].code === col.code ? sort[0] : sort[0];
      if (sort[0].code === col.code) {
        onSort(nextDir ? [{ code: col.code, dir: nextDir }, ...sort.slice(1)] : sort.slice(1));
      } else {
        onSort(nextDir ? [primary, { code: col.code, dir: nextDir }] : [primary]);
      }
      return;
    }
    onSort(nextDir ? [{ code: col.code, dir: nextDir }] : []);
  };

  const startResize = (col, e) => {
    e.stopPropagation();
    e.preventDefault();
    const startX = e.clientX;
    const startW = col.width || 160;
    let latestW = startW;
    setResizePreview({ code: col.code, width: startW });
    const onMove = (ev) => {
      latestW = Math.max(72, Math.round(startW + (ev.clientX - startX)));
      setResizePreview({ code: col.code, width: latestW });
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      setResizePreview(null);
      if (latestW !== startW) onResize?.(col.code, latestW);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const autoFitColumn = (col, e) => {
    e.stopPropagation();
    const longest = pageDataRows.reduce((max, r) => {
      const txt = cellText(col.type, cellValue?.(r, col));
      return Math.max(max, String(txt).length);
    }, col.label?.length ?? 8);
    const fit = Math.max(88, Math.min(420, Math.round(longest * 7.6 + 36)));
    onResize?.(col.code, fit);
  };

  const onGridKeyDown = (e) => {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (!pageDataRows.length) return;
    const curIdx = pageDataRows.findIndex((r) => r[rowKey] === currentKey);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const delta = e.key === 'ArrowDown' ? 1 : -1;
      const nextIdx = curIdx < 0 ? 0 : Math.max(0, Math.min(pageDataRows.length - 1, curIdx + delta));
      const nextRow = pageDataRows[nextIdx];
      onCurrent?.(nextRow[rowKey]);
      if (e.shiftKey) {
        const next = new Set(selected);
        next.add(nextRow[rowKey]);
        onSelect?.(next);
      }
    } else if (e.key === 'PageDown' || e.key === 'PageUp') {
      e.preventDefault();
      const delta = e.key === 'PageDown' ? 15 : -15;
      const nextIdx = curIdx < 0 ? 0 : Math.max(0, Math.min(pageDataRows.length - 1, curIdx + delta));
      onCurrent?.(pageDataRows[nextIdx][rowKey]);
    } else if (e.key === 'Home') {
      e.preventDefault();
      onCurrent?.(pageDataRows[0][rowKey]);
    } else if (e.key === 'End') {
      e.preventDefault();
      onCurrent?.(pageDataRows[pageDataRows.length - 1][rowKey]);
    } else if (e.key === 'Enter' && curIdx >= 0) {
      e.preventDefault();
      onRowOpen?.(pageDataRows[curIdx]);
    } else if (e.key === ' ' && curIdx >= 0) {
      e.preventDefault();
      toggleOneRow(pageDataRows[curIdx], e);
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
      e.preventDefault();
      onSelect?.(new Set(pageDataRows.map((r) => r[rowKey])));
    } else if (e.key === 'Escape' && selected.size > 0) {
      e.preventDefault();
      onSelect?.(new Set());
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      scrollRef.current?.scrollBy({ left: e.key === 'ArrowRight' ? 120 : -120 });
    }
  };

  const totalColW = columns.reduce((s, c) => s + widthOf(c), 0) + 34;

  return (
    <div
      className="cl-grid-wrap"
      style={density === 'dense' ? { '--grid-row-h': 'var(--grid-row-h-dense)' } : undefined}
    >
      {banner ? <div style={{ padding: 'var(--space-2)' }}>{banner}</div> : null}
      <div
        ref={scrollRef}
        className="cl-grid-scroll"
        role="grid"
        aria-label={label}
        tabIndex={0}
        onKeyDown={onGridKeyDown}
        onScroll={(e) => {
          const el = e.currentTarget;
          setScrolledX(el.scrollLeft > 0);
          onScrollPos?.({ top: el.scrollTop, left: el.scrollLeft });
        }}
      >
        <table className="cl-grid" style={{ width: `max(100%, ${totalColW}px)` }}>
          <colgroup>
            <col style={{ width: 'var(--grid-check-w)' }} />
            {columns.map((c) => (
              <col key={c.code} style={{ width: widthOf(c) }} />
            ))}
            <col />
          </colgroup>
          <thead>
            <tr>
              <th className={`fz ${frozen === 0 && scrolledX ? 'edge' : ''}`} style={{ left: 0, width: 'var(--grid-check-w)', padding: 0, textAlign: 'center' }}>
                <Checkbox
                  label="Select all rows on page"
                  hideLabel
                  checked={allOnPageSelected}
                  indeterminate={someOnPageSelected}
                  onChange={toggleAllOnPage}
                />
              </th>
              {columns.map((col, idx) => {
                const isFrozen = idx < frozen;
                const isEdge = scrolledX && idx === frozen - 1;
                const sortIdx = sort.findIndex((s) => s.code === col.code);
                const sortSpec = sortIdx >= 0 ? sort[sortIdx] : null;
                return (
                  <th
                    key={col.code}
                    data-col={col.code}
                    draggable={!col.locked && !!onReorder}
                    className={`${isFrozen ? 'fz' : ''} ${isEdge ? 'edge' : ''} ${dropCol === col.code ? 'cl-th--drop' : ''}`}
                    style={isFrozen ? { left: frozenOffsets[idx] } : undefined}
                    onDragStart={(e) => {
                      if (col.locked) return;
                      setDragCol(col.code);
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                    onDragOver={(e) => {
                      if (!dragCol || col.locked || dragCol === col.code) return;
                      e.preventDefault();
                      setDropCol(col.code);
                    }}
                    onDragLeave={() => dropCol === col.code && setDropCol(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (dragCol && !col.locked && dragCol !== col.code && onReorder) {
                        const next = columns.map((c) => c.code).filter((c) => c !== dragCol);
                        const at = next.indexOf(col.code);
                        next.splice(Math.max(columns[0]?.locked ? 1 : 0, at), 0, dragCol);
                        onReorder(next);
                      }
                      setDragCol(null);
                      setDropCol(null);
                    }}
                    onDragEnd={() => {
                      setDragCol(null);
                      setDropCol(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.altKey && e.key === 'ArrowDown') {
                        e.preventDefault();
                        onOpenColumnMenu?.(col.code, e.currentTarget);
                      }
                    }}
                  >
                    <div className="cl-grid-h" onClick={(e) => handleSortClick(col, e)}>
                      <span className="cl-grid-hl" title={col.label}>
                        {col.label}
                      </span>
                      {sortSpec ? (
                        <span style={{ color: 'var(--blue-500)', display: 'inline-flex', alignItems: 'center', gap: 1, flex: 'none' }}>
                          {sortSpec.dir === 'asc' ? <ArrowUp size={11} /> : <ArrowDown size={11} />}
                          {sort.length > 1 ? <sup style={{ fontSize: 9 }}>{sortIdx + 1}</sup> : null}
                        </span>
                      ) : null}
                      {col.filtered ? (
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--blue-500)', flex: 'none' }} title="Filtered" />
                      ) : null}
                      {onOpenColumnMenu ? (
                        <button
                          type="button"
                          className="cl-grid-menu-btn"
                          aria-label={`${col.label} column menu`}
                          aria-expanded={menuOpen === col.code}
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenColumnMenu(col.code, e.currentTarget.closest('th'));
                          }}
                        >
                          <ChevronDown size={12} />
                        </button>
                      ) : null}
                    </div>
                    {onResize ? (
                      <div
                        className={`cl-grid-rz ${resizePreview?.code === col.code ? 'cl-grid-rz--on' : ''}`}
                        onClick={(e) => e.stopPropagation()}
                        onMouseDown={(e) => startResize(col, e)}
                        onDoubleClick={(e) => autoFitColumn(col, e)}
                      />
                    ) : null}
                  </th>
                );
              })}
              <th style={{ padding: 0 }} aria-hidden="true" />
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 12 }).map((_, i) => (
                <tr key={`sk-${i}`}>
                  <td className="fz" style={{ left: 0, textAlign: 'center', padding: 0 }}>
                    <span className="cl-sk" style={{ width: 14 }} />
                  </td>
                  {columns.map((c, cIdx) => (
                    <td key={c.code} className={cIdx < frozen ? 'fz' : ''} style={cIdx < frozen ? { left: frozenOffsets[cIdx] } : undefined}>
                      <span className="cl-sk" />
                    </td>
                  ))}
                  <td />
                </tr>
              ))
            ) : pageItems.length === 0 ? null : (
              pageItems.map((item) => {
                if (item.band) {
                  return (
                    <tr
                      key={`band-${item.key}`}
                      className="band"
                      onClick={() => onToggleGroup?.(item.label)}
                    >
                      <td colSpan={columns.length + 2} style={{ paddingLeft: 'var(--space-3)' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                          <ChevronRight size={14} style={{ transform: item.open ? 'rotate(90deg)' : undefined, transition: 'transform var(--ease-ui)' }} />
                          <span>{item.label}</span>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-eyebrow)', color: 'var(--text-tertiary)' }}>
                            {item.count.toLocaleString()}
                          </span>
                        </span>
                      </td>
                    </tr>
                  );
                }

                const key = item[rowKey];
                const isSel = selected.has(key);
                const isCur = currentKey === key;

                return (
                  <tr
                    key={key}
                    className={`${isSel ? 'sel' : ''} ${isCur ? 'cur' : ''}`}
                    onClick={() => {
                      onCurrent?.(key);
                      onRowOpen?.(item);
                    }}
                  >
                    <td
                      className="fz"
                      style={{ left: 0, width: 'var(--grid-check-w)', padding: 0, textAlign: 'center' }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Checkbox
                        label={`Select ${key}`}
                        hideLabel
                        checked={isSel}
                        onChange={(_, ev) => toggleOneRow(item, ev)}
                      />
                    </td>
                    {columns.map((col, idx) => {
                      const isFrozen = idx < frozen;
                      const isEdge = scrolledX && idx === frozen - 1;
                      const isLoadingCell = cellLoading?.has(col.code);
                      const val = cellValue?.(item, col);
                      const display = col.render ? col.render(item, val) : cellText(col.type, val);
                      const cellCls = [
                        isFrozen ? 'fz' : '',
                        isEdge ? 'edge' : '',
                        col.mono ? 'k' : idx === 1 ? 't' : '',
                        col.type === 'number' || col.type === 'price' ? 'num' : '',
                      ]
                        .filter(Boolean)
                        .join(' ');
                      const titleAttr = typeof display === 'string' && display !== '—' ? display : undefined;

                      return (
                        <td
                          key={col.code}
                          className={cellCls}
                          style={isFrozen ? { left: frozenOffsets[idx] } : undefined}
                          title={titleAttr}
                        >
                          {isLoadingCell ? (
                            <span className="cl-sk" />
                          ) : idx === 0 && rowHref ? (
                            <a
                              href={rowHref(item)}
                              onClick={(e) => {
                                if (!e.metaKey && !e.ctrlKey && !e.shiftKey) e.preventDefault();
                                else e.stopPropagation();
                              }}
                            >
                              {display}
                            </a>
                          ) : (
                            display
                          )}
                        </td>
                      );
                    })}
                    <td />
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        {!loading && pageItems.length === 0 ? emptyState : null}
      </div>
    </div>
  );
}

/* ---- ColumnMenu & FilterControl ------------------------------------------------------------ */
function familyOfType(type) {
  if (type === 'select' || type === 'multiselect') return 'select';
  if (type === 'boolean') return 'boolean';
  if (type === 'number' || type === 'price') return 'number';
  if (type === 'date' || type === 'datetime') return 'date';
  return 'text';
}

function defaultCondition(column) {
  const fam = familyOfType(column.type);
  if (fam === 'select') return { code: column.code, cmp: 'in', value: [] };
  if (fam === 'boolean') return { code: column.code, cmp: 'is', value: true };
  if (fam === 'number') return { code: column.code, cmp: 'eq', value: '' };
  if (fam === 'date') return { code: column.code, cmp: 'last_days', value: 30 };
  return { code: column.code, cmp: 'contains', value: '' };
}

function FilterControl({ column, options = [], value, onChange, onApply }) {
  const fam = familyOfType(column.type);
  const [optSearch, setOptSearch] = React.useState('');
  const cond = value ?? defaultCondition(column);

  if (fam === 'select') {
    const selectedSet = new Set(Array.isArray(cond.value) ? cond.value : cond.value ? [cond.value] : []);
    const filtered = options.filter((o) => !optSearch.trim() || o.label.toLowerCase().includes(optSearch.trim().toLowerCase()));
    const needsList = cond.cmp !== 'empty' && cond.cmp !== 'not_empty';

    return (
      <div style={{ display: 'grid', gap: 'var(--space-2)' }}>
        <Select size="sm" aria-label="Filter operator" value={cond.cmp} onChange={(e) => onChange({ ...cond, cmp: e.target.value })}>
          <option value="in">is any of</option>
          <option value="not_in">is none of</option>
          <option value="empty">is empty</option>
          <option value="not_empty">is not empty</option>
        </Select>
        {needsList ? (
          <>
            <Input size="sm" placeholder="Search options…" value={optSearch} onChange={(e) => setOptSearch(e.target.value)} />
            <div style={{ display: 'flex', gap: 'var(--space-2)', fontSize: 'var(--text-caption)', color: 'var(--link)' }}>
              <button
                type="button"
                style={{ border: 0, background: 'none', padding: 0, cursor: 'pointer', color: 'inherit' }}
                onClick={() => onChange({ ...cond, value: options.map((o) => o.value) })}
              >
                Select all
              </button>
              <button
                type="button"
                style={{ border: 0, background: 'none', padding: 0, cursor: 'pointer', color: 'var(--text-secondary)' }}
                onClick={() => onChange({ ...cond, value: [] })}
              >
                Clear
              </button>
            </div>
            <div style={{ maxHeight: 180, overflow: 'auto', display: 'grid', gap: 2 }}>
              {filtered.map((o) => (
                <label
                  key={o.value}
                  style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 6px', borderRadius: 6, cursor: 'pointer', fontSize: 'var(--text-small)' }}
                >
                  <Checkbox
                    checked={selectedSet.has(o.value)}
                    onChange={(on) => {
                      const next = new Set(selectedSet);
                      on ? next.add(o.value) : next.delete(o.value);
                      onChange({ ...cond, value: [...next] });
                    }}
                  />
                  <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.label}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-eyebrow)', color: 'var(--text-tertiary)' }}>{o.count}</span>
                </label>
              ))}
              {!filtered.length ? <div style={{ padding: 6, fontSize: 'var(--text-caption)', color: 'var(--text-tertiary)' }}>No options match</div> : null}
            </div>
          </>
        ) : null}
      </div>
    );
  }

  if (fam === 'boolean') {
    const val = cond.cmp === 'empty' ? 'empty' : String(cond.value);
    return (
      <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
        {[
          { k: 'true', label: 'Yes', next: { code: column.code, cmp: 'is', value: true } },
          { k: 'false', label: 'No', next: { code: column.code, cmp: 'is', value: false } },
          { k: 'empty', label: 'Not set', next: { code: column.code, cmp: 'empty', value: null } },
        ].map((b) => (
          <Chip key={b.k} active={val === b.k} onClick={() => onChange(b.next)}>
            {b.label}
          </Chip>
        ))}
      </div>
    );
  }

  if (fam === 'number') {
    const [lo, hi] = Array.isArray(cond.value) ? cond.value : [cond.value ?? '', ''];
    const hideVal = cond.cmp === 'empty' || cond.cmp === 'not_empty';
    return (
      <div style={{ display: 'grid', gap: 'var(--space-2)' }}>
        <Select size="sm" aria-label="Filter operator" value={cond.cmp} onChange={(e) => onChange({ ...cond, cmp: e.target.value })}>
          <option value="eq">Equals</option>
          <option value="neq">Does not equal</option>
          <option value="gt">Greater than</option>
          <option value="gte">At least</option>
          <option value="lt">Less than</option>
          <option value="lte">At most</option>
          <option value="between">Between</option>
          <option value="empty">Is empty</option>
          <option value="not_empty">Is not empty</option>
        </Select>
        {!hideVal && cond.cmp === 'between' ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-2)' }}>
            <Input size="sm" type="number" placeholder="Min" value={lo} onChange={(e) => onChange({ ...cond, value: [e.target.value, hi] })} onKeyDown={(e) => e.key === 'Enter' && onApply?.()} />
            <Input size="sm" type="number" placeholder="Max" value={hi} onChange={(e) => onChange({ ...cond, value: [lo, e.target.value] })} onKeyDown={(e) => e.key === 'Enter' && onApply?.()} />
          </div>
        ) : !hideVal ? (
          <Input size="sm" type="number" placeholder="Value" value={lo} onChange={(e) => onChange({ ...cond, value: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && onApply?.()} />
        ) : null}
      </div>
    );
  }

  if (fam === 'date') {
    const [lo, hi] = Array.isArray(cond.value) ? cond.value : [cond.value ?? '', ''];
    const hideVal = cond.cmp === 'empty' || cond.cmp === 'not_empty';
    return (
      <div style={{ display: 'grid', gap: 'var(--space-2)' }}>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {[
            { label: 'Last 7 days', days: 7 },
            { label: 'Last 30 days', days: 30 },
          ].map((p) => (
            <Chip
              key={p.days}
              active={cond.cmp === 'last_days' && Number(cond.value) === p.days}
              onClick={() => onChange({ code: column.code, cmp: 'last_days', value: p.days })}
            >
              {p.label}
            </Chip>
          ))}
        </div>
        <Select size="sm" aria-label="Filter operator" value={cond.cmp} onChange={(e) => onChange({ ...cond, cmp: e.target.value })}>
          <option value="last_days">In last N days</option>
          <option value="on">On date</option>
          <option value="before">Before</option>
          <option value="after">After</option>
          <option value="between">Between</option>
          <option value="empty">Is empty</option>
          <option value="not_empty">Is not empty</option>
        </Select>
        {!hideVal && cond.cmp === 'last_days' ? (
          <Input size="sm" type="number" min={1} placeholder="Days" value={cond.value ?? 30} onChange={(e) => onChange({ ...cond, value: Number(e.target.value) })} onKeyDown={(e) => e.key === 'Enter' && onApply?.()} />
        ) : !hideVal && cond.cmp === 'between' ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-2)' }}>
            <Input size="sm" type="date" value={lo} onChange={(e) => onChange({ ...cond, value: [e.target.value, hi] })} />
            <Input size="sm" type="date" value={hi} onChange={(e) => onChange({ ...cond, value: [lo, e.target.value] })} />
          </div>
        ) : !hideVal ? (
          <Input size="sm" type="date" value={lo} onChange={(e) => onChange({ ...cond, value: e.target.value })} />
        ) : null}
      </div>
    );
  }

  const hideText = cond.cmp === 'empty' || cond.cmp === 'not_empty';
  return (
    <div style={{ display: 'grid', gap: 'var(--space-2)' }}>
      <Select size="sm" aria-label="Filter operator" value={cond.cmp} onChange={(e) => onChange({ ...cond, cmp: e.target.value })}>
        <option value="contains">Contains</option>
        <option value="not_contains">Does not contain</option>
        <option value="eq">Equals</option>
        <option value="neq">Does not equal</option>
        <option value="starts">Starts with</option>
        <option value="empty">Is empty</option>
        <option value="not_empty">Is not empty</option>
      </Select>
      {!hideText ? (
        <Input size="sm" autoFocus placeholder="Text…" value={cond.value ?? ''} onChange={(e) => onChange({ ...cond, value: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && onApply?.()} />
      ) : null}
    </div>
  );
}

export function ColumnMenu({
  column,
  sort = [],
  filter,
  options,
  frozen,
  anchor,
  onClose,
  onSort,
  onSecondarySort,
  onFilter,
  onFreeze,
  onUnfreeze,
  onHide,
  onEditColumns,
}) {
  const menuRef = React.useRef(null);
  const [draft, setDraft] = React.useState(() => filter ?? defaultCondition(column));

  React.useEffect(() => {
    const onDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target) && !anchor?.contains?.(e.target)) {
        onClose?.();
      }
    };
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [anchor, onClose]);

  const pos = React.useMemo(() => {
    if (!anchor?.getBoundingClientRect) return { top: 120, left: 260 };
    const r = anchor.getBoundingClientRect();
    const top = Math.min(window.innerHeight - 400, r.bottom + 4);
    const left = Math.max(8, Math.min(window.innerWidth - 312, r.left));
    return { top: Math.max(8, top), left };
  }, [anchor]);

  const curSort = sort.find((s) => s.code === column.code);
  const canSecondary = sort.length > 0 && sort[0].code !== column.code;

  const applyFilter = () => {
    const fam = familyOfType(column.type);
    const isEmptySpec = draft.cmp !== 'empty' && draft.cmp !== 'not_empty' && fam === 'select' && (!draft.value || !draft.value.length);
    const isEmptyStr = draft.cmp !== 'empty' && draft.cmp !== 'not_empty' && fam !== 'select' && fam !== 'boolean' && (draft.value === '' || draft.value == null);
    onFilter?.(isEmptySpec || isEmptyStr ? null : draft);
    onClose?.();
  };

  return (
    <div ref={menuRef} className="cl-colmenu" style={{ top: pos.top, left: pos.left }} role="dialog" aria-label={`${column.label} menu`}>
      <div className="cl-ey" style={{ padding: '4px 6px' }}>
        Sort · {column.label}
      </div>
      <button type="button" className="cl-menu-item" onClick={() => (onSort?.('asc'), onClose?.())}>
        <ArrowUp size={13} /> Sort A → Z
        {curSort?.dir === 'asc' ? <Check size={13} style={{ marginLeft: 'auto', color: 'var(--blue-500)' }} /> : null}
      </button>
      <button type="button" className="cl-menu-item" onClick={() => (onSort?.('desc'), onClose?.())}>
        <ArrowDown size={13} /> Sort Z → A
        {curSort?.dir === 'desc' ? <Check size={13} style={{ marginLeft: 'auto', color: 'var(--blue-500)' }} /> : null}
      </button>
      {canSecondary && onSecondarySort ? (
        <button type="button" className="cl-menu-item" onClick={() => (onSecondarySort('asc'), onClose?.())}>
          Add as secondary sort
        </button>
      ) : null}
      {curSort ? (
        <button type="button" className="cl-menu-item" onClick={() => (onSort?.(null), onClose?.())}>
          Remove sort
        </button>
      ) : null}

      <hr style={{ border: 0, borderTop: '1px solid var(--border-subtle)', margin: '6px 0' }} />

      <div className="cl-ey" style={{ padding: '4px 6px' }}>
        Filter
      </div>
      <div style={{ padding: '4px 6px' }}>
        <FilterControl column={column} options={options} value={draft} onChange={setDraft} onApply={applyFilter} />
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'var(--space-2)' }}>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              onFilter?.(null);
              onClose?.();
            }}
          >
            Clear
          </Button>
          <Button size="sm" onClick={applyFilter}>
            Apply
          </Button>
        </div>
      </div>

      <hr style={{ border: 0, borderTop: '1px solid var(--border-subtle)', margin: '6px 0' }} />

      <div className="cl-ey" style={{ padding: '4px 6px' }}>
        Column
      </div>
      {onFreeze ? (
        <button type="button" className="cl-menu-item" onClick={() => (onFreeze(), onClose?.())}>
          Freeze up to here
        </button>
      ) : null}
      {frozen && onUnfreeze ? (
        <button type="button" className="cl-menu-item" onClick={() => (onUnfreeze(), onClose?.())}>
          Unfreeze columns
        </button>
      ) : null}
      {!column.locked && onHide ? (
        <button type="button" className="cl-menu-item" onClick={() => (onHide(), onClose?.())}>
          Hide column
        </button>
      ) : null}
      {onEditColumns ? (
        <button type="button" className="cl-menu-item" onClick={() => (onClose?.(), onEditColumns())}>
          Edit columns…
        </button>
      ) : null}
    </div>
  );
}

/* ---- FilterChips & FilterBuilder ----------------------------------------------------------- */
const CMP_LABEL = {
  in: 'is any of',
  not_in: 'is none of',
  is: 'is',
  contains: 'contains',
  not_contains: 'does not contain',
  eq: '=',
  neq: '≠',
  starts: 'starts with',
  gt: '>',
  gte: '≥',
  lt: '<',
  lte: '≤',
  on: 'on',
  before: 'before',
  after: 'after',
  between: 'between',
  last_days: 'last',
  empty: 'is empty',
  not_empty: 'is not empty',
};

function describeCondition(c, fieldByCode) {
  if (Array.isArray(c.items)) {
    return `${c.items.length} ${c.items.length === 1 ? 'rule' : 'rules'} (${c.op?.toUpperCase() || 'AND'})`;
  }
  const f = fieldByCode.get(c.code);
  const name = f?.label ?? c.code;
  const cmp = CMP_LABEL[c.cmp] ?? c.cmp;
  if (c.cmp === 'empty' || c.cmp === 'not_empty') return `${name} ${cmp}`;
  if (c.cmp === 'last_days') return `${name} · last ${c.value} days`;
  if (c.cmp === 'is') return `${name} is ${c.value ? 'Yes' : 'No'}`;
  if (Array.isArray(c.value)) {
    if (c.cmp === 'between') return `${name} ${c.value[0]}–${c.value[1]}`;
    if (c.value.length > 2) return `${name} ${cmp} ${c.value.length}`;
    return `${name} ${cmp} ${c.value.join(', ')}`;
  }
  return `${name} ${cmp} ${c.value}`;
}

export function FilterChips({ tree, fields = [], addFields = [], search, onClearSearch, onEditCondition, onRemove, onAdd, onClear, onEditAll }) {
  const byCode = React.useMemo(() => new Map(fields.map((f) => [f.code, f])), [fields]);
  const [addOpen, setAddOpen] = React.useState(false);
  const addRef = React.useRef(null);

  React.useEffect(() => {
    if (!addOpen) return undefined;
    const onDown = (e) => addRef.current && !addRef.current.contains(e.target) && setAddOpen(false);
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [addOpen]);

  return (
    <div className="cl-chips">
      {search ? (
        <Chip active onRemove={onClearSearch}>
          Search: “{search}”
        </Chip>
      ) : null}
      {(tree?.items ?? []).map((item, idx) => (
        <Chip
          key={idx}
          active
          onClick={(e) => onEditCondition?.(idx, e.currentTarget)}
          onRemove={() => onRemove?.(idx)}
        >
          {describeCondition(item, byCode)}
        </Chip>
      ))}
      <div className="cl-dropdown" ref={addRef}>
        <Chip dashed onClick={() => setAddOpen((o) => !o)}>
          <Plus size={12} /> Filter
        </Chip>
        {addOpen ? (
          <div className="cl-menu-pop" role="menu">
            {addFields.map((f) => (
              <button
                key={f.code}
                type="button"
                className="cl-menu-item"
                onClick={() => {
                  setAddOpen(false);
                  onAdd?.(f.code);
                }}
              >
                {f.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      {(tree?.items?.length ?? 0) > 0 ? (
        <Button size="sm" variant="ghost" onClick={onClear}>
          Clear all
        </Button>
      ) : null}
      <span style={{ flex: 1 }} />
      {onEditAll ? (
        <Button size="sm" variant="ghost" onClick={onEditAll}>
          Edit filters
        </Button>
      ) : null}
    </div>
  );
}

export function FilterBuilder({ tree, fields = [], optionsFor, matchCount, onApply, onClear, onClose }) {
  const [draft, setDraft] = React.useState(() => JSON.parse(JSON.stringify(tree ?? { op: 'and', items: [] })));
  const fieldOpts = React.useMemo(
    () => fields.map((f) => ({ code: f.code, label: f.label, secondary: f.group })),
    [fields],
  );
  const byCode = React.useMemo(() => new Map(fields.map((f) => [f.code, f])), [fields]);

  const setGroupOp = (path, op) => {
    setDraft((prev) => {
      const next = structuredClone(prev);
      const target = path == null ? next : next.items[path];
      if (target) target.op = op;
      return next;
    });
  };

  const addCondition = (path) => {
    const first = fields[0];
    if (!first) return;
    setDraft((prev) => {
      const next = structuredClone(prev);
      const target = path == null ? next : next.items[path];
      target?.items.push(defaultCondition(first));
      return next;
    });
  };

  const addGroup = () => {
    const first = fields[0];
    setDraft((prev) => {
      const next = structuredClone(prev);
      next.items.push({ op: 'or', items: first ? [defaultCondition(first)] : [] });
      return next;
    });
  };

  const updateItem = (groupIdx, idx, updater) => {
    setDraft((prev) => {
      const next = structuredClone(prev);
      const list = groupIdx == null ? next.items : next.items[groupIdx].items;
      list[idx] = updater(list[idx]);
      return next;
    });
  };

  const removeItem = (groupIdx, idx) => {
    setDraft((prev) => {
      const next = structuredClone(prev);
      if (groupIdx == null) {
        next.items.splice(idx, 1);
      } else {
        next.items[groupIdx].items.splice(idx, 1);
        if (next.items[groupIdx].items.length === 0) next.items.splice(groupIdx, 1);
      }
      return next;
    });
  };

  const renderCondition = (cond, idx, groupIdx) => {
    const f = byCode.get(cond.code) ?? { code: cond.code, label: cond.code, type: 'text' };
    const fam = familyOfType(f.type);
    const opts = fam === 'select' ? optionsFor?.(f.code) ?? [] : [];

    return (
      <div
        key={idx}
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.2fr) 120px minmax(0, 1fr) 28px',
          gap: 'var(--space-2)',
          alignItems: 'center',
        }}
      >
        <Lookup
          list={`fb-${groupIdx ?? 'r'}-${idx}`}
          value={cond.code}
          options={fieldOpts}
          onChange={(code) => {
            if (!code) return;
            const nf = byCode.get(code) ?? { code, type: 'text' };
            updateItem(groupIdx, idx, () => defaultCondition(nf));
          }}
        />
        {fam === 'select' ? (
          <>
            <Select size="sm" value={cond.cmp} onChange={(e) => updateItem(groupIdx, idx, (c) => ({ ...c, cmp: e.target.value }))}>
              <option value="in">is any of</option>
              <option value="not_in">is none of</option>
              <option value="empty">empty</option>
              <option value="not_empty">not empty</option>
            </Select>
            {cond.cmp === 'empty' || cond.cmp === 'not_empty' ? (
              <span />
            ) : (
              <Select
                size="sm"
                value={Array.isArray(cond.value) ? cond.value[0] ?? '' : cond.value ?? ''}
                onChange={(e) => updateItem(groupIdx, idx, (c) => ({ ...c, value: e.target.value ? [e.target.value] : [] }))}
              >
                <option value="">Pick…</option>
                {opts.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label} ({o.count})
                  </option>
                ))}
              </Select>
            )}
          </>
        ) : fam === 'boolean' ? (
          <>
            <Select size="sm" value="is" disabled>
              <option value="is">is</option>
            </Select>
            <Select
              size="sm"
              value={cond.cmp === 'empty' ? 'empty' : String(!!cond.value)}
              onChange={(e) => {
                const v = e.target.value;
                updateItem(groupIdx, idx, () =>
                  v === 'empty' ? { code: cond.code, cmp: 'empty', value: null } : { code: cond.code, cmp: 'is', value: v === 'true' },
                );
              }}
            >
              <option value="true">Yes</option>
              <option value="false">No</option>
              <option value="empty">Not set</option>
            </Select>
          </>
        ) : (
          <>
            <Select size="sm" value={cond.cmp} onChange={(e) => updateItem(groupIdx, idx, (c) => ({ ...c, cmp: e.target.value }))}>
              {fam === 'number' ? (
                <>
                  <option value="eq">=</option>
                  <option value="neq">≠</option>
                  <option value="gt">&gt;</option>
                  <option value="gte">≥</option>
                  <option value="lt">&lt;</option>
                  <option value="lte">≤</option>
                  <option value="empty">empty</option>
                  <option value="not_empty">not empty</option>
                </>
              ) : fam === 'date' ? (
                <>
                  <option value="last_days">last days</option>
                  <option value="on">on</option>
                  <option value="before">before</option>
                  <option value="after">after</option>
                  <option value="empty">empty</option>
                  <option value="not_empty">not empty</option>
                </>
              ) : (
                <>
                  <option value="contains">contains</option>
                  <option value="not_contains">not contains</option>
                  <option value="eq">equals</option>
                  <option value="starts">starts with</option>
                  <option value="empty">empty</option>
                  <option value="not_empty">not empty</option>
                </>
              )}
            </Select>
            {cond.cmp === 'empty' || cond.cmp === 'not_empty' ? (
              <span />
            ) : (
              <Input
                size="sm"
                type={fam === 'number' || cond.cmp === 'last_days' ? 'number' : fam === 'date' ? 'date' : 'text'}
                value={Array.isArray(cond.value) ? cond.value[0] ?? '' : cond.value ?? ''}
                onChange={(e) => updateItem(groupIdx, idx, (c) => ({ ...c, value: e.target.value }))}
              />
            )}
          </>
        )}
        <Button size="sm" variant="ghost" aria-label="Remove condition" icon={<X size={13} />} onClick={() => removeItem(groupIdx, idx)} />
      </div>
    );
  };

  const count = matchCount ? matchCount(draft) : null;

  return (
    <Drawer open overlay width={480} title="Edit filters" onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', minHeight: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <span className="cl-ey">Match</span>
          <Select size="sm" style={{ width: 90 }} value={draft.op} onChange={(e) => setGroupOp(null, e.target.value)}>
            <option value="and">AND</option>
            <option value="or">OR</option>
          </Select>
          <span style={{ flex: 1 }} />
          <Button size="sm" variant="secondary" icon={<Plus size={13} />} onClick={() => addCondition(null)}>
            Condition
          </Button>
          <Button size="sm" variant="ghost" icon={<Plus size={13} />} onClick={addGroup}>
            Group
          </Button>
        </div>

        {draft.items.length === 0 ? (
          <div style={{ color: 'var(--text-tertiary)', fontSize: 'var(--text-small)', padding: 'var(--space-4) 0' }}>
            No filter conditions. Add a condition above.
          </div>
        ) : null}

        <div style={{ display: 'grid', gap: 'var(--space-2)' }}>
          {draft.items.map((item, idx) =>
            Array.isArray(item.items) ? (
              <div
                key={idx}
                style={{
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-card)',
                  padding: 'var(--space-3)',
                  background: 'var(--bg-well)',
                  display: 'grid',
                  gap: 'var(--space-2)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <Select size="sm" style={{ width: 84 }} value={item.op} onChange={(e) => setGroupOp(idx, e.target.value)}>
                    <option value="and">AND</option>
                    <option value="or">OR</option>
                  </Select>
                  <span style={{ flex: 1 }} />
                  <Button size="sm" variant="ghost" icon={<Plus size={12} />} onClick={() => addCondition(idx)}>
                    Condition
                  </Button>
                  <Button size="sm" variant="ghost" aria-label="Remove group" icon={<X size={13} />} onClick={() => removeItem(null, idx)} />
                </div>
                {item.items.map((sub, sIdx) => renderCondition(sub, sIdx, idx))}
              </div>
            ) : (
              renderCondition(item, idx, null)
            ),
          )}
        </div>

        <div style={{ marginTop: 'auto', paddingTop: 'var(--space-3)', borderTop: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          {count != null ? (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
              {count.toLocaleString()} match
            </span>
          ) : null}
          <span style={{ flex: 1 }} />
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setDraft({ op: 'and', items: [] });
              onClear?.();
            }}
          >
            Clear
          </Button>
          <Button size="sm" onClick={() => onApply?.(draft)}>
            Apply
          </Button>
        </div>
      </div>
    </Drawer>
  );
}

/* ---- ColumnsPanel -------------------------------------------------------------------------- */
export function ColumnsPanel({ shown = [], fields = [], onChange, onReset, onAdded, onClose }) {
  const [q, setQ] = React.useState('');
  const [openGroups, setOpenGroups] = React.useState(() => new Set());
  const [dragIdx, setDragIdx] = React.useState(null);
  const byCode = React.useMemo(() => new Map(fields.map((f) => [f.code, f])), [fields]);
  const shownSet = React.useMemo(() => new Set(shown.map((c) => c.code)), [shown]);

  const grouped = React.useMemo(() => {
    const query = q.trim().toLowerCase();
    const map = new Map();
    for (const f of fields) {
      if (query && !f.label.toLowerCase().includes(query) && !f.code.toLowerCase().includes(query)) continue;
      const g = f.group || 'Other';
      if (!map.has(g)) map.set(g, []);
      map.get(g).push(f);
    }
    return [...map.entries()];
  }, [fields, q]);

  const move = (from, to) => {
    if (from === 0 || to === 0 || from === to) return;
    const next = [...shown];
    const [picked] = next.splice(from, 1);
    next.splice(to, 0, picked);
    onChange?.(next);
  };

  return (
    <Drawer open overlay width={360} title="Columns" onClose={onClose}>
      <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: 'var(--space-2)' }}>
            <span className="cl-ey">Shown ({shown.length})</span>
            <button
              type="button"
              onClick={onReset}
              style={{ marginLeft: 'auto', border: 0, background: 'none', color: 'var(--link)', fontSize: 'var(--text-caption)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <RotateCcw size={11} /> Reset to saved
            </button>
          </div>
          <div style={{ display: 'grid', gap: 2 }}>
            {shown.map((col, idx) => {
              const f = byCode.get(col.code) ?? { code: col.code, label: col.code, group: '' };
              const locked = idx === 0;
              return (
                <div
                  key={col.code}
                  draggable={!locked}
                  onDragStart={() => setDragIdx(idx)}
                  onDragOver={(e) => !locked && dragIdx != null && e.preventDefault()}
                  onDrop={() => {
                    if (dragIdx != null && !locked) move(dragIdx, idx);
                    setDragIdx(null);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-2)',
                    height: 32,
                    padding: '0 var(--space-2)',
                    borderRadius: 'var(--radius-chip)',
                    background: 'var(--bg-well)',
                  }}
                >
                  {locked ? (
                    <Lock size={12} color="var(--text-faint)" style={{ flex: 'none' }} />
                  ) : (
                    <GripVertical size={13} color="var(--text-faint)" style={{ cursor: 'grab', flex: 'none' }} />
                  )}
                  <Checkbox
                    checked
                    disabled={locked}
                    onChange={() => !locked && onChange?.(shown.filter((c) => c.code !== col.code))}
                  />
                  <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 'var(--text-small)' }}>
                    {f.label}
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-eyebrow)', color: 'var(--text-tertiary)' }}>
                    {col.width}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <hr style={{ border: 0, borderTop: '1px solid var(--border-subtle)', margin: 0 }} />

        <div>
          <div className="cl-ey" style={{ marginBottom: 'var(--space-2)' }}>
            Add columns ({fields.length})
          </div>
          <Input size="sm" search placeholder="Find a field…" value={q} onChange={(e) => setQ(e.target.value)} />
          <div style={{ marginTop: 'var(--space-2)' }}>
            {grouped.map(([group, list]) => {
              const isOpen = !!q.trim() || openGroups.has(group);
              return (
                <React.Fragment key={group}>
                  <GroupRow
                    depth={0}
                    label={group}
                    count={list.length}
                    open={isOpen}
                    onToggle={() =>
                      setOpenGroups((s) => {
                        const n = new Set(s);
                        n.has(group) ? n.delete(group) : n.add(group);
                        return n;
                      })
                    }
                  />
                  {isOpen
                    ? list.map((f) => {
                        const added = shownSet.has(f.code);
                        const locked = shown[0]?.code === f.code;
                        return (
                          <button
                            key={f.code}
                            type="button"
                            disabled={locked}
                            onClick={() => {
                              if (added) {
                                if (!locked) onChange?.(shown.filter((c) => c.code !== f.code));
                              } else {
                                onChange?.([...shown, { code: f.code, width: 160 }]);
                                onAdded?.(f.code);
                              }
                            }}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 'var(--space-2)',
                              width: '100%',
                              textAlign: 'left',
                              height: 30,
                              padding: '0 var(--space-2) 0 var(--space-6)',
                              border: 0,
                              background: 'transparent',
                              borderRadius: 'var(--radius-chip)',
                              cursor: locked ? 'default' : 'pointer',
                              color: added ? 'var(--text-faint)' : 'var(--ink)',
                              fontSize: 'var(--text-small)',
                            }}
                          >
                            <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.label}</span>
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-label)', color: 'var(--text-faint)' }}>{f.code}</span>
                            {added ? <Check size={12} color="var(--blue-500)" /> : <Plus size={12} color="var(--text-tertiary)" />}
                          </button>
                        );
                      })
                    : null}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>
    </Drawer>
  );
}

/* ---- ViewSwitcher -------------------------------------------------------------------------- */
export function ViewSwitcher({
  views = [],
  current,
  modified,
  drafts,
  defaultId,
  canSave,
  onPick,
  onSave,
  onSaveAs,
  onRename,
  onDelete,
  onSetDefault,
  onDuplicate,
  onShare,
  onReset,
}) {
  const [open, setOpen] = React.useState(false);
  const [q, setQ] = React.useState('');
  const [actionFor, setActionFor] = React.useState(null);
  const ref = React.useRef(null);

  React.useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
        setActionFor(null);
      }
    };
    const onKey = (e) => e.key === 'Escape' && (setOpen(false), setActionFor(null));
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const activeView = views.find((v) => v.id === current) ?? views[0];
  const filtered = views.filter((v) => !q.trim() || v.name.toLowerCase().includes(q.trim().toLowerCase()));
  const sections = [
    ['System', filtered.filter((v) => v.scope === 'system')],
    ['Shared', filtered.filter((v) => v.scope === 'shared')],
    ['Mine', filtered.filter((v) => v.scope === 'personal')],
  ].filter(([, list]) => list.length > 0);

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }} ref={ref}>
      <div style={{ position: 'relative', display: 'inline-block' }}>
        <button
          type="button"
          className="cl-vs-btn"
          aria-expanded={open}
          aria-haspopup="menu"
          onClick={() => setOpen((o) => !o)}
        >
          <span>{activeView?.name ?? 'Products'}</span>
          <ChevronDown size={15} color="var(--text-tertiary)" />
        </button>

        {open ? (
          <div className="cl-menu-pop" style={{ width: 320, left: 0 }} role="menu">
            <div style={{ padding: 4 }}>
              <Input size="sm" search placeholder="Find a view…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            {sections.map(([title, list]) => (
              <React.Fragment key={title}>
                <div className="cl-ey" style={{ padding: '6px 8px 2px' }}>
                  {title}
                </div>
                {list.map((v) => (
                  <div key={v.id} style={{ position: 'relative' }}>
                    <div
                      role="menuitem"
                      tabIndex={0}
                      className={`cl-menu-item ${v.id === current ? 'cl-menu-item--active' : ''}`}
                      onClick={() => {
                        setOpen(false);
                        setActionFor(null);
                        onPick?.(v.id);
                      }}
                      onKeyDown={(e) => e.key === 'Enter' && (setOpen(false), onPick?.(v.id))}
                    >
                      <span className="cl-menu-tick">{v.id === current ? <Check size={13} /> : null}</span>
                      {v.id === defaultId ? <Star size={11} color="var(--amber-500)" fill="var(--amber-500)" /> : null}
                      {drafts?.has(v.id) ? <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--amber-500)' }} title="Unsaved draft" /> : null}
                      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>{v.name}</span>
                      {v.count != null ? (
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-eyebrow)', color: 'var(--text-tertiary)' }}>
                          {Number(v.count).toLocaleString()}
                        </span>
                      ) : null}
                      <button
                        type="button"
                        aria-label={`Options for ${v.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setActionFor((cur) => (cur === v.id ? null : v.id));
                        }}
                        style={{ border: 0, background: 'transparent', padding: 2, cursor: 'pointer', color: 'var(--text-tertiary)', display: 'grid' }}
                      >
                        <MoreHorizontal size={13} />
                      </button>
                    </div>
                    {actionFor === v.id ? (
                      <div style={{ padding: '4px 8px 6px 28px', display: 'flex', flexWrap: 'wrap', gap: 4, background: 'var(--bg-well)', borderRadius: 6, margin: '2px 4px' }}>
                        <Button size="sm" variant="ghost" onClick={() => (onSetDefault?.(v.id), setActionFor(null), setOpen(false))}>
                          Set default
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => (onDuplicate?.(v.id), setActionFor(null), setOpen(false))}>
                          Duplicate
                        </Button>
                        {v.scope !== 'system' ? (
                          <>
                            <Button size="sm" variant="ghost" onClick={() => (onRename?.(v.id), setActionFor(null), setOpen(false))}>
                              Rename
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => (onShare?.(v.id), setActionFor(null), setOpen(false))}>
                              {v.scope === 'shared' ? 'Make personal' : 'Share'}
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => (onDelete?.(v.id), setActionFor(null), setOpen(false))}>
                              Delete
                            </Button>
                          </>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                ))}
              </React.Fragment>
            ))}
          </div>
        ) : null}
      </div>

      {modified ? (
        <>
          <StatusChip plain status="attention">
            Modified
          </StatusChip>
          {canSave ? (
            <Button size="sm" variant="secondary" onClick={onSave}>
              Save
            </Button>
          ) : null}
          <Button size="sm" variant="ghost" onClick={onSaveAs}>
            Save as new
          </Button>
          <Button size="sm" variant="ghost" onClick={onReset}>
            Reset
          </Button>
        </>
      ) : null}
    </div>
  );
}

/* ---- BulkBar ------------------------------------------------------------------------------- */
export function BulkBar({ count = 0, total = 0, allMatching = false, onSelectAll, onClear, children }) {
  if (!count) return null;
  return (
    <div className="cl-bulk" role="region" aria-label="Bulk actions">
      <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{count.toLocaleString()} selected</span>
      {total > count && !allMatching ? (
        <button
          type="button"
          onClick={onSelectAll}
          style={{ border: 0, background: 'none', padding: 0, color: 'var(--blue-on-dark)', fontSize: 'var(--text-small)', cursor: 'pointer' }}
        >
          Select all {total.toLocaleString()} matching
        </button>
      ) : allMatching ? (
        <span style={{ fontSize: 'var(--text-small)', color: 'var(--text-tertiary)' }}>All {total.toLocaleString()} selected</span>
      ) : null}
      <span style={{ width: 1, height: 'var(--control-h-sm)', background: 'var(--border-default)', margin: '0 var(--space-1)' }} />
      {children}
      <Button size="sm" variant="ghost" aria-label="Clear selection" icon={<X size={14} />} onClick={onClear} />
    </div>
  );
}
