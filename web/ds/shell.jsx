import React from 'react';
import { ArrowLeft, Check, ChevronDown, ChevronRight, ChevronsLeft, ChevronsRight, Filter, Folder, Plus, X } from 'lucide-react';
import { Avatar, Button, Input } from './primitives.jsx';

export function Sidebar({ brand, header, primary, sections = [], footer, collapsed = false, onToggle, tone, 'aria-label': ariaLabel = 'Navigation' }) {
  const cls = ['cl-sidebar', tone === 'dark' ? 'cl-sidebar--dark' : '', collapsed ? 'cl-sidebar--collapsed' : ''].filter(Boolean).join(' ');
  return (
    <nav className={cls} aria-label={ariaLabel}>
      {onToggle ? (
        <button
          type="button"
          className="cl-sidebar-collapse"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          title={collapsed ? 'Expand sidebar (Ctrl+B)' : 'Collapse sidebar (Ctrl+B)'}
          onClick={onToggle}
        >
          {collapsed ? <ChevronsRight size={13} /> : <ChevronsLeft size={13} />}
        </button>
      ) : null}

      <div className="cl-sidebar-top">
        {brand ? (
          <a
            href={brand.href || '#'}
            className="cl-sidebar-brand"
            title={collapsed ? 'Clane PIM' : undefined}
            onClick={(e) => {
              if (brand.onClick) {
                e.preventDefault();
                brand.onClick(e);
              }
            }}
          >
            {brand.mark}
            {!collapsed ? brand.label : null}
          </a>
        ) : null}

        {!collapsed && header ? <div>{header}</div> : null}

        {primary ? (
          <div className="cl-sidebar-primary">
            <Button
              variant="cta"
              size={collapsed ? 'md' : 'lg'}
              aria-label={primary.label}
              title={collapsed ? primary.label : undefined}
              icon={<Plus size={16} strokeWidth={2.4} />}
              onClick={primary.onClick}
            >
              {!collapsed ? primary.label : null}
            </Button>
          </div>
        ) : null}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {sections.map((sec, sIdx) => (
            <React.Fragment key={sec.label || sIdx}>
              {!collapsed && sec.label ? <div className="cl-sidebar-sec-label">{sec.label}</div> : null}
              {sec.items.map((item) => {
                const count = item.meta;
                const isZero = count === 0 || count === '0';
                const isAmber = item.tone === 'amber' && !isZero;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="cl-sidebar-row"
                    aria-current={item.active ? 'page' : undefined}
                    title={collapsed ? item.label : undefined}
                    onClick={item.onClick}
                  >
                    <span style={{ display: 'grid', flex: 'none' }}>{item.icon}</span>
                    {!collapsed ? (
                      <>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.label}</span>
                        {count !== undefined && count !== null ? (
                          <span className={`cl-sidebar-count ${isZero ? 'cl-sidebar-count--zero' : ''} ${isAmber ? 'cl-sidebar-count--amber' : ''}`}>
                            {count}
                          </span>
                        ) : null}
                      </>
                    ) : null}
                  </button>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>

      {footer ? <div className="cl-sidebar-foot">{footer}</div> : null}
    </nav>
  );
}

export function PageHeader({ back, title, sub, children }) {
  return (
    <header className="cl-topbar">
      {back ? (
        typeof back === 'string' ? (
          <a href={back} aria-label="Back" className="cl-btn cl-btn--ghost cl-btn--sm cl-btn--icon">
            <ArrowLeft size={16} />
          </a>
        ) : (
          <Button size="sm" variant="ghost" aria-label="Back" icon={<ArrowLeft size={16} />} onClick={back} />
        )
      ) : null}
      <h1 className="cl-pageheader-title" title={typeof title === 'string' ? title : undefined}>
        {title}
      </h1>
      {sub ? <span className="cl-pageheader-sub">{sub}</span> : null}
      {children ? <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flex: 'none' }}>{children}</div> : null}
    </header>
  );
}

export function SearchBar({ placeholder = 'Search', value = '', onChange, count, width = 520 }) {
  const inputRef = React.useRef(null);

  React.useEffect(() => {
    const onKey = (e) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t && (/INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable)) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="cl-topbar">
      <div style={{ position: 'relative', width: '100%', maxWidth: width }}>
        <Input
          ref={inputRef}
          size="sm"
          search
          kbd={value ? undefined : '/'}
          aria-label={placeholder}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
        />
        {value ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              onChange?.('');
              inputRef.current?.focus();
            }}
            style={{
              position: 'absolute',
              right: 6,
              top: '50%',
              transform: 'translateY(-50%)',
              width: 20,
              height: 20,
              display: 'grid',
              placeItems: 'center',
              border: 0,
              background: 'transparent',
              color: 'var(--text-tertiary)',
              cursor: 'pointer',
              borderRadius: 4,
            }}
          >
            <X size={13} />
          </button>
        ) : null}
      </div>
      {count !== undefined && count !== null ? (
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-caption)', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
          {count}
        </span>
      ) : null}
    </div>
  );
}

