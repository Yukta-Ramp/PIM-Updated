// Clane PIM prototype: UnoPim as the engine, Clane DS as the face. Throwaway — judge the look.
import React from 'react';
import { AlertTriangle, Bold, CircleSlash, Database, FilePen, FolderTree, Globe, Italic, Layers, Link2, List, ListOrdered, Package, Pencil, Moon, Save, Send, Sparkles, Sun, TriangleAlert, Unlink, Upload } from 'lucide-react';
import DOMPurify from 'dompurify';
import {
  ApprovalCard,
  Avatar,
  Banner,
  Button,
  Card,
  Chip,
  DataTable,
  Drawer,
  Dropdown,
  EmptyState,
  FieldRow,
  FilterSelect,
  Input,
  ListPanel,
  Logo,
  Lookup,
  Modal,
  PageHead,
  PageHeader,
  ProgressBar,
  ReadValue,
  RecordRow,
  SearchBar,
  SectionIndex,
  Select,
  Sheet,
  Sidebar,
  Spinner,
  StageBar,
  StatusChip,
  StatusLine,
  Stepper,
  Switch,
  Textarea,
  ToastStack,
} from '@ds';
import { getIn, issuesOf, pathOf, setIn } from './pim.js';
import { FAMILY as ZEUS, STAGES, hiddenFields } from './zeus.js';
import { CategoryTree, MasterList, MasterLists } from './master.jsx';
import { GRID_CSS, Products } from './grid/Products.jsx';
import { ROUTE_VIEWS, countOf as viewCount, routeOfView } from './grid/views.js';
import LAYOUT from './layout.json';

const UI_LOCALE = 'en_US';
const ICON = { size: 20, strokeWidth: 1.8 };

const api = async (path, init) => {
  const r = await fetch(`/api/${path}`, init);
  const j = await r.json();
  if (!r.ok) throw Object.assign(new Error(j.error || `Request failed (${r.status})`), { status: r.status, detail: j.detail });
  return j;
};

function useLoad(load, deps) {
  const [state, setState] = React.useState({ data: null, error: null });
  React.useEffect(() => {
    let live = true;
    load().then(
      (data) => live && setState({ data, error: null }),
      (error) => live && setState({ data: null, error }),
    );
    return () => {
      live = false;
    };
  }, deps);
  return [state, setState];
}

const label = (o, fallback) => o?.labels?.[UI_LOCALE] ?? Object.values(o?.labels ?? {})[0] ?? fallback;

const nameOf = (p, channel, locale) =>
  getIn(p.values, ['channel_locale_specific', channel, locale, 'name']) ??
  getIn(p.values, ['channel_locale_specific', 'default', locale, 'name']) ??
  p.sku;
const imageOf = (p) => p.values?.common?.image;
const scoreColor = (s) => (s >= 100 ? 'var(--green-600)' : s >= 70 ? 'var(--amber-500)' : 'var(--red-500)');

function Thumb({ path, size = 36 }) {
  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: 8,
        flexShrink: 0,
        overflow: 'hidden',
        background: 'var(--bg-page)',
        border: '1px solid var(--border-subtle)',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--text-tertiary)',
      }}
    >
      {path ? (
        <img src={`/storage/${path}`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      ) : (
        <Package size={size / 2.2} />
      )}
    </span>
  );
}

function ScopePicker({ meta, channel, locale, onChange }) {
  const ch = meta.channels.find((c) => c.code === channel);
  return (
    <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
      <Select
        size="sm"
        aria-label="Channel"
        style={{ minWidth: 150 }}
        value={channel}
        onChange={(e) => {
          const next = meta.channels.find((c) => c.code === e.target.value);
          onChange(next.code, next.locales.includes(locale) ? locale : next.locales[0]);
        }}
      >
        {meta.channels.map((c) => (
          <option key={c.code} value={c.code}>
            {label(c, c.code)}
          </option>
        ))}
      </Select>
      <Select size="sm" aria-label="Language" value={locale} onChange={(e) => onChange(channel, e.target.value)}>
        {ch.locales.map((l) => (
          <option key={l} value={l}>
            {l.replace('_', '-')}
          </option>
        ))}
      </Select>
    </div>
  );
}

const optionCache = new Map();
function useOptions(code, enabled) {
  const [opts, setOpts] = React.useState(() => optionCache.get(code) ?? null);
  React.useEffect(() => {
    if (!enabled || optionCache.has(code)) return;
    api(`options/${encodeURIComponent(code)}`).then((o) => {
      optionCache.set(code, o);
      setOpts(o);
    });
  }, [code, enabled]);
  return opts ?? optionCache.get(code) ?? [];
}

// shortcut: plain paragraphs only (<p>, <br>); richer HTML stays raw until a real rich-text editor lands.
const PLAIN_HTML = /^\s*(<p>(?:(?!<(?!br\s*\/?>|\/p>)).)*<\/p>\s*)+$/s;
const htmlToText = (h) =>
  h
    .replace(/<br\s*\/?>/g, '\n')
    .split(/<\/p>\s*/)
    .map((x) => x.replace(/<p>/, '').trim())
    .filter(Boolean)
    .join('\n\n');
const textToHtml = (t) =>
  t
    .split(/\n\s*\n/)
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => `<p>${x.replace(/\n/g, '<br>')}</p>`)
    .join('');

const RICH_TOOLS = [
  ['bold', Bold, 'Bold'],
  ['italic', Italic, 'Italic'],
  ['insertUnorderedList', List, 'Bullet list'],
  ['insertOrderedList', ListOrdered, 'Numbered list'],
  ['createLink', Link2, 'Link'],
  ['unlink', Unlink, 'Remove link'],
];
const clean = (html) => DOMPurify.sanitize(html, { ALLOWED_TAGS: ['p', 'br', 'b', 'strong', 'i', 'em', 'u', 'ul', 'ol', 'li', 'a', 'h2', 'h3', 'h4', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'span', 'div'], ALLOWED_ATTR: ['href', 'target', 'rel'] });

