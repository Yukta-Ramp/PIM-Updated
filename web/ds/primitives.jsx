import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Info,
  Loader2,
  Minus,
  Search,
  X,
} from 'lucide-react';

export function Logo({ size = 24 }) {
  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: 6,
        background: 'var(--orange-500)',
        color: 'var(--navy-900)',
        display: 'inline-grid',
        placeItems: 'center',
        flex: 'none',
      }}
    >
      <svg viewBox="0 0 24 24" width={Math.round(size * 0.65)} height={Math.round(size * 0.65)} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="5.5" r="2.2" />
        <circle cx="5.5" cy="18" r="2.2" />
        <circle cx="18.5" cy="18" r="2.2" />
        <path d="M12 7.8V12m0 0-5 4m5-4 5 4" />
      </svg>
    </span>
  );
}

export function Avatar({ name = '', size = 28, src }) {
  const initials = String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] || '')
    .join('')
    .toUpperCase() || '?';
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        width={size}
        height={size}
        style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flex: 'none' }}
      />
    );
  }
  return (
    <span
      title={name}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        display: 'inline-grid',
        placeItems: 'center',
        flex: 'none',
        background: 'rgba(62, 123, 250, 0.2)',
        color: 'inherit',
        border: '1px solid var(--border-default)',
        fontFamily: 'var(--font-display)',
        fontWeight: 600,
        fontSize: Math.max(10, Math.round(size * 0.38)),
      }}
    >
      {initials}
    </span>
  );
}

export function Spinner({ size = 18 }) {
  return <Loader2 size={size} className="cl-spin" style={{ color: 'var(--text-tertiary)', flex: 'none' }} aria-label="Loading" />;
}

export const Button = React.forwardRef(function Button(
  { variant = 'primary', size = 'md', icon, children, className = '', type = 'button', ...rest },
  ref,
) {
  const iconOnly = !children && icon;
  const cls = [
    'cl-btn',
    `cl-btn--${variant}`,
    size === 'sm' ? 'cl-btn--sm' : size === 'lg' ? 'cl-btn--lg' : '',
    iconOnly ? 'cl-btn--icon' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <button ref={ref} type={type} className={cls} {...rest}>
      {icon}
      {children}
    </button>
  );
});

export const Input = React.forwardRef(function Input(
  { size = 'md', label, kbd, invalid, search, id, className = '', style, ...rest },
  ref,
) {
  const cls = [
    'cl-input',
    size === 'sm' ? 'cl-input--sm' : '',
    kbd ? 'cl-input--kbd' : '',
    search ? 'cl-input--search' : '',
    invalid ? 'cl-input--bad' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  const field = (
    <div className="cl-input-box">
      {search && <Search size={14} style={{ position: 'absolute', left: 'var(--field-pad-x)', color: 'var(--text-tertiary)', pointerEvents: 'none' }} />}
      <input ref={ref} id={id} className={cls} style={style} {...rest} />
      {kbd && <kbd className="cl-kbd-chip">{kbd}</kbd>}
    </div>
  );
  if (!label) return field;
  return (
    <div className="cl-field-wrap">
      <label className="cl-field-label" htmlFor={id}>
        {label}
      </label>
      {field}
    </div>
  );
});

export const Select = React.forwardRef(function Select(
  { size = 'md', label, invalid, id, className = '', style, children, ...rest },
  ref,
) {
  const cls = ['cl-input', size === 'sm' ? 'cl-input--sm' : '', invalid ? 'cl-input--bad' : '', className].filter(Boolean).join(' ');
  const sel = (
    <select ref={ref} id={id} className={cls} style={style} {...rest}>
      {children}
    </select>
  );
  if (!label) return sel;
  return (
    <div className="cl-field-wrap">
      <label className="cl-field-label" htmlFor={id}>
        {label}
      </label>
      {sel}
    </div>
  );
});

export const Textarea = React.forwardRef(function Textarea(
  { size = 'md', label, invalid, id, className = '', style, ...rest },
  ref,
) {
  const cls = ['cl-input', size === 'sm' ? 'cl-input--sm' : '', invalid ? 'cl-input--bad' : '', className].filter(Boolean).join(' ');
  const ta = <textarea ref={ref} id={id} className={cls} style={style} {...rest} />;
  if (!label) return ta;
  return (
    <div className="cl-field-wrap">
      <label className="cl-field-label" htmlFor={id}>
        {label}
      </label>
      {ta}
    </div>
  );
});

export function Switch({ checked = false, onChange, label, disabled, id, 'aria-label': ariaLabel }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={!!checked}
      aria-label={ariaLabel || label}
      disabled={disabled}
      className={`cl-switch ${checked ? 'cl-switch--on' : ''}`}
      onClick={() => !disabled && onChange?.(!checked)}
    >
      <span className="cl-switch-track">
        <span className="cl-switch-thumb" />
      </span>
      {label ? <span>{label}</span> : null}
    </button>
  );
}

