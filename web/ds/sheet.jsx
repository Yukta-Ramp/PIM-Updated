import React from 'react';
import { Check, Search, X } from 'lucide-react';
import { Input, Spinner } from './primitives.jsx';

const fold = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export function FieldRow({ label, htmlFor, required, dirty, error, hint, span, children }) {
  const cls = ['cl-fr', span ? 'cl-fr--span' : '', dirty ? 'cl-fr--dirty' : ''].filter(Boolean).join(' ');
  return (
    <div className={cls}>
      <label className="cl-fr-label" htmlFor={htmlFor} title={typeof label === 'string' ? label : undefined}>
        {label}
        {required ? <span className="cl-fr-req">*</span> : null}
      </label>
      <div className="cl-fr-v">
        {children}
        {error ? <div className="cl-fr-err">{error}</div> : null}
        {!error && hint ? <div className="cl-fr-hint">{hint}</div> : null}
      </div>
    </div>
  );
}

export function ReadValue({ id, html, lines, link, children }) {
  const [expanded, setExpanded] = React.useState(false);
  const [overflows, setOverflows] = React.useState(false);
  const contentRef = React.useRef(null);

  const empty = !html && (children == null || children === '');

  React.useEffect(() => {
    setExpanded(false);
  }, [html, children]);

  React.useEffect(() => {
    const el = contentRef.current;
    if (!el || !lines || expanded) return;
    setOverflows(el.scrollHeight > el.clientHeight + 2);
  }, [html, children, lines, expanded]);

  if (empty) {
    return (
      <span id={id} className="cl-read cl-read--empty">
        —
      </span>
    );
  }

  const clampStyle =
    lines && !expanded
      ? {
          display: '-webkit-box',
          WebkitLineClamp: lines,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }
      : undefined;

  if (html) {
    return (
      <div>
        <div
          id={id}
          ref={contentRef}
          className="cl-read pim-rich"
          style={clampStyle}
          dangerouslySetInnerHTML={{ __html: html }}
        />
        {(overflows || expanded) && lines ? (
          <button type="button" className="cl-showmore" onClick={() => setExpanded((e) => !e)}>
            {expanded ? 'Show less' : 'Show more'}
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div>
      <span
        id={id}
        ref={contentRef}
        className={`cl-read ${link ? 'cl-read--link' : ''}`}
        style={clampStyle}
      >
        {children}
      </span>
      {(overflows || expanded) && lines ? (
        <button type="button" className="cl-showmore" onClick={() => setExpanded((e) => !e)}>
          {expanded ? 'Show less' : 'Show more'}
        </button>
      ) : null}
    </div>
  );
}

function readRecent(list) {
  if (!list) return [];
  try {
    const raw = JSON.parse(localStorage.getItem(`pim.recent.${list}`) ?? '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function writeRecent(list, code) {
  if (!list || !code) return;
  try {
    const next = [code, ...readRecent(list).filter((c) => c !== code)].slice(0, 5);
    localStorage.setItem(`pim.recent.${list}`, JSON.stringify(next));
  } catch {
    /* ignore storage errors */
  }
}

function highlightMatch(text, query) {
  const str = String(text ?? '');
  const q = query?.trim();
  if (!q) return str;
  const idx = str.toLowerCase().indexOf(q.toLowerCase());
  if (idx < 0) return str;
  return (
    <>
      {str.slice(0, idx)}
      <strong style={{ fontWeight: 600 }}>{str.slice(idx, idx + q.length)}</strong>
      {str.slice(idx + q.length)}
    </>
  );
}

export function Lookup({ id, list, value, options = [], onChange, invalid, placeholder = 'Search…', width = 320, disabled, readOnly }) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState(null);
  const [activeIdx, setActiveIdx] = React.useState(0);
  const rootRef = React.useRef(null);
  const inputRef = React.useRef(null);

  const byCode = React.useMemo(() => new Map(options.map((o) => [o.code, o])), [options]);
  const selected = value != null ? byCode.get(value) : null;
  const displayValue = query !== null ? query : selected?.label ?? (value ?? '');

  React.useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
        setQuery(null);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const { recents, shown, totalMatches } = React.useMemo(() => {
    const q = fold(query ?? '').trim();
    if (!q) {
      const rCodes = readRecent(list).filter((c) => byCode.has(c));
      const rOpts = rCodes.map((c) => byCode.get(c));
      const rSet = new Set(rCodes);
      const rest = options.filter((o) => !rSet.has(o.code)).slice(0, 60);
      return { recents: rOpts, shown: rest, totalMatches: options.length };
    }
    const matches = options.filter(
      (o) => fold(o.label).includes(q) || fold(o.code).includes(q) || fold(o.secondary).includes(q),
    );
    return { recents: [], shown: matches.slice(0, 60), totalMatches: matches.length };
  }, [options, byCode, list, query, open]);

  const flat = React.useMemo(() => [...recents, ...shown], [recents, shown]);

  React.useEffect(() => {
    if (activeIdx >= flat.length) setActiveIdx(Math.max(0, flat.length - 1));
  }, [flat.length, activeIdx]);

  if (readOnly) {
    return <ReadValue id={id} link>{selected?.label ?? value}</ReadValue>;
  }

  const pick = (opt) => {
    if (!opt) return;
    writeRecent(list, opt.code);
    onChange?.(opt.code);
    setQuery(null);
    setOpen(false);
  };

  const clear = (e) => {
    e?.stopPropagation();
    onChange?.(null);
    setQuery(null);
    setOpen(false);
    inputRef.current?.focus();
  };

  const onKeyDown = (e) => {
    if (disabled) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        if (query === null) setQuery('');
        setActiveIdx(0);
      } else if (flat.length) {
        setActiveIdx((i) => (i + 1) % flat.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (open && flat.length) setActiveIdx((i) => (i - 1 + flat.length) % flat.length);
    } else if (e.key === 'Enter' && open) {
      e.preventDefault();
      if (flat[activeIdx]) pick(flat[activeIdx]);
    } else if (e.key === 'Escape') {
      if (open) {
        e.stopPropagation();
        setOpen(false);
        setQuery(null);
      } else if (query) {
        setQuery(null);
      }
    } else if (e.key === 'Tab' && open) {
      if (query) {
        const q = fold(query.trim());
        const exact = options.filter((o) => fold(o.label) === q || fold(o.code) === q);
        if (exact.length === 1) pick(exact[0]);
      }
      setOpen(false);
      setQuery(null);
    } else if (e.key === 'Backspace' && (query === '' || query === null) && value != null) {
      clear();
    } else if (e.key === 'Home' && open) {
      e.preventDefault();
      setActiveIdx(0);
    } else if (e.key === 'End' && open && flat.length) {
      e.preventDefault();
      setActiveIdx(flat.length - 1);
    }
  };

  const listboxId = `${id || list || 'lookup'}-menu`;
  let cursor = 0;

  return (
    <div className="cl-lookup" ref={rootRef}>
      <div className="cl-input-box">
        <Search size={13} style={{ position: 'absolute', left: 'var(--field-pad-x-sm)', color: 'var(--text-tertiary)', pointerEvents: 'none' }} />
        <Input
          ref={inputRef}
          id={id}
          size="sm"
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          invalid={invalid}
          disabled={disabled}
          placeholder={placeholder}
          value={displayValue}
          style={{ paddingLeft: 'calc(var(--field-pad-x-sm) + 18px)', paddingRight: value != null ? '28px' : undefined }}
          onFocus={() => {
            if (!disabled) {
              setOpen(true);
              if (query === null) setQuery('');
            }
          }}
          onClick={() => {
            if (!disabled && !open) {
              setOpen(true);
              if (query === null) setQuery('');
            }
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIdx(0);
            if (!open) setOpen(true);
          }}
          onKeyDown={onKeyDown}
        />
        {value != null && !disabled ? (
          <button
            type="button"
            aria-label="Clear"
            onMouseDown={(e) => e.preventDefault()}
            onClick={clear}
            style={{
              position: 'absolute',
              right: 4,
              top: '50%',
              transform: 'translateY(-50%)',
              width: 20,
              height: 20,
              display: 'grid',
              placeItems: 'center',
              border: 0,
              borderRadius: 4,
              background: 'transparent',
              color: 'var(--text-tertiary)',
              cursor: 'pointer',
            }}
          >
            <X size={13} />
          </button>
        ) : null}
      </div>

      {open ? (
        <div id={listboxId} role="listbox" className="cl-lookup-menu" style={{ minWidth: width }}>
          <div className="cl-lookup-list">
            {!options.length ? (
              <div style={{ padding: 'var(--space-3)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)', fontSize: 'var(--text-small)', color: 'var(--text-tertiary)' }}>
                <Spinner size={14} /> Nothing in this list yet
              </div>
            ) : flat.length === 0 ? (
              <div style={{ padding: 'var(--space-3)', fontSize: 'var(--text-small)', color: 'var(--text-tertiary)' }}>
                No match for “{query}”
              </div>
            ) : (
              <>
                {recents.length > 0 && (
                  <>
                    <div className="cl-ey" style={{ padding: 'var(--space-1) var(--space-2)' }}>
                      Recent
                    </div>
                    {recents.map((opt) => {
                      const idx = cursor++;
                      return (
                        <button
                          key={`recent-${opt.code}`}
                          type="button"
                          role="option"
                          aria-selected={value === opt.code}
                          className={`cl-menu-item ${idx === activeIdx ? 'cl-menu-item--active' : ''}`}
                          onMouseEnter={() => setActiveIdx(idx)}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => pick(opt)}
                        >
                          <span className="cl-menu-tick">{value === opt.code ? <Check size={13} /> : null}</span>
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{highlightMatch(opt.label, query)}</span>
                          {opt.secondary ? (
                            <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-mono)', fontSize: 'var(--text-meta)', color: 'var(--text-faint)' }}>
                              {opt.secondary}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </>
                )}
                {shown.length > 0 && (
                  <>
                    {!query?.trim() && (
                      <div className="cl-ey" style={{ padding: 'var(--space-1) var(--space-2)' }}>
                        All
                      </div>
                    )}
                    {shown.map((opt) => {
                      const idx = cursor++;
                      return (
                        <button
                          key={opt.code}
                          type="button"
                          role="option"
                          aria-selected={value === opt.code}
                          className={`cl-menu-item ${idx === activeIdx ? 'cl-menu-item--active' : ''}`}
                          onMouseEnter={() => setActiveIdx(idx)}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => pick(opt)}
                        >
                          <span className="cl-menu-tick">{value === opt.code ? <Check size={13} /> : null}</span>
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{highlightMatch(opt.label, query)}</span>
                          {opt.secondary ? (
                            <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-mono)', fontSize: 'var(--text-meta)', color: 'var(--text-faint)' }}>
                              {opt.secondary}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </>
                )}
              </>
            )}
          </div>
          <div className="cl-lookup-foot">
            <span>{totalMatches.toLocaleString()} options</span>
            <span style={{ marginLeft: 'auto' }}>↑↓ · Enter · Esc</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function StageBar({ steps = [], current = -1, right }) {
  return (
    <div className="cl-stage">
      <ol>
        {steps.map((label, idx) => {
          const cls = current >= 0 ? (idx < current ? 'done' : idx === current ? 'now' : '') : '';
          return (
            <li key={label} className={cls}>
              {idx < current && current >= 0 ? <Check size={12} /> : null}
              <span>{label}</span>
            </li>
          );
        })}
      </ol>
      {right ? <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flex: 'none' }}>{right}</div> : null}
    </div>
  );
}

export function SectionIndex({ label = 'Sections', width = 168, items = [], current, onPick }) {
  const [observed, setObserved] = React.useState(items[0]?.id ?? null);
  const activeId = current ?? observed ?? items[0]?.id;

  React.useEffect(() => {
    if (current !== undefined || !items.length || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting);
        if (hit?.target?.id) setObserved(hit.target.id);
      },
      { rootMargin: '-15% 0px -70% 0px', threshold: 0 },
    );
    for (const it of items) {
      const el = document.getElementById(it.id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [current, items.map((i) => i.id).join(',')]);

  return (
    <nav className="cl-index" aria-label={label} style={{ width }}>
      {label ? (
        <div className="cl-ey" style={{ padding: '0 var(--space-2) var(--space-2)' }}>
          {label}
        </div>
      ) : null}
      {items.map((it) => (
        <a
          key={it.id}
          href={`#${it.id}`}
          aria-current={activeId === it.id ? 'true' : undefined}
          onClick={(e) => {
            e.preventDefault();
            onPick?.(it.id);
            setObserved(it.id);
            document.getElementById(it.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
        >
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.label}</span>
          {it.count ? <span className="cl-index-n">{it.count}</span> : null}
        </a>
      ))}
    </nav>
  );
}

export function Sheet({ index, children }) {
  const idxWidth = index?.props?.width ?? 168;
  return (
    <div className="cl-sheet-wrap" style={{ '--index-w': `${idxWidth}px` }}>
      {index}
      <div className="cl-sheet-main">{children}</div>
    </div>
  );
}

Sheet.Group = function SheetGroup({ id, title, sub, children }) {
  return (
    <section id={id} className="cl-grp">
      <h2>
        <span>{title}</span>
        {sub ? (
          <span style={{ marginLeft: 8, fontSize: 'var(--text-caption)', fontWeight: 400, fontFamily: 'var(--font-mono)', color: 'var(--text-tertiary)' }}>
            {sub}
          </span>
        ) : null}
      </h2>
      <div className="cl-grp-grid">{children}</div>
    </section>
  );
};