/** Rich-text field: edits the HTML as formatted text; pasted Word/web markup is cleaned to a safe tag list on every change. */
function RichText({ id, label: title, value, onChange }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (ref.current && document.activeElement !== ref.current && ref.current.innerHTML !== value) ref.current.innerHTML = clean(value);
  }, [value]);
  const emit = () => onChange(clean(ref.current.innerHTML));
  const run = (cmd) => {
    ref.current.focus();
    // execCommand is deprecated but still the only built-in way to format a contentEditable; fine for this prototype.
    document.execCommand(cmd, false, cmd === 'createLink' ? window.prompt('Link address') || undefined : undefined);
    emit();
  };
  return (
    <div style={{ border: '1px solid var(--border-mid)', borderRadius: 'var(--radius-input)', background: 'var(--surface-card)' }}>
      <div role="toolbar" aria-label={`${title} formatting`} style={{ display: 'flex', gap: 'var(--space-1)', padding: 'var(--space-1)', borderBottom: '1px solid var(--border-subtle)' }}>
        {RICH_TOOLS.map(([cmd, Icon, name]) => (
          <button key={cmd} type="button" title={name} aria-label={name} onMouseDown={(e) => e.preventDefault()} onClick={() => run(cmd)} style={{ border: 0, background: 'transparent', padding: 'var(--space-1)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', color: 'var(--text-secondary)', display: 'grid' }}>
            <Icon size={14} />
          </button>
        ))}
      </div>
      <div id={id} ref={ref} role="textbox" aria-multiline="true" aria-label={title} contentEditable suppressContentEditableWarning onInput={emit} onBlur={emit} className="pim-rich" style={{ minHeight: 90, maxHeight: 360, overflow: 'auto', padding: 'var(--space-2) var(--space-3)', fontSize: 'var(--text-table)', lineHeight: 'var(--leading-body)', color: 'var(--text-primary)', outline: 'none' }} />
    </div>
  );
}

const READ_ONLY = new Set(['image', 'gallery', 'file', 'measurement']);
const SPAN = new Set(['textarea', 'gallery', 'price', 'multiselect', 'checkbox']);
/** Lists longer than this become a Dynamics-style lookup instead of a dropdown. */
const LOOKUP_MIN = 12;
const isTrue = (v) => v === true || v === 'true' || v === '1' || v === 1;

