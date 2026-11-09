// Save as / Rename (name, scope, default), Delete, and the stale-version conflict (grid-design §3.1, §6).
import React from 'react';
import { Button, Input, Modal, Select, Switch } from '@ds';

export function SaveViewModal({ mode, initial, initialScope = 'personal', onClose, onSubmit }) {
  const [name, setName] = React.useState(initial ?? '');
  const [scope, setScope] = React.useState(initialScope);
  const [makeDefault, setMakeDefault] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const rename = mode === 'rename';
  const submit = async () => {
    if (!name.trim() || busy) return;
    setBusy(true);
    try {
      await onSubmit({ name: name.trim(), scope, makeDefault });
      onClose();
    } catch {
      /* the caller already showed why; keep the dialog open */
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open
      title={rename ? 'Rename view' : 'Save as new view'}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!name.trim() || busy} onClick={submit}>
            {rename ? 'Rename' : 'Save view'}
          </Button>
        </>
      }
    >
      <div className="pim-form">
        <Input id="view-name" label="Name" autoFocus value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} />
        <div>
          <label className="pim-label" htmlFor="view-scope">
            Scope
          </label>
          <Select id="view-scope" value={scope} onChange={(e) => setScope(e.target.value)}>
            <option value="personal">Personal — only you</option>
            <option value="shared">Shared — everyone in Zeus</option>
          </Select>
        </div>
        {rename ? null : (
          <div className="pim-inline">
            <Switch checked={makeDefault} onChange={setMakeDefault} aria-label="Set as my default" />
            <span>Set as my default</span>
          </div>
        )}
      </div>
    </Modal>
  );
}

export function DeleteModal({ view, onClose, onConfirm }) {
  return (
    <Modal
      open
      title="Delete view?"
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            Delete
          </Button>
        </>
      }
    >
      “{view.name}” goes for good. Products are not touched.
    </Modal>
  );
}

/** A save hit a newer version of the view (409): reload it under the draft, or save the draft as new. */
export function ConflictModal({ onClose, onReload, onSaveAs }) {
  return (
    <Modal
      open
      title="This view changed"
      onClose={onClose}
      footer={
        <>
          <Button
            variant="ghost"
            onClick={() => {
              onReload();
              onClose();
            }}
          >
            Reload
          </Button>
          <Button onClick={onSaveAs}>Save as new</Button>
        </>
      }
    >
      Someone saved this view after you opened it. Reload takes their version and keeps your changes as a draft on top; Save as new keeps yours as a separate view.
    </Modal>
  );
}
