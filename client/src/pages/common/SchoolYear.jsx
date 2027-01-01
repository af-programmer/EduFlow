import useAuthStore from '../../store/authStore';
import useRollover from '../../hooks/useRollover';
import Spinner from '../../components/common/Spinner';
import NoPlanCard from '../../components/schoolYear/NoPlanCard';
import SettingsCard from '../../components/schoolYear/SettingsCard';
import ClassesCard from '../../components/schoolYear/ClassesCard';
import ExceptionsCard from '../../components/schoolYear/ExceptionsCard';
import AssignmentsCard from '../../components/schoolYear/AssignmentsCard';
import SummaryCard from '../../components/schoolYear/SummaryCard';
import t from '../../locales/he';

export default function SchoolYear() {
  const { overview, failed, busy, run } = useRollover();
  const isAdmin = useAuthStore((s) => s.user?.role) === 'admin';

  if (failed) return <p className="card p-12 text-center text-gray-500">{t.schoolYear.loadFailed}</p>;
  if (!overview) return <Spinner className="py-20" />;
  const { plan, undo, current_label } = overview;

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="card p-5">
        <p className="text-sm text-gray-500">{t.schoolYear.currentYear}</p>
        <p className="text-xl font-bold text-gray-900">{current_label}</p>
        {plan && <p className="text-sm text-gray-600 mt-1">{t.schoolYear.planFor(plan.to_label, plan.status)}</p>}
      </div>

      {plan ? (
        <>
          <SettingsCard plan={plan} run={run} />
          <ClassesCard plan={plan} run={run} />
          <ExceptionsCard plan={plan} run={run} />
          <AssignmentsCard plan={plan} run={run} busy={busy} />
          <SummaryCard plan={plan} run={run} busy={busy} isAdmin={isAdmin} />
        </>
      ) : <NoPlanCard undo={undo} run={run} busy={busy} isAdmin={isAdmin} />}
    </div>
  );
}