/** One field's value: plain read-only text until the page is in edit mode, then the input for its type. */
function FieldValue({ attr, value, onChange, currencies, editing, invalid }) {
  const title = label(attr, attr.code);
  const id = `f-${attr.code}`;
  const choice = ['select', 'multiselect', 'checkbox'].includes(attr.type);
  const raw = useOptions(attr.code, choice);
  const options = React.useMemo(() => raw.map((o) => ({ code: o.code, label: label(o, o.code) })), [raw]);
  const optLabel = (c) => options.find((o) => o.code === c)?.label ?? c;
  const bad = invalid ? { borderColor: 'var(--red-500)' } : null;
  const read = !editing || attr.code === 'sku' || READ_ONLY.has(attr.type);
  const list = (v) => (Array.isArray(v) ? v : v ? String(v).split(',') : []);

  if (read)
    switch (attr.type) {
      case 'textarea':
        return value && /<[a-z][^>]*>/i.test(value) ? <ReadValue id={id} html={clean(value)} lines={8} /> : <ReadValue id={id} lines={4}>{value}</ReadValue>;
      case 'boolean':
        return <ReadValue id={id}>{value == null || value === '' ? null : isTrue(value) ? 'Yes' : 'No'}</ReadValue>;
      case 'select':
        return <ReadValue id={id} link={options.length > LOOKUP_MIN}>{value ? optLabel(value) : null}</ReadValue>;
      case 'multiselect':
      case 'checkbox':
        return <ReadValue id={id}>{list(value).map(optLabel).join(', ')}</ReadValue>;
      case 'price':
        return <ReadValue id={id}>{currencies.filter((c) => value?.[c]).map((c) => `${value[c]} ${c}`).join(' · ')}</ReadValue>;
      case 'date':
        return <ReadValue id={id}>{value ? new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : null}</ReadValue>;
      case 'measurement':
        return <ReadValue id={id}>{value ? `${Number(value.amount)} ${value.symbol ?? value.unit}` : null}</ReadValue>;
      case 'image':
      case 'gallery':
      case 'file': {
        const files = Array.isArray(value) ? value : value ? [value] : [];
        if (!files.length) return <ReadValue id={id} />;
        return attr.type === 'file' ? (
          files.map((f) => (
            <a key={f} href={`/storage/${f}`} target="_blank" rel="noreferrer" style={{ fontSize: 'var(--text-table)', lineHeight: 'var(--field-h)', color: 'var(--link)' }}>
              {f.split('/').pop()}
            </a>
          ))
        ) : (
          <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', padding: 'var(--space-1) 0' }}>
            {files.map((f) => (
              <Thumb key={f} path={f} size={72} />
            ))}
          </div>
        );
      }
      default:
        return <ReadValue id={id}>{value == null ? null : String(value)}</ReadValue>;
    }

  switch (attr.type) {
    case 'textarea': {
      if (attr.enable_wysiwyg) return <RichText id={id} label={title} value={value ?? ''} onChange={onChange} />;
      const html = typeof value === 'string' && PLAIN_HTML.test(value);
      return (
        <Textarea
          id={id}
          aria-label={title}
          rows={html || attr.code === 'description' ? 6 : 3}
          value={html ? htmlToText(value) : value ?? ''}
          onChange={(e) => onChange(html ? textToHtml(e.target.value) : e.target.value)}
          style={{ padding: 'var(--space-2) var(--space-3)', fontSize: 'var(--text-table)', ...bad }}
        />
      );
    }
    case 'boolean':
      return (
        <div style={{ minHeight: 28, display: 'flex', alignItems: 'center' }}>
          <Switch checked={isTrue(value)} onChange={(on) => onChange(String(on))} aria-label={title} />
        </div>
      );
    case 'select':
      return options.length > LOOKUP_MIN ? (
        <Lookup id={id} list={attr.code} value={value ?? null} options={options} onChange={onChange} invalid={invalid} />
      ) : (
        <Select id={id} size="sm" value={value ?? ''} onChange={(e) => onChange(e.target.value || null)} style={{ width: '100%', ...bad }}>
          <option value="">—</option>
          {options.map((o) => (
            <option key={o.code} value={o.code}>
              {o.label}
            </option>
          ))}
        </Select>
      );
    case 'multiselect':
    case 'checkbox': {
      const on = new Set(list(value));
      return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', padding: 'var(--space-1) 0' }}>
          {options.map((o) => (
            <Chip
              key={o.code}
              active={on.has(o.code)}
              onClick={() => {
                const next = new Set(on);
                next.has(o.code) ? next.delete(o.code) : next.add(o.code);
                onChange([...next]);
              }}
            >
              {o.label}
            </Chip>
          ))}
        </div>
      );
    }
    case 'price':
      return (
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${currencies.length}, minmax(0, 1fr))`, gap: 'var(--space-2)' }}>
          {currencies.map((c) => (
            <Input key={c} id={`${id}-${c}`} size="sm" placeholder={c} aria-label={`${title} (${c})`} inputMode="decimal" value={value?.[c] ?? ''} onChange={(e) => onChange({ ...(value ?? {}), [c]: e.target.value })} style={bad} />
          ))}
        </div>
      );
    case 'date':
      return <Input id={id} size="sm" type="date" value={value ?? ''} onChange={(e) => onChange(e.target.value)} style={bad} />;
    default:
      return <Input id={id} size="sm" value={value ?? ''} onChange={(e) => onChange(e.target.value)} style={bad} />;
  }
}

const shown = (v) => (Array.isArray(v) ? v.join(', ') : typeof v === 'string' ? v.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : v == null ? '' : JSON.stringify(v));
const clip = (s, n = 260) => (s.length > n ? `${s.slice(0, n)}…` : s || '—');

function Suggestions({ meta, state, onUse, onSkip, onUseAll, onClose }) {
  if (state.loading)
    return (
      <div className="pim-inline">
        <Spinner /> <span style={{ color: 'var(--text-secondary)' }}>Reading this product and writing suggestions…</span>
      </div>
    );
  if (state.error) return <Banner tone="danger" title="No suggestions" onClose={onClose} style={{ marginBottom: 'var(--space-5)' }}>{state.error}</Banner>;
  if (!state.list) return null;
  const open = state.list.filter((s) => !state.decided[s.key]);
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-4)', flexWrap: 'wrap' }}>
        <Sparkles size={18} color="var(--blue-500)" />
        <span style={{ fontWeight: 600, color: 'var(--ink)' }}>
          {state.list.length ? `${state.list.length} suggestions` : 'Nothing to suggest — the AI found no facts to add'}
        </span>
        <span style={{ fontSize: 'var(--text-small)', color: 'var(--text-tertiary)' }}>Built only from what this product already says. Nothing is saved until you press Save.</span>
        <span style={{ marginLeft: 'auto', display: 'flex', gap: 'var(--space-2)' }}>
          {open.length > 1 && (
            <Button size="sm" variant="secondary" onClick={onUseAll}>
              Use all {open.length}
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={onClose}>
            Close
          </Button>
        </span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 'var(--space-3)' }}>
        {state.list.map((s) => (
          <ApprovalCard
            key={s.key}
            title={label(meta.attrs.get(s.code), s.code)}
            description={s.why}
            rows={[
              { label: 'Now', value: clip(shown(s.current)) },
              { label: 'Suggested', value: clip(shown(s.value)) },
            ]}
            approveLabel="Use this"
            rejectLabel="Skip"
            resolved={state.decided[s.key]}
            onApprove={() => onUse(s)}
            onReject={() => onSkip(s)}
          />
        ))}
      </div>
    </div>
  );
}

const CATEGORY_KEY = 'categories';
const fieldError = (e, attrs) => e.text.replace(/^\w+(?= is required)/, (c) => label(attrs.get(c), c));

function ProductPage({ meta, sku, scope, setScope, onSaved, toast, aiLog, onAiLogged, guard, back }) {
  const [{ data: product, error }, setProduct] = useLoad(() => api(`products/${encodeURIComponent(sku)}`), [sku]);
  const [edits, setEdits] = React.useState({});
  const [aiKeys, setAiKeys] = React.useState(() => new Set());
  const [ai, setAi] = React.useState({ list: null, decided: {} });
  const [status, setStatus] = React.useState(null);
  const [saving, setSaving] = React.useState(false);
  const [editing, setEditing] = React.useState(false);
  const [errors, setErrors] = React.useState({});
  const [panel, setPanel] = React.useState(null);
  const [confirm, setConfirm] = React.useState(null);
  const reset = () => {
    setEdits({});
    setAiKeys(new Set());
    setStatus(null);
    setErrors({});
    setEditing(false);
  };
  React.useEffect(() => {
    reset();
    setAi({ list: null, decided: {} });
    setPanel(null);
  }, [sku]);

  const dirty = Object.keys(edits).length > 0 || status !== null;
  // Leaving with unsaved changes asks first: route changes go through App's guard, closing the tab through beforeunload.
  React.useEffect(() => {
    guard.current = dirty ? (proceed) => setConfirm({ proceed }) : null;
    if (!dirty) return undefined;
    const stop = (e) => e.preventDefault();
    window.addEventListener('beforeunload', stop);
    return () => window.removeEventListener('beforeunload', stop);
  }, [dirty]);
  React.useEffect(() => () => (guard.current = null), []);
  React.useEffect(() => {
    if (!product || editing || dirty) return undefined;
    const onKey = (e) => {
      if (e.key !== 'e' || e.ctrlKey || e.metaKey || e.altKey || /input|textarea|select/i.test(e.target.tagName) || e.target.isContentEditable) return;
      if (document.querySelector('[role="dialog"]')) return;
      setEditing(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, editing, dirty]);

  if (error) return <Banner tone="danger" title="Couldn't open this product">{error.message}</Banner>;
  if (!product) return <Spinner />;

  const { channel, locale } = scope;
  const attrs = meta.attrs;
  const family = meta.families.find((f) => f.code === product.family);
  // web/layout.json (made by layout.mjs) regroups a family's fields; fields added in UnoPim since then land in "Other".
  const layout = LAYOUT[product.family];
  const placed = new Set(layout?.flatMap((g) => g.fields));
  const unplaced = (family?.attribute_groups ?? []).flatMap((g) => g.custom_attributes).filter((a) => !placed.has(a.code) && a.code !== 'zeus_status');
  const groups = layout
    ? [...layout, ...(unplaced.length ? [{ code: 'other', title: 'Other', columns: 2, fields: [] }] : [])].map((g) => ({
        ...g,
        custom_attributes: g.code === 'other' ? unplaced : g.fields.map((code, position) => ({ code, position })),
      }))
    : (family?.attribute_groups ?? []).slice().sort((a, b) => a.position - b.position);
  const hasCategory = (g) => (layout ? g.fields?.includes('categories') : g.code === 'zeus_classification');
  const currencies = meta.channels.find((c) => c.code === channel)?.currencies ?? [];
  const keyOf = (attr) => pathOf(attr, channel, locale).join('/');
  const valueOf = (attr) => {
    const key = keyOf(attr);
    return key in edits ? edits[key] : getIn(product.values, pathOf(attr, channel, locale));
  };
  const enabled = status ?? product.status;
  const zeus = product.family === ZEUS;
  const hidden = zeus ? hiddenFields((code) => attrs.has(code) && valueOf(attrs.get(code))) : new Set();
  const groupLabel = (g) => g.title ?? label(meta.groups.find((x) => x.code === g.code), g.code);
  const applyEdits = (base) => Object.entries(edits).reduce((v, [key, value]) => setIn(v, key.split('/'), value), base);
  const issues = issuesOf({ ...product, values: applyEdits(product.values ?? {}) }, meta, channel, locale);
  const blocks = issues.filter((i) => i.level === 'block');
  const savedAi = aiLog[sku] ?? {};
  const stageAttr = zeus && attrs.get('zeus_status');
  const stage = stageAttr ? valueOf(stageAttr) : null;
  const stageAt = STAGES.findIndex((s) => s.code === stage);
  const locked = stage === 'erp_upload';
  const category = (edits[CATEGORY_KEY] ?? product.values?.categories ?? [])[0] ?? null;

  const edit = (key, value, fromAi = false) => {
    setEdits((e) => ({ ...e, [key]: value }));
    setErrors((x) => (key in x ? Object.fromEntries(Object.entries(x).filter(([k]) => k !== key)) : x));
    setAiKeys((s) => {
      const next = new Set(s);
      fromAi ? next.add(key) : next.delete(key);
      return next;
    });
  };
  const goTo = (code) => {
    setPanel(null);
    requestAnimationFrame(() => {
      const el = document.querySelector(`[id^="f-${code}"]`);
      el?.scrollIntoView({ block: 'center' });
      el?.focus({ preventScroll: true });
    });
  };
  const setLive = (on) => {
    if (on && blocks.length) {
      toast({ status: 'failed', title: "Can't publish yet", detail: `Fix ${blocks.length} ${blocks.length === 1 ? 'issue' : 'issues'} for ${label(meta.channels.find((c) => c.code === channel), channel)} first.` });
      return;
    }
    setStatus(on);
  };
  const askAi = async () => {
    setPanel('suggestions');
    setAi({ loading: true, decided: {} });
    try {
      setAi({ list: await api(`ai/suggest/${encodeURIComponent(sku)}`, { method: 'POST', body: JSON.stringify({ channel, locale }) }), decided: {} });
    } catch (e) {
      setAi({ error: e.message, decided: {} });
    }
  };
  const decide = (s, how) => {
    if (how === 'approved') {
      edit(s.key, s.value, true);
      setEditing(true);
    }
    setAi((a) => ({ ...a, decided: { ...a.decided, [s.key]: how } }));
  };
  const cancel = () => (dirty ? setConfirm({ proceed: reset }) : reset());

  const save = async () => {
    setSaving(true);
    const values = applyEdits({});
    try {
      const body = {
        ...(Object.keys(values).length ? { values, ai: [...aiKeys] } : {}),
        ...(status !== null ? { status } : {}),
      };
      const fresh = await api(`products/${encodeURIComponent(sku)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      setProduct({ data: fresh, error: null });
      onAiLogged(sku, Object.keys(edits), [...aiKeys]);
      reset();
      onSaved(fresh);
      toast({ status: 'done', title: 'Saved', detail: `${nameOf(fresh, channel, locale)} is up to date in the PIM.` });
    } catch (e) {
      const list = e.status === 422 ? e.detail?.errors ?? [] : [];
      if (!list.length) {
        toast({ status: 'failed', title: "Couldn't save", detail: e.message });
        return;
      }
      const byKey = {};
      const loose = [];
      for (const x of list) {
        const a = x.code && attrs.get(x.code);
        if (a) byKey[keyOf(a)] = fieldError(x, attrs);
        else loose.push(fieldError(x, attrs));
      }
      setErrors({ ...byKey, ...(loose.length ? { _: loose.join(' · ') } : {}) });
      const first = list.find((x) => x.code && attrs.has(x.code));
      if (first) goTo(first.code);
    } finally {
      setSaving(false);
    }
  };

  const groupErrors = (g) => g.custom_attributes.filter((a) => attrs.has(a.code) && errors[keyOf(attrs.get(a.code))]).length;
  const fieldsOf = (g) =>
    g.custom_attributes
      .slice()
      .sort((a, b) => a.position - b.position)
      .map(({ code }) => attrs.get(code))
      .filter((a) => a && !hidden.has(a.code) && a.code !== 'zeus_status');
  const categoryOptions = meta.categoryOptions;
  const name = nameOf(product, channel, locale);
  const variantNote = product.type === 'configurable' ? ` · ${product.variants?.length} variants` : '';
  const changed = Object.keys(edits).length + (status !== null ? 1 : 0);
  const moveTo = (code) => {
    edit(keyOf(stageAttr), code);
    setEditing(true);
  };
  const row = (attr, stack) => {
    const key = keyOf(attr);
    const note = aiKeys.has(key)
      ? 'AI suggestion — check it, then save'
      : savedAi[key] && !(key in edits)
        ? `Written by AI, approved ${new Date(savedAi[key].at).toLocaleDateString()}`
        : editing && (attr.value_per_channel || attr.value_per_locale)
          ? `Per ${[attr.value_per_channel && 'channel', attr.value_per_locale && 'language'].filter(Boolean).join(' and ')}`
          : null;
    return (
      <FieldRow key={attr.code} label={label(attr, attr.code)} htmlFor={`f-${attr.code}`} required={attr.is_required} dirty={key in edits} error={errors[key]} hint={note} span={stack || SPAN.has(attr.type)}>
        <FieldValue attr={attr} value={valueOf(attr)} currencies={currencies} editing={editing} invalid={!!errors[key]} onChange={(v) => edit(key, v)} />
      </FieldRow>
    );
  };

  return (
    <div className="pim-record">
      <PageHeader back={back} title={name} sub={`${product.sku} · ${label(family, product.family)}${variantNote}`}>
        {editing ? (
          <Switch checked={enabled} onChange={setLive} label={enabled ? 'Enabled' : 'Disabled'} />
        ) : (
          <StatusChip plain status={enabled ? 'done' : 'off'}>{enabled ? 'Enabled' : 'Disabled'}</StatusChip>
        )}
        <Button size="sm" variant="ghost" onClick={() => setPanel((p) => (p === 'checks' ? null : 'checks'))}>
          {blocks.length ? <StatusChip plain status="failed">{blocks.length} to fix</StatusChip> : issues.length ? <StatusChip plain status="attention">{issues.length} tips</StatusChip> : <StatusChip plain status="done">Ready</StatusChip>}
        </Button>
        <Button size="sm" variant="ghost" icon={<Sparkles size={14} />} disabled={ai.loading} onClick={askAi}>
          Suggest with AI
        </Button>
        {editing ? (
          <>
            {dirty && <span className="pim-mono">Unsaved · {changed} {changed === 1 ? 'field' : 'fields'}</span>}
            <Button size="sm" variant="secondary" onClick={cancel}>
              Cancel
            </Button>
            <Button size="sm" icon={<Save size={14} />} disabled={!dirty || saving} onClick={save}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
          </>
        ) : (
          <Button size="sm" icon={<Pencil size={14} />} disabled={locked} title={locked ? 'Locked at ERP Upload' : 'Edit (E)'} onClick={() => setEditing(true)}>
            Edit
          </Button>
        )}
      </PageHeader>

      {stageAttr && (
        <StageBar
          steps={STAGES.map((s) => s.label)}
          current={stageAt}
          right={
            <>
              <span className="pim-mono">rev {valueOf(attrs.get('infosheetrevno')) || 0}</span>
              {stageAt > 0 && !locked && (
                <Button size="sm" variant="ghost" onClick={() => moveTo(STAGES[stageAt - 1].code)}>
                  Back a stage
                </Button>
              )}
              {STAGES[stageAt + 1] && (
                <Button size="sm" variant="secondary" onClick={() => moveTo(STAGES[stageAt + 1].code)}>
                  {stageAt < 0 ? 'Start registration' : `Move to ${STAGES[stageAt + 1].label}`}
                </Button>
              )}
            </>
          }
        />
      )}

      {errors._ && (
        <Banner tone="danger" title="Not saved">
          {errors._}
        </Banner>
      )}

      <div className="pim-record-body">
        <ListPanel>
          <Sheet index={<SectionIndex label="Sections" width={204} items={groups.map((g) => ({ id: `g-${g.code}`, label: groupLabel(g), count: groupErrors(g) || undefined }))} />}>
            {groups.map((g) => (
              <Sheet.Group key={g.code} id={`g-${g.code}`} title={groupLabel(g)}>
                {zeus && hasCategory(g) && (
                  <FieldRow label="Category" htmlFor="f-categories" dirty={CATEGORY_KEY in edits} span={g.columns === 1}>
                    {editing ? (
                      <Lookup id="f-categories" list="categories" value={category} options={categoryOptions} onChange={(c) => edit(CATEGORY_KEY, c ? [c] : [])} />
                    ) : (
                      <ReadValue id="f-categories" link>
                        {category ? meta.categoryPath(category) : null}
                      </ReadValue>
                    )}
                  </FieldRow>
                )}
                {fieldsOf(g).map((a) => row(a, g.columns === 1))}
              </Sheet.Group>
            ))}
          </Sheet>
        </ListPanel>

        {/* Fixed box: the overlay drawer fills it, so it spans the screen and scrolls on its own, not with the form. */}
        <div className="pim-side">
        <Drawer open={!!panel} overlay width={560} title={panel === 'suggestions' ? 'Suggestions' : 'Checks'} onClose={() => setPanel(null)}>
          {panel === 'suggestions' ? (
            <Suggestions
              meta={meta}
              state={ai}
              onUse={(s) => decide(s, 'approved')}
              onSkip={(s) => decide(s, 'rejected')}
              onUseAll={() => ai.list.filter((s) => !ai.decided[s.key]).forEach((s) => decide(s, 'approved'))}
              onClose={() => (setAi({ list: null, decided: {} }), setPanel(null))}
            />
          ) : (
            <ChecksPanel meta={meta} product={product} issues={issues} channel={channel} locale={locale} goTo={goTo} />
          )}
        </Drawer>
        </div>
      </div>

      <Modal
        open={!!confirm}
        title="Discard changes?"
        width={400}
        onClose={() => setConfirm(null)}
        footer={
          <>
            <Button size="sm" variant="secondary" onClick={() => setConfirm(null)}>
              Keep editing
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                const { proceed } = confirm;
                setConfirm(null);
                guard.current = null;
                reset();
                proceed();
              }}
            >
              Discard
            </Button>
          </>
        }
      >
        Your unsaved changes to this product will be lost.
      </Modal>
    </div>
  );
}

