import { useState } from 'react';
import Button from '../common/Button';
import ApprovalModal from './ApprovalModal';
import { schoolYearsApi } from '../../api/schoolYearsApi';
import { formatDate } from '../../utils/formatDate';
import t from '../../locales/he';

const text = t.schoolYear;

function UndoCard({ undo, run }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="card p-5 space-y-3">
      <h3 className="font-semibold text-gray-900">{text.lastRollover}</h3>
      <p className="text-sm text-gray-600">{text.lastRolloverInfo(undo.from_label, formatDate(undo.executed_at), undo.approved_by)}</p>
      {undo.blocked_by
        ? <p className="text-sm text-gray-500">{text.undoBlocked(undo.blocked_by)}</p>
        : <Button variant="secondary" onClick={() => setOpen(true)}>↩ {text.undo}</Button>}

      <ApprovalModal isOpen={open} onClose={() => setOpen(false)} title={text.undo} confirmLabel={text.undo}
        onConfirm={(approval) => run(() => schoolYearsApi.undo(approval), text.undone)}>
        <p className="text-sm text-gray-600">{text.undoHint(undo.from_label)}</p>
        {undo.assignments > 0 && <p className="text-sm text-amber-800">{text.undoAssignments(undo.assignments)}</p>}
      </ApprovalModal>
    </section>
  );
}

export default function NoPlanCard({ undo, run, busy, isAdmin }) {
  return (
    <>
      <section className="card p-6 space-y-4">
        <h3 className="font-semibold text-gray-900">{text.startTitle}</h3>
        <ol className="list-decimal ps-5 space-y-1 text-sm text-gray-600">
          {text.steps.map((step) => <li key={step}>{step}</li>)}
        </ol>
        <Button onClick={() => run(schoolYearsApi.createPlan)} disabled={busy}>{text.start}</Button>
      </section>
      {undo && isAdmin && <UndoCard undo={undo} run={run} />}
    </>
  );
}
