// Selection actions (grid-design §3.6, §3.7): bulk edit, move stage, export, copy — PIM level, on DS parts.
import React from 'react';
import { Button, Input, Lookup, Modal, Select, Switch, Textarea } from '@ds';
import { STAGES, allowedMoves } from '../zeus.js';

/** Fields a bulk edit can set (the server checks again). */
const BULK_TYPES = new Set(['text', 'textarea', 'select', 'multiselect', 'boolean', 'date', 'number']);
const NOT_BULK = new Set(['sku', 'zeus_status', 'uniquestockcode', 'infosheetrevno', 'revisiondate', 'productdimensions', 'short_description', 'url_key', 'description', 'division', 'classgroup', 'category', 'checks', 'updated_at']);
export const bulkFields = (fields) => fields.filter((f) => BULK_TYPES.has(f.type) && !NOT_BULK.has(f.code));

const POLL_MS = 800;
const plural = (n, one, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`;

/** Starts a server job and follows it in one sticky toast; ends with "N updated · M failed — view". */
export async function runJob({ api, path, body, title, toast, onFailed, onDone }) {
  const id = `job-${Date.now()}`;
  toast({ id, ms: 0, status: 'running', title, detail: 'Starting…' });
  try {
    const { jobId, total } = await api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    let state = { done: 0, total, finished: false, failed: [] };
    while (!state.finished) {
      await new Promise((r) => setTimeout(r, POLL_MS));
      state = await api(`jobs/${jobId}`);
      toast({ id, ms: 0, status: 'running', title, detail: `${state.done.toLocaleString()} of ${state.total.toLocaleString()}` });
    }
    const failed = state.failed.filter((f) => f.item !== 'finish');
    const ok = state.total - failed.length;
    toast({
      id,
      ms: failed.length ? 12000 : 5000,
      status: failed.length ? 'attention' : 'done',
      title: `${plural(ok, 'product')} updated${failed.length ? ` · ${failed.length.toLocaleString()} failed` : ''}`,
      detail: failed.length ? failed.slice(0, 3).map((f) => `${f.item}: ${f.error}`).join(' · ') : undefined,
      ...(failed.length ? { action: 'View failed', onAction: () => onFailed(failed.map((f) => f.item)) } : null),
    });
    onDone?.(state);
  } catch (e) {
    toast({ id, ms: 8000, status: 'failed', title: `${title} didn't start`, detail: e.message });
  }
}

function Editor({ field, value, onChange }) {
  const opts = (field.options ?? []).map((o) => ({ code: o.value, label: o.label }));
  if (field.type === 'boolean')
    return (
      <div className="pim-inline">
        <Switch checked={!!value} onChange={onChange} aria-label={field.label} />
        <span>{value ? 'Yes' : 'No'}</span>
      </div>
    );
  if (field.type === 'select' || field.type === 'multiselect')
    return <Lookup id="bulk-value" list={field.code} value={value ?? null} options={opts} onChange={onChange} placeholder={`Pick a ${field.label}`} />;
  if (field.type === 'textarea') return <Textarea id="bulk-value" aria-label="Value" value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
  return <Input id="bulk-value" aria-label="Value" type={field.type === 'date' ? 'date' : field.type === 'number' ? 'number' : 'text'} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
}

/** Field (Lookup, grouped by attribute group) → that field's editor → "Set on N products". */
export function BulkEditModal({ fields, count, onClose, onSubmit }) {
  const choices = React.useMemo(() => bulkFields(fields), [fields]);
  const [code, setCode] = React.useState(null);
  const [value, setValue] = React.useState(null);
  const field = choices.find((f) => f.code === code);
  const ready = field && (field.type === 'boolean' || (value != null && value !== ''));
  return (
    <Modal
      open
      width={520}
      title="Bulk edit"
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!ready}
            onClick={() => {
              onSubmit({ code, value: field.type === 'boolean' ? !!value : field.type === 'multiselect' ? [value] : value, label: field.label });
              onClose();
            }}
          >
            {`Set on ${plural(count, 'product')}`}
          </Button>
        </>
      }
    >
      <div className="pim-form">
        <div>
          <label className="pim-label" htmlFor="bulk-field">
            Field
          </label>
          <Lookup
            id="bulk-field"
            list="bulk-fields"
            value={code}
            options={choices.map((f) => ({ code: f.code, label: f.label, secondary: `${f.group} · ${f.code}` }))}
            onChange={(c) => {
              setCode(c);
              setValue(null);
            }}
            placeholder="Find a field"
          />
        </div>
        {field ? (
          <div>
            <label className="pim-label" htmlFor="bulk-value">
              {field.label}
            </label>
            <Editor field={field} value={value} onChange={setValue} />
          </div>
        ) : null}
        <p className="pim-note">Runs on the server; the Zeus save rules apply to each product, and any it rejects are listed when it finishes.</p>
      </div>
    </Modal>
  );
}