function ChecksPanel({ meta, product, issues, channel, locale, goTo }) {
  const heading = { fontWeight: 600, fontSize: 'var(--text-small)', color: 'var(--ink)', margin: 'var(--space-4) 0 var(--space-2)' };
  return (
    <div style={{ fontSize: 'var(--text-small)' }}>
      <div style={{ color: 'var(--text-tertiary)' }}>
        For {label(meta.channels.find((c) => c.code === channel), channel)} in {locale.replace('_', '-')}
      </div>
      {issues.length === 0 && <div style={{ color: 'var(--text-secondary)', marginTop: 'var(--space-2)' }}>Everything checks out.</div>}
      {issues.map((i, n) => (
        <button
          key={n}
          type="button"
          onClick={() => i.code && goTo(i.code)}
          style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'flex-start', width: '100%', textAlign: 'left', padding: 'var(--space-2) 0', background: 'none', border: 'none', borderTop: n ? '1px solid var(--border-subtle)' : 'none', cursor: i.code ? 'pointer' : 'default', font: 'inherit', fontSize: 'var(--text-small)', color: 'var(--text-secondary)' }}
        >
          {i.level === 'block' ? <CircleSlash size={14} color="var(--red-500)" style={{ flexShrink: 0, marginTop: 'var(--space-1)' }} /> : <AlertTriangle size={14} color="var(--orange-500)" style={{ flexShrink: 0, marginTop: 'var(--space-1)' }} />}
          {i.text}
        </button>
      ))}
      <div style={heading}>Complete per channel</div>
      {meta.channels.map((c) => {
        const rows = (product.completeness ?? []).filter((x) => x.channel === c.code);
        return (
          <div key={c.code} style={{ marginBottom: 'var(--space-3)' }}>
            <div style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-1)' }}>{label(c, c.code)}</div>
            {rows.length === 0 ? (
              <div style={{ color: 'var(--text-tertiary)' }}>Not in this channel</div>
            ) : (
              rows.map((r) => (
                <div key={r.locale} style={{ display: 'grid', gridTemplateColumns: '48px 1fr', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-1)' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-meta)', color: 'var(--text-tertiary)' }}>{r.locale.replace('_', '-')}</span>
                  <ProgressBar value={r.score} color={scoreColor(r.score)} formatValue={(v) => `${v}%`} />
                </div>
              ))
            )}
          </div>
        );
      })}
      {product.type === 'configurable' && (
        <>
          <div style={heading}>Variants</div>
          <DataTable
            columns={[
              { key: 'sku', label: 'SKU', mono: true },
              { key: 'by', label: 'Option' },
            ]}
            rows={(product.variants ?? []).map((v) => ({ sku: v.sku, by: Object.values(v.attributes).join(', ') }))}
          />
        </>
      )}
      <div style={heading}>Category</div>
      <div style={{ color: 'var(--text-secondary)' }}>{(product.values?.categories ?? []).map(meta.categoryPath).join(', ') || 'None'}</div>
      <div style={{ color: 'var(--text-tertiary)', lineHeight: 1.7, marginTop: 'var(--space-4)' }}>
        Created {new Date(product.created_at).toLocaleString()}
        <br />
        Updated {new Date(product.updated_at).toLocaleString()}
      </div>
    </div>
  );
}