export function Checkbox({ checked = false, indeterminate = false, onChange, onClick, label, hideLabel, disabled, id }) {
  const handleClick = (e) => {
    if (disabled) return;
    onClick?.(e);
    onChange?.(!checked, e);
  };
  return (
    <span className={`cl-cb-wrap ${disabled ? 'cl-cb-wrap--disabled' : ''}`}>
      <button
        id={id}
        type="button"
        role="checkbox"
        aria-checked={indeterminate ? 'mixed' : !!checked}
        aria-label={label}
        disabled={disabled}
        className={`cl-cb ${indeterminate ? 'cl-cb--mixed' : checked ? 'cl-cb--checked' : ''}`}
        onClick={handleClick}
      >
        {indeterminate ? <Minus size={11} strokeWidth={3} /> : checked ? <Check size={11} strokeWidth={3} /> : null}
      </button>
      {label && !hideLabel ? <span onClick={handleClick}>{label}</span> : null}
    </span>
  );
}

export function Chip({ active, dashed, onClick, onRemove, children, style, className = '' }) {
  const cls = ['cl-chip-btn', active ? 'cl-chip-btn--active' : '', dashed ? 'cl-chip-btn--dashed' : '', className].filter(Boolean).join(' ');
  return (
    <span className={cls} style={style} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined} onClick={onClick} onKeyDown={onClick ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onClick(e)) : undefined}>
      {children}
      {onRemove ? (
        <button
          type="button"
          className="cl-chip-x"
          aria-label="Remove"
          onClick={(e) => {
            e.stopPropagation();
            onRemove(e);
          }}
        >
          <X size={11} />
        </button>
      ) : null}
    </span>
  );
}

export function StatusChip({ plain = false, status = 'off', children }) {
  return <span className={`cl-status-chip cl-status-chip--${status} ${plain ? 'cl-status-chip--plain' : ''}`}>{children}</span>;
}

export function Banner({ tone = 'info', title, action, onAction, onClose, children, style }) {
  const Icon = tone === 'danger' ? AlertCircle : tone === 'attention' ? AlertTriangle : tone === 'success' ? CheckCircle2 : Info;
  const iconColor = tone === 'danger' ? 'var(--red-500)' : tone === 'attention' ? 'var(--amber-500)' : tone === 'success' ? 'var(--green-600)' : 'var(--blue-500)';
  return (
    <div className={`cl-banner cl-banner--${tone}`} role="status" style={style}>
      <Icon size={16} style={{ color: iconColor, marginTop: 2, flex: 'none' }} />
      <div className="cl-banner-body">
        {title ? <div className="cl-banner-title">{title}</div> : null}
        {children ? <div className="cl-banner-text">{children}</div> : null}
      </div>
      {action && onAction ? (
        <Button size="sm" variant="secondary" onClick={onAction}>
          {action}
        </Button>
      ) : null}
      {onClose ? (
        <Button size="sm" variant="ghost" aria-label="Close" icon={<X size={14} />} onClick={onClose} />
      ) : null}
    </div>
  );
}

export function Card({ children, style, className = '' }) {
  return (
    <div className={`cl-card ${className}`} style={style}>
      {children}
    </div>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="cl-empty">
      <div className="cl-empty-title">{title}</div>
      {description ? <div className="cl-empty-desc">{description}</div> : null}
      {action ? <div style={{ marginTop: 'var(--space-2)' }}>{action}</div> : null}
    </div>
  );
}

