import { useEffect, useState } from 'react';
import { schoolYearsApi } from '../../api/schoolYearsApi';
import t from '../../locales/he';

const text = t.schoolYear;

export default function SettingsCard({ plan, run }) {
  const [cohort, setCohort] = useState(plan.cohort_name || '');
  useEffect(() => setCohort(plan.cohort_name || ''), [plan.cohort_name]);

  const save = (changes) => run(() => schoolYearsApi.updateSettings({
    to_start_year: plan.to_start_year, cohort_name: cohort.trim(), ...changes,
  }));

  return (
    <section className="card p-5 grid sm:grid-cols-2 gap-5">
      <label className="text-sm font-medium text-gray-700">{text.nextYear}
        <select value={plan.to_start_year} onChange={(e) => save({ to_start_year: Number(e.target.value) })} className="input mt-1">
          {plan.year_options.map((y) => <option key={y.value} value={y.value}>{y.label}</option>)}
        </select>
      </label>
      <label className="text-sm font-medium text-gray-700">{text.cohort}
        <input value={cohort} onChange={(e) => setCohort(e.target.value)} maxLength={20} className="input mt-1"
          onBlur={() => cohort.trim() !== (plan.cohort_name || '') && save({})}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
        <span className="block text-xs font-normal text-gray-500 mt-1">{text.cohortHint}</span>
      </label>
    </section>
  );
}