function Families({ meta, products }) {
  const count = products.reduce((m, p) => m.set(p.family, (m.get(p.family) ?? 0) + 1), new Map());
  return (
    <>
      <PageHead title="Families" sub="Each family decides which details a product of that kind has." />
      <ListPanel>
        {meta.families.map((f) => (
          <RecordRow
            key={f.code}
            depth={0}
            tile={label(f, f.code).slice(0, 2).toUpperCase()}
            title={label(f, f.code)}
            sub={`${f.code} · ${f.attribute_groups.length} groups · ${f.attribute_groups.reduce((n, g) => n + g.custom_attributes.length, 0)} details`}
            meta={<span className="pim-mono">{(count.get(f.code) ?? 0).toLocaleString()} products</span>}
          />
        ))}
      </ListPanel>
    </>
  );
}

function Channels({ meta }) {
  return (
    <>
      <PageHead title="Channels" sub="Where product data is published, each with its own languages and currencies." />
      <ListPanel>
        {meta.channels.map((c) => (
          <RecordRow
            key={c.code}
            depth={0}
            tile={<Globe size={14} />}
            title={label(c, c.code)}
            sub={`${c.code} · ${c.locales.map((l) => l.replace('_', '-')).join(', ')}`}
            meta={<span className="pim-mono">{c.currencies.join(' · ')}</span>}
          />
        ))}
      </ListPanel>
    </>
  );
}