export function ProgressBar({ value = 0, color, formatValue }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div className="cl-progress">
      <div className="cl-progress-track">
        <div className="cl-progress-fill" style={{ width: `${pct}%`, background: color || 'var(--blue-500)' }} />
      </div>
      <span className="cl-progress-val">{formatValue ? formatValue(pct) : `${pct}%`}</span>
    </div>
  );
}

export function ApprovalCard({ title, description, rows = [], approveLabel = 'Approve', rejectLabel = 'Reject', resolved, onApprove, onReject }) {
  return (
    <div className="cl-approval" style={resolved === 'rejected' ? { opacity: 0.6 } : resolved === 'approved' ? { borderColor: 'var(--green-600)' } : undefined}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
        <div className="cl-approval-title">{title}</div>
        {resolved === 'approved' && <StatusChip plain status="done">Applied</StatusChip>}
        {resolved === 'rejected' && <StatusChip plain status="off">Skipped</StatusChip>}
      </div>
      {description ? <div className="cl-approval-desc">{description}</div> : null}
      <div className="cl-approval-rows">
        {rows.map((r, i) => (
          <div key={i} className="cl-approval-row">
            <span className="cl-approval-k">{r.label}</span>
            <span className="cl-approval-v">{r.value}</span>
          </div>
        ))}
      </div>
      <div className="cl-approval-foot">
        <Button size="sm" variant="ghost" onClick={onReject}>
          {rejectLabel}
        </Button>
        <Button size="sm" variant={resolved === 'approved' ? 'secondary' : 'primary'} onClick={onApprove}>
          {approveLabel}
        </Button>
      </div>
    </div>
  );
}

export function Stepper({ steps = [], current = 0, style }) {
  return (
    <div className="cl-stepper" style={style}>
      {steps.map((label, i) => {
        const done = i < current;
        const now = i === current;
        return (
          <React.Fragment key={label}>
            <div className={`cl-step ${done ? 'cl-step--done' : now ? 'cl-step--now' : ''}`}>
              <span className="cl-step-dot">{done ? <Check size={13} /> : i + 1}</span>
              <span className="cl-step-label">{label}</span>
            </div>
            {i < steps.length - 1 ? <div className="cl-step-line" /> : null}
          </React.Fragment>
        );
      })}
    </div>
  );
}