export function PageHead({ title, sub, children }) {
  return (
    <div className="cl-head">
      <div className="cl-head-left">
        {title ? (typeof title === 'string' ? <h1 className="cl-head-title">{title}</h1> : title) : null}
        {sub ? <p className="cl-head-sub">{sub}</p> : null}
      </div>
      {children ? <div className="cl-head-acts">{children}</div> : null}
    </div>
  );
}

export function FilterSelect({ icon, label, value, items = [], active = false }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef(null);

  React.useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="cl-dropdown" ref={ref}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          height: 'var(--control-h)',
          padding: '0 var(--space-3)',
          border: 'var(--border-w) solid',
          borderColor: active ? 'color-mix(in srgb, var(--blue-500) 50%, transparent)' : 'var(--border-mid)',
          borderRadius: 'var(--radius-btn)',
          background: active ? 'var(--blue-tint)' : 'var(--surface-card)',
          color: 'var(--text-primary)',
          fontSize: 'var(--text-small)',
          cursor: 'pointer',
          boxShadow: 'var(--shadow-card)',
          whiteSpace: 'nowrap',
        }}
      >
        {icon || <Filter size={13} color="var(--text-tertiary)" />}
        <span>{label}</span>
        {value ? <span style={{ color: 'var(--text-secondary)' }}>· {value}</span> : null}
        <ChevronDown size={13} color="var(--text-tertiary)" />
      </button>
      {open ? (
        <div className="cl-menu-pop cl-menu-pop--right" role="menu">
          {items.map((it, idx) => (
            <button
              key={idx}
              type="button"
              role="menuitem"
              className={`cl-menu-item ${it.active ? 'cl-menu-item--active' : ''}`}
              onClick={() => {
                setOpen(false);
                it.onClick?.();
              }}
            >
              <span className="cl-menu-tick">{it.active ? <Check size={13} /> : null}</span>
              <span>{it.label}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function ViewToggle({ label = 'View', views = [], current, onPick }) {
  return (
    <div className="cl-vt" role="group" aria-label={label}>
      {views.map((v) => (
        <button
          key={v.id}
          type="button"
          title={v.label}
          aria-label={v.label}
          aria-pressed={current === v.id}
          onClick={() => onPick?.(v.id)}
        >
          {v.icon}
        </button>
      ))}
    </div>
  );
}

export function ListPanel({ children }) {
  return <div className="cl-list-panel">{children}</div>;
}

export function GroupRow({ depth = 0, icon, label, eyebrow, count, people = [], open = false, current = false, onToggle, menu }) {
  return (
    <div
      className={`cl-grow ${open ? 'cl-grow--open' : ''} ${current ? 'cl-grow--cur' : ''}`}
      style={{ '--d': depth }}
      role="button"
      tabIndex={0}
      aria-expanded={open}
      onClick={onToggle}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onToggle?.())}
    >
      <span className="cl-grow-ch">
        <ChevronRight size={14} />
      </span>
      <span className="cl-grow-icon">{icon || <Folder size={15} />}</span>
      <span className="cl-grow-label">{label}</span>
      {eyebrow ? <span className="cl-ey">{eyebrow}</span> : null}
      {people?.length ? (
        <span style={{ display: 'inline-flex', alignItems: 'center' }}>
          {people.slice(0, 3).map((p, i) => {
            const name = typeof p === 'string' ? p : p.name;
            const src = typeof p === 'string' ? undefined : p.src;
            return (
              <span key={i} style={{ marginLeft: i ? -6 : 0 }}>
                <Avatar name={name} src={src} size={20} />
              </span>
            );
          })}
        </span>
      ) : null}
      {count !== undefined && count !== null ? (
        <span className={`cl-grow-cnt ${count === 0 ? 'cl-grow-cnt--zero' : ''}`}>{count.toLocaleString()}</span>
      ) : null}
      {menu ? <span onClick={(e) => e.stopPropagation()}>{menu}</span> : null}
    </div>
  );
}

export function RecordRow({ depth = 0, tile, title, sub, meta, selected = false, onOpen, actions }) {
  return (
    <div
      className={`cl-rrow ${selected ? 'cl-rrow--sel' : ''} ${onOpen ? 'cl-rrow--clickable' : ''}`}
      style={{ '--d': depth }}
      role={onOpen ? 'button' : undefined}
      tabIndex={onOpen ? 0 : undefined}
      onClick={onOpen}
      onKeyDown={onOpen ? (e) => e.key === 'Enter' && onOpen(e) : undefined}
    >
      {tile !== undefined && tile !== null ? <span className="cl-rrow-tile">{tile}</span> : null}
      <div className="cl-rrow-tx">
        <span className="cl-rrow-title">{title}</span>
        {sub ? <span className="cl-rrow-sub">{sub}</span> : null}
      </div>
      {meta ? <div className="cl-rrow-meta">{meta}</div> : null}
      {actions ? (
        <div className="cl-rrow-acts" onClick={(e) => e.stopPropagation()}>
          {actions}
        </div>
      ) : null}
    </div>
  );
}

export function StatusLine({ children }) {
  return <footer className="cl-statusline">{children}</footer>;
}