const SAMPLE_SHEET = `Item No.;Article description;Long text;Colour;Brand;RRP;EAN code;Assembly needed
LMP-4410;Arc floor lamp, brushed brass;Tall arc floor lamp with a marble base and a linen shade. Foot switch with dimmer.;Gold;;249,00;4006381333931;yes
LMP-4411;Arc floor lamp, matt black;Tall arc floor lamp with a marble base and a linen shade. Foot switch with dimmer.;Black;;249,00;4006381333932;yes
CHR-2208;Oak dining chair;Solid oak frame, woven paper-cord seat. Sold singly.;Natural;;189,00;;no
`;

function Import({ meta, scope, onImported, open }) {
  const [step, setStep] = React.useState(0);
  const [csv, setCsv] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState(null);
  const [plan, setPlan] = React.useState(null);
  const [results, setResults] = React.useState(null);
  const picker = React.useRef(null);
  const fields = [...meta.attrs.values()].filter((a) => !['image', 'gallery', 'file'].includes(a.type)).sort((a, b) => label(a, a.code).localeCompare(label(b, b.code)));
  const run = async (fn) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const map = () =>
    run(async () => {
      setPlan(await api('ai/map', { method: 'POST', body: JSON.stringify({ csv }) }));
      setStep(1);
    });
  const create = () =>
    run(async () => {
      setResults(await api('import', { method: 'POST', body: JSON.stringify({ ...plan, ...scope }) }));
      setStep(2);
      onImported();
    });
  const mapped = plan ? Object.values(plan.columns).filter(Boolean) : [];

  return (
    <>
      <PageHead title="Import from a supplier" sub="Drop in a supplier's spreadsheet as it is. Clane AI works out which column is which; you check it before anything is created." />
      <Stepper steps={['Supplier sheet', 'Check the mapping', 'Created']} current={step} style={{ margin: 'var(--space-5) 0' }} />
      {error && (
        <Banner tone="danger" title="That didn't work" onClose={() => setError(null)} style={{ marginBottom: 'var(--space-4)' }}>
          {error}
        </Banner>
      )}

      {step === 0 && (
        <Card>
          <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', marginBottom: 'var(--space-4)' }}>
            <input ref={picker} type="file" accept=".csv,text/csv,.txt" hidden onChange={(e) => e.target.files?.[0]?.text().then(setCsv)} />
            <Button variant="secondary" icon={<Upload size={15} />} onClick={() => picker.current.click()}>
              Choose a CSV file
            </Button>
            <Button variant="ghost" onClick={() => setCsv(SAMPLE_SHEET)}>
              Use a sample supplier sheet
            </Button>
          </div>
          <Textarea id="sheet" label="Or paste the sheet here" rows={10} value={csv} onChange={(e) => setCsv(e.target.value)} style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-small)' }} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 'var(--space-4)' }}>
            <Button icon={<Sparkles size={15} />} disabled={!csv.trim() || busy} onClick={map}>
              {busy ? 'Reading the sheet…' : 'Map it with AI'}
            </Button>
          </div>
        </Card>
      )}

      {step === 1 && plan && (
        <Card>
          {plan.notes && (
            <Banner tone="info" title="Clane AI says" style={{ marginBottom: 'var(--space-4)' }}>
              {plan.notes}
            </Banner>
          )}
          <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'flex-end', flexWrap: 'wrap', marginBottom: 'var(--space-4)' }}>
            <div>
              <label htmlFor="family" style={{ display: 'block', fontSize: 'var(--text-small)', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 'var(--space-2)' }}>
                Product family
              </label>
              <Select id="family" value={plan.family} onChange={(e) => setPlan({ ...plan, family: e.target.value })} style={{ minWidth: 220 }}>
                {meta.families.map((f) => (
                  <option key={f.code} value={f.code}>
                    {label(f, f.code)}
                  </option>
                ))}
              </Select>
            </div>
            <span style={{ fontSize: 'var(--text-small)', color: 'var(--text-tertiary)', paddingBottom: 'var(--space-2)' }}>
              {plan.rows.length} rows · {mapped.length} of {plan.headers.length} columns used · goes into {label(meta.channels.find((c) => c.code === scope.channel), scope.channel)}, {scope.locale.replace('_', '-')}
            </span>
          </div>
          <DataTable
            columns={[
              { key: 'column', label: 'Supplier column' },
              { key: 'example', label: 'Example' },
              { key: 'into', label: 'Goes into' },
            ]}
            rows={plan.headers.map((h, i) => ({
              column: <span style={{ fontWeight: 500, color: 'var(--ink)' }}>{h}</span>,
              example: <span style={{ color: 'var(--text-secondary)' }}>{clip(plan.rows.find((r) => r[i]?.trim())?.[i] ?? '', 70)}</span>,
              into: (
                <Select
                  size="sm"
                  aria-label={`Field for ${h}`}
                  value={plan.columns[h] ?? ''}
                  onChange={(e) => setPlan({ ...plan, columns: { ...plan.columns, [h]: e.target.value || null } })}
                  style={{ minWidth: 200 }}
                >
                  <option value="">— Leave out —</option>
                  {fields.map((a) => (
                    <option key={a.code} value={a.code} disabled={a.code !== plan.columns[h] && mapped.includes(a.code)}>
                      {label(a, a.code)}
                    </option>
                  ))}
                </Select>
              ),
            }))}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-3)', marginTop: 'var(--space-4)', flexWrap: 'wrap' }}>
            <Button variant="secondary" onClick={() => setStep(0)}>
              Back
            </Button>
            <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
              <span style={{ fontSize: 'var(--text-small)', color: 'var(--text-tertiary)' }}>New products start disabled until they pass their checks.</span>
              <Button disabled={busy || !mapped.includes('sku')} onClick={create}>
                {busy ? 'Creating…' : mapped.includes('sku') ? `Create ${plan.rows.length} products` : 'Pick the SKU column first'}
              </Button>
            </span>
          </div>
        </Card>
      )}

      {step === 2 && results && (
        <Card>
          <div style={{ fontWeight: 600, color: 'var(--ink)', marginBottom: 'var(--space-3)' }}>
            {results.filter((r) => r.ok).length} created · {results.filter((r) => !r.ok).length} not created
          </div>
          <DataTable
            columns={[
              { key: 'sku', label: 'SKU', mono: true },
              { key: 'result', label: 'Result' },
              { key: 'note', label: 'Note' },
            ]}
            rows={results.map((r) => ({
              sku: r.ok ? (
                <a href={`#/product/${encodeURIComponent(r.sku)}`} style={{ color: 'var(--blue-500)' }}>
                  {r.sku}
                </a>
              ) : (
                r.sku ?? '—'
              ),
              result: <StatusChip status={r.ok ? 'done' : 'failed'}>{r.ok ? 'Created' : 'Not created'}</StatusChip>,
              note: r.ok ? (r.skipped?.length ? `Left out (value not recognised): ${r.skipped.join(', ')}` : '') : r.error,
            }))}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)', marginTop: 'var(--space-4)' }}>
            <Button
              variant="secondary"
              onClick={() => {
                setCsv('');
                setPlan(null);
                setResults(null);
                setStep(0);
              }}
            >
              Import another sheet
            </Button>
            <Button onClick={() => open('products')}>See products</Button>
          </div>
        </Card>
      )}
    </>
  );
}