/** Stages every selected product may move to; [] when they disagree. `stageOf(p)` gives a stage code. */
export function commonMoves(products, stageOf) {
  if (!products.length) return [];
  return products.map((p) => allowedMoves(stageOf(p))).reduce((acc, list) => acc.filter((s) => list.includes(s)));
}

/** "Move N products to <stage>?": the stages all of them allow, the server's dry run of who can't move. */
export function MoveStageModal({ api, stockcodes, stages, onClose, onSubmit }) {
  const [stage, setStage] = React.useState(stages[0] ?? null);
  const [plan, setPlan] = React.useState(null);
  React.useEffect(() => {
    if (!stage) return;
    setPlan(null);
    api('products/stage', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ stockcodes, stage, dryRun: true }) }).then(setPlan, (e) => setPlan({ error: e.message }));
  }, [stage]);
  const label = STAGES.find((s) => s.code === stage)?.label ?? stage;
  return (
    <Modal
      open
      title="Move stage"
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!plan?.ok?.length}
            onClick={() => {
              onSubmit({ stage, label, stockcodes: plan.ok });
              onClose();
            }}
          >
            {plan?.ok ? `Move ${plural(plan.ok.length, 'product')}` : 'Checking…'}
          </Button>
        </>
      }
    >
      <div className="pim-form">
        <div>
          <label className="pim-label" htmlFor="move-stage">
            Move to
          </label>
          <Select id="move-stage" value={stage ?? ''} onChange={(e) => setStage(e.target.value)}>
            {stages.map((s) => (
              <option key={s} value={s}>
                {STAGES.find((x) => x.code === s)?.label ?? s}
              </option>
            ))}
          </Select>
        </div>
        <p>{`Move ${plural(stockcodes.length, 'product')} to ${label}?`}</p>
        {plan?.error ? <p className="pim-note">{plan.error}</p> : null}
        {plan?.failed?.length ? <p className="pim-note">{`${plural(plan.failed.length, 'product')} can't move: ${plan.failed.slice(0, 3).map((f) => `${f.item} (${f.error})`).join(', ')}${plan.failed.length > 3 ? '…' : ''}`}</p> : null}
      </div>
    </Modal>
  );
}

/** Downloads the server-rendered file for the view or the selection. */
export async function exportRows({ columns, stockcodes, format, view, toast }) {
  const id = `export-${Date.now()}`;
  toast({ id, ms: 0, status: 'running', title: 'Preparing export…', detail: plural(stockcodes.length, 'product') });
  try {
    const r = await fetch('/api/export', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ columns, stockcodes, format, view }) });
    if (!r.ok) throw new Error((await r.json().catch(() => null))?.error ?? `Export failed (${r.status})`);
    const name = /filename="([^"]+)"/.exec(r.headers.get('Content-Disposition') ?? '')?.[1] ?? `products.${format}`;
    const url = URL.createObjectURL(await r.blob());
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast({ id, ms: 4000, status: 'done', title: 'Exported', detail: name });
  } catch (e) {
    toast({ id, ms: 8000, status: 'failed', title: "Couldn't export", detail: e.message });
  }
}

export async function copyCodes(codes, toast) {
  try {
    await navigator.clipboard.writeText(codes.join('\n'));
    toast({ status: 'done', title: `Copied ${plural(codes.length, 'stock code')}` });
  } catch (e) {
    toast({ status: 'failed', title: "Couldn't copy", detail: e.message });
  }
}
