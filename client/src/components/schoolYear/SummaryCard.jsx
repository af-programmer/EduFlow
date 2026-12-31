import { useState } from 'react';
import Button from '../common/Button';
import ApprovalModal from './ApprovalModal';
import { schoolYearsApi } from '../../api/schoolYearsApi';
import t from '../../locales/he';

const text = t.schoolYear;

function SummaryCounts({ summary }) {
  return (
    <dl className="flex flex-wrap gap-x-8 gap-y-3">
      {Object.entries(text.summary).filter(([key]) => summary[key] > 0 || key === 'promoted' || key === 'graduated').map(([key, label]) => (
        <div key={key}>
          <dd className="text-2xl font-bold text-gray-900">{summary[key]}</dd>
          <dt className="text-sm text-gray-500">{label}</dt>
        </div>
      ))}
    </dl>
  );
}

export default function SummaryCard({ plan, run, busy, isAdmin }) {
  const [approving, setApproving] = useState(false);
  const ready = plan.problems.length === 0;

  const execute = (approval) => run(
    () => schoolYearsApi.execute({ ...approval, fingerprint: plan.fingerprint }), text.executed
  );
  const cancel = () => window.confirm(text.cancelConfirm) && run(schoolYearsApi.cancelPlan, text.cancelled);

  return (
    <section className="card p-5 space-y-4">
      <h3 className="font-semibold text-gray-900">{text.summaryTitle}</h3>
      <SummaryCounts summary={plan.summary} />

      {!ready && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900">
          <p className="font-medium">{text.problemsTitle}</p>
          <ul className="list-disc ps-5 mt-1 space-y-0.5">{plan.problems.map((p) => <li key={p}>{p}</li>)}</ul>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {isAdmin ? (
          <Button onClick={() => setApproving(true)} disabled={busy || !ready}>{text.approve}</Button>
        ) : plan.status === 'pending' ? (
          <p className="text-sm font-medium text-blue-700">⏳ {text.waiting}</p>
        ) : (
          <Button onClick={() => run(schoolYearsApi.submitPlan, text.submitted)} disabled={busy || !ready}>{text.submit}</Button>
        )}
        <Button variant="ghost" onClick={cancel} disabled={busy}>{text.cancelPlan}</Button>
      </div>

      <ApprovalModal isOpen={approving} onClose={() => setApproving(false)} title={text.approveTitle(plan.to_label)}
        confirmLabel={text.approve} onConfirm={execute}>
        <SummaryCounts summary={plan.summary} />
        <p className="text-sm text-gray-600">{text.approveHint}</p>
      </ApprovalModal>
    </section>
  );
}