const categoryHelpers = (categories) => {
  const byCode = new Map(categories.map((c) => [c.code, c]));
  const nameOf = (c) => label({ labels: Object.fromEntries(Object.entries(c.additional_data?.locale_specific ?? {}).map(([l, v]) => [l, v.name])) }, c.code);
  const chain = (code) => {
    const out = [];
    for (let c = byCode.get(code); c && c.parent && c.code !== 'zeus'; c = byCode.get(c.parent)) out.unshift(nameOf(c));
    return out;
  };
  const categoryPath = (code) => (byCode.has(code) ? chain(code).join(' › ') : code);
  const categoryOptions = categories
    .filter((c) => /^z[0-3]_/.test(c.code))
    .map((c) => ({ code: c.code, label: nameOf(c), secondary: chain(c.code).slice(0, -1).join(' › ') || 'Division' }))
    .sort((a, b) => a.label.localeCompare(b.label));
  return { categoryPath, categoryOptions };
};

const readRoute = () => {
  const [, screen = 'products', id] = window.location.hash.split('/');
  return { screen, id: id && decodeURIComponent(id) };
};

export function App() {
  const [route, setRoute] = React.useState(readRoute);
  const [collapsed, setCollapsed] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [dark, setDark] = React.useState(() => {
    try {
      return localStorage.getItem('pim.mode') === 'dark';
    } catch {
      return false;
    }
  });
  React.useEffect(() => {
    // The DS dark block and the sidebar scope both read html[data-mode].
    document.documentElement.setAttribute('data-mode', dark ? 'dark' : 'light');
    try {
      localStorage.setItem('pim.mode', dark ? 'dark' : 'light');
    } catch {
      /* storage off: the mode just isn't remembered */
    }
  }, [dark]);
  const guard = React.useRef(null);
  const lastList = React.useRef('#/products');
  const here = React.useRef(window.location.hash);
  const [scope, setScope] = React.useState({ channel: 'ecommerce', locale: 'en_US' });
  const [toasts, setToasts] = React.useState([]);
  const [reloads, setReloads] = React.useState(0);
  const [{ data, error }, setData] = useLoad(
    () =>
      Promise.all([api('meta'), api(`products?channel=${scope.channel}&locale=${scope.locale}`), api('ai-log')]).then(([meta, products, aiLog]) => ({
        meta: {
          ...meta,
          attrs: new Map(meta.attributes.map((a) => [a.code, a])),
          labelOf: (a) => label(a, a.code),
          ...categoryHelpers(meta.categories),
          categoryNames: new Map(meta.categories.map((c) => [c.code, { labels: Object.fromEntries(Object.entries(c.additional_data?.locale_specific ?? {}).map(([l, v]) => [l, v.name])) }])),
        },
        products,
        aiLog,
      })),
    [reloads, scope.channel, scope.locale],
  );
  const patch = (fn) => setData(({ data: d }) => ({ data: fn(d), error: null }));
  const logAi = (sku, saved, aiKeys) =>
    patch((d) => {
      const entry = { ...(d.aiLog[sku] ?? {}) };
      const at = new Date().toISOString();
      for (const k of saved) delete entry[k];
      for (const k of aiKeys) entry[k] = { at };
      return { ...d, aiLog: { ...d.aiLog, [sku]: entry } };
    });
  React.useEffect(() => {
    const on = () => {
      const next = window.location.hash;
      if (guard.current) {
        // Unsaved changes: put the old address back and let the page ask before going.
        history.replaceState(null, '', here.current);
        guard.current(() => (window.location.hash = next));
        return;
      }
      here.current = next;
      setRoute(readRoute());
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  React.useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setCollapsed((c) => !c);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const go = (screen, id) => {
    window.location.hash = id ? `#/${screen}/${encodeURIComponent(id)}` : `#/${screen}`;
  };
  // A toast with an `id` replaces the one showing under it (job progress); `ms: 0` keeps it until replaced.
  const toast = (t) => {
    const id = t.id ?? Date.now();
    setToasts((ts) => [...ts.filter((x) => x.id !== id), { ...t, id }]);
    if (t.ms !== 0) setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id || x.ms === 0)), t.ms ?? 4000);
  };
  const isView = route.screen in ROUTE_VIEWS;
  const screen = route.screen === 'product' ? 'products' : route.screen;
  // Master data changed: drop the cached pick lists and reload, so lookups and the list show the new names.
  const masterChanged = (code) => {
    if (code) optionCache.delete(code);
    else optionCache.clear();
    setReloads((n) => n + 1);
  };
  const products = data?.products ?? [];
  const countOf = (view) => (data ? viewCount(products, ROUTE_VIEWS[view]).toLocaleString() : undefined);
  if (isView) lastList.current = window.location.hash || '#/products';
  const listRoute = isView ? (route.screen === 'products' ? route.id ?? null : ROUTE_VIEWS[route.screen]) : null;
  const item = (id, text, icon, meta) => ({ id, label: text, icon, active: screen === id || (id === 'master' && route.screen === 'master'), meta, onClick: () => go(id) });
  const open = (sku) => go('product', sku);

  return (
    <div className="cl-ds cl-ds--compact pim-app">
      <style>{PIM_CSS + GRID_CSS}</style>
      <Sidebar
        aria-label="PIM"
        tone="dark"
        brand={{ mark: <Logo size={24} />, label: <span className="pim-wordmark">CLANE <span>PIM</span></span>, href: '#/products', onClick: () => go('products') }}
        primary={{ label: 'New product', onClick: () => go('import') }}
        sections={[
          {
            label: 'Catalogue',
            items: [
              item('products', 'Products', <Package {...ICON} />, countOf('products')),
              item('drafts', 'Drafts', <FilePen {...ICON} />, countOf('drafts')),
              item('submitted', 'Submitted', <Send {...ICON} />, countOf('submitted')),
              item('attention', 'Needs attention', <TriangleAlert {...ICON} />, countOf('attention')),
              item('import', 'Import', <Upload {...ICON} />),
            ],
          },
          {
            label: 'Master data',
            items: [
              item('master', 'Lists', <Database {...ICON} />),
              item('categories', 'Category tree', <FolderTree {...ICON} />),
              item('families', 'Families', <Layers {...ICON} />),
              item('channels', 'Channels', <Globe {...ICON} />),
            ],
          },
        ]}
        footer={
          <div className="pim-user">
            <Avatar name="Zeus Admin" size={28} />
            <span className="pim-scope-text">
              <span>Zeus admin</span>
              <span className="pim-mono">Prototype · no sign-in yet</span>
            </span>
            <Button size="sm" variant="ghost" aria-label={dark ? 'Light mode' : 'Dark mode'} title={dark ? 'Light mode' : 'Dark mode'} icon={dark ? <Sun size={15} /> : <Moon size={15} />} onClick={() => setDark((d) => !d)} />
          </div>
        }
        collapsed={collapsed}
        onToggle={() => setCollapsed((c) => !c)}
      />
      <main className="pim-main">
        <div className={isView ? 'pim-page pim-page--grid' : 'pim-page'}>
          {error && <Banner tone="danger" title="Can't reach the PIM">{error.message}</Banner>}
          {!data && !error && <Spinner />}
          {data && isView && <Products api={api} products={products} routeId={listRoute} navigate={(id) => go(routeOfView(id))} open={open} search={search} setSearch={setSearch} toast={toast} onChanged={() => setReloads((n) => n + 1)} />}
          {data && route.screen === 'product' && (
            <ProductPage
              meta={data.meta}
              sku={route.id}
              scope={scope}
              setScope={setScope}
              back={() => (window.location.hash = lastList.current)}
              guard={guard}
              toast={toast}
              aiLog={data.aiLog}
              onAiLogged={logAi}
              onSaved={(fresh) =>
                api(`rows/${encodeURIComponent(fresh.sku)}?channel=${scope.channel}&locale=${scope.locale}`).then((row) =>
                  patch((d) => ({ ...d, products: d.products.map((p) => (p.sku === row.sku ? row : p)) })),
                )
              }
            />
          )}
          {data && screen === 'import' && <Import meta={data.meta} scope={scope} open={go} onImported={() => setReloads((n) => n + 1)} />}
          {data && screen === 'families' && <Families meta={data.meta} products={products} />}
          {data && screen === 'channels' && <Channels meta={data.meta} />}
          {data && screen === 'master' && !route.id && <MasterLists api={api} open={go} />}
          {data && screen === 'master' && route.id && <MasterList key={route.id} api={api} code={route.id} back={() => go('master')} toast={toast} onChanged={masterChanged} />}
          {data && screen === 'categories' && <CategoryTree api={api} back={() => go('master')} toast={toast} onChanged={() => masterChanged()} />}
        </div>
        {isView && data ? null : (
        <StatusLine>
          <StatusChip plain status="done">Copied from Dynamics · 2 Nov</StatusChip>
          <span>{products.length.toLocaleString()} products</span>
          <span>/ search · Ctrl+B menu · E edit</span>
        </StatusLine>
        )}
      </main>
      <ToastStack toasts={toasts} onClose={(id) => setToasts((ts) => ts.filter((t) => t.id !== id))} />
    </div>
  );
}