export function DataTable({ columns = [], rows = [] }) {
  return (
    <div className="cl-table-wrap">
      <table className="cl-table">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} style={c.align ? { textAlign: c.align } : undefined}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, idx) => (
            <tr key={idx}>
              {columns.map((c) => (
                <td key={c.key} className={c.mono ? 'mono' : ''} style={c.align ? { textAlign: c.align } : undefined}>
                  {r[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Modal({ open, title, width = 460, onClose, footer, children }) {
  React.useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="cl-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="cl-modal" role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : 'Dialog'} style={{ width }}>
        <div className="cl-modal-head">
          <h2 className="cl-modal-title">{title}</h2>
          <Button size="sm" variant="ghost" aria-label="Close" icon={<X size={15} />} onClick={onClose} />
        </div>
        <div className="cl-modal-body">{children}</div>
        {footer ? <div className="cl-modal-foot">{footer}</div> : null}
      </div>
    </div>
  );
}

export function Drawer({ open, overlay = false, width = 360, title, onClose, children }) {
  const closeRef = React.useRef(null);
  const prevFocus = React.useRef(null);

  React.useEffect(() => {
    if (!open) return undefined;
    prevFocus.current = document.activeElement;
    requestAnimationFrame(() => closeRef.current?.focus());
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (prevFocus.current && typeof prevFocus.current.focus === 'function') {
        prevFocus.current.focus();
      }
    };
  }, [open]);

  if (!open) return null;
  return (
    <aside
      role="dialog"
      aria-label={typeof title === 'string' ? title : 'Panel'}
      className={`cl-drawer ${overlay ? 'cl-drawer--overlay' : ''}`}
      style={{ width }}
    >
      <header className="cl-drawer-head">
        <h2 className="cl-drawer-title">{title}</h2>
        <Button ref={closeRef} size="sm" variant="ghost" aria-label="Close panel" icon={<X size={15} />} onClick={onClose} />
      </header>
      <div className="cl-drawer-body">{children}</div>
    </aside>
  );
}

export function ToastStack({ toasts = [], onClose }) {
  if (!toasts.length) return null;
  return (
    <div className="cl-toast-stack" role="region" aria-label="Notifications">
      {toasts.map((t) => {
        const icon =
          t.status === 'done' || t.status === 'ok' ? (
            <CheckCircle2 size={16} color="var(--green-600)" />
          ) : t.status === 'failed' || t.status === 'bad' ? (
            <AlertCircle size={16} color="var(--red-500)" />
          ) : t.status === 'attention' || t.status === 'warn' ? (
            <AlertTriangle size={16} color="var(--amber-500)" />
          ) : (
            <Spinner size={16} />
          );
        return (
          <div key={t.id} className="cl-toast">
            <span style={{ flex: 'none', marginTop: 2 }}>{icon}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="cl-toast-title">{t.title}</div>
              {t.detail ? <div className="cl-toast-detail">{t.detail}</div> : null}
              {t.action && t.onAction ? (
                <button
                  type="button"
                  onClick={t.onAction}
                  style={{
                    marginTop: 4,
                    padding: 0,
                    border: 0,
                    background: 'none',
                    color: 'var(--link)',
                    fontSize: 'var(--text-caption)',
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  {t.action}
                </button>
              ) : null}
            </div>
            <Button size="sm" variant="ghost" aria-label="Dismiss" icon={<X size={13} />} onClick={() => onClose?.(t.id)} />
          </div>
        );
      })}
    </div>
  );
}

export function Dropdown({ label, items = [], align = 'left', caret = true, variant = 'secondary', size = 'sm', 'aria-label': ariaLabel }) {
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef(null);

  React.useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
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
    <div className="cl-dropdown" ref={rootRef}>
      <Button
        size={size}
        variant={variant}
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {label}
        {caret ? <ChevronDown size={13} /> : null}
      </Button>
      {open ? (
        <div className={`cl-menu-pop ${align === 'right' ? 'cl-menu-pop--right' : ''}`} role="menu">
          {items.map((item, idx) => (
            <button
              key={idx}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              className={`cl-menu-item ${item.active ? 'cl-menu-item--active' : ''}`}
              onClick={() => {
                setOpen(false);
                item.onClick?.();
              }}
            >
              {item.icon ? <span style={{ flex: 'none', display: 'grid' }}>{item.icon}</span> : null}
              <span>{item.label}</span>
              {item.active ? (
                <span className="cl-menu-tick" style={{ marginLeft: 'auto' }}>
                  <Check size={13} />
                </span>
              ) : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function Pagination({ page = 1, pageCount = 1, onChange }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      <button
        type="button"
        aria-label="Previous page"
        disabled={page <= 1}
        onClick={() => onChange?.(Math.max(1, page - 1))}
        style={{
          width: 20,
          height: 20,
          display: 'grid',
          placeItems: 'center',
          border: 0,
          borderRadius: 4,
          background: 'transparent',
          cursor: page <= 1 ? 'default' : 'pointer',
          opacity: page <= 1 ? 0.35 : 1,
        }}
      >
        <ChevronLeft size={13} />
      </button>
      <span style={{ fontVariantNumeric: 'tabular-nums' }}>
        {page} / {Math.max(1, pageCount)}
      </span>
      <button
        type="button"
        aria-label="Next page"
        disabled={page >= pageCount}
        onClick={() => onChange?.(Math.min(pageCount, page + 1))}
        style={{
          width: 20,
          height: 20,
          display: 'grid',
          placeItems: 'center',
          border: 0,
          borderRadius: 4,
          background: 'transparent',
          cursor: page >= pageCount ? 'default' : 'pointer',
          opacity: page >= pageCount ? 0.35 : 1,
        }}
      >
        <ChevronRight size={13} />
      </button>
    </span>
  );
}
