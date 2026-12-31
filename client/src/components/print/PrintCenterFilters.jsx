import t from '../../locales/he';

export default function PrintCenterFilters({ filters, setFilters }) {
  const clear = () => setFilters({ priority: '', status: '', dateFrom: '', dateTo: '' });
  return (
    <div className="card p-4 flex flex-wrap gap-4">
      <div>
        <label className="label">{t.print.priority}</label>
        <select value={filters.priority} onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value }))} className="input">
          <option value="">{t.print.allPriorities}</option>
          <option value="urgent">🚨 {t.priority.urgent}</option>
          <option value="important">⚠️ {t.priority.important}</option>
          <option value="normal">📄 {t.priority.normal}</option>
        </select>
      </div>
      <div>
        <label className="label">{t.common.status}</label>
        <select value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))} className="input">
          <option value="">{t.print.allStatuses}</option>
          <option value="pending">{t.status.pending}</option>
          <option value="in_progress">{t.status.in_progress}</option>
          <option value="printed">{t.status.printed}</option>
          <option value="completed">{t.status.completed}</option>
        </select>
      </div>
      <div>
        <label className="label">{t.print.fromDate}</label>
        <input type="date" value={filters.dateFrom} onChange={(e) => setFilters((f) => ({ ...f, dateFrom: e.target.value }))} className="input" />
      </div>
      <div>
        <label className="label">{t.print.toDate}</label>
        <input type="date" value={filters.dateTo} onChange={(e) => setFilters((f) => ({ ...f, dateTo: e.target.value }))} className="input" />
      </div>
      <div className="self-end">
        <button onClick={clear} className="btn-ghost text-sm">{t.common.clearFilters}</button>
      </div>
    </div>
  );
}