/** The few layout rules the primitives don't own; tokens only, so density and theme still flow through. */
const PIM_CSS = `
.pim-app { display: flex; height: 100vh; overflow: hidden; background: var(--bg-app); color: var(--text-primary); font-family: var(--font-body); font-size: var(--text-body); }
.pim-main { flex: 1; min-width: 0; display: flex; flex-direction: column; height: 100vh; }
.pim-page { flex: 1; min-height: 0; overflow: auto; padding: 0 var(--gutter) var(--space-6); }
.pim-mono { font-family: var(--font-mono); font-size: var(--text-eyebrow); color: var(--text-tertiary); }
.pim-wordmark { font-family: var(--font-display); font-weight: 600; letter-spacing: -0.02em; }
.pim-wordmark span { color: var(--text-dark-secondary); font-weight: 500; }
.pim-scope-text { display: flex; flex-direction: column; min-width: 0; flex: 1; line-height: var(--leading-ui); }
.pim-app > nav { height: 100vh; flex: none; }
.pim-user { display: flex; align-items: center; gap: var(--space-2); padding: var(--space-2) var(--space-3); color: var(--text-on-dark); }
.pim-user .pim-mono { color: var(--text-dark-secondary); }
.pim-section { margin-top: var(--space-4); }
.pim-inline { display: flex; align-items: center; gap: var(--space-2); }
.pim-actions { display: flex; justify-content: flex-end; gap: var(--space-2); margin: var(--space-2) 0 var(--space-3); }
.pim-split { display: grid; grid-template-columns: minmax(0, 1fr) 360px; gap: var(--space-4); align-items: start; }
.pim-pane { padding: var(--space-4); display: grid; gap: var(--space-1); }
.pim-pane-title { font-family: var(--font-display); font-size: var(--text-h3); font-weight: 600; color: var(--text-primary); }
.pim-record { display: flex; flex-direction: column; gap: var(--space-3); padding-bottom: var(--space-6); }
.pim-record-body { position: relative; --label-w: 200px; }
.pim-rich > :first-child { margin-top: 0; }
.pim-rich > :last-child { margin-bottom: 0; }
.pim-rich p, .pim-rich ul, .pim-rich ol { margin: 0 0 var(--space-2); max-width: 75ch; }
.pim-rich ul, .pim-rich ol { padding-left: var(--space-5); }
.pim-rich li + li { margin-top: var(--space-1); }
/* While ReadValue clamps (inline -webkit-box), paragraph gaps leave a half-cut line, so run them together. */
.pim-rich[style*="-webkit-box"] > * { display: inline; margin: 0; }
/* shortcut: the DS clamp keeps its bottom padding, which shows the next line; fix in DS ReadValue, then drop this. */
.pim-rich[style*="-webkit-box"] { padding-bottom: 0 !important; margin-bottom: var(--space-1); }
.pim-rich[style*="-webkit-box"] > * + *::before { content: ' '; }
.pim-side { position: fixed; top: 0; right: 0; bottom: 0; width: 0; z-index: 61; }
.pim-page--grid { padding: 0; overflow: hidden; display: flex; flex-direction: column; --pager-h: calc(var(--status-h) - 4px); }
@media (max-width: 980px) { .pim-split { grid-template-columns: minmax(0, 1fr); } }
`;
