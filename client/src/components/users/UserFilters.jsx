import Button from '../common/Button';
import t from '../../locales/he';

export default function UserFilters({ filters, setFilters, onCreateClick }) {
  return (
    <div className="card p-4 flex flex-wrap gap-4 items-end">
      <div>
        <label className="label">{t.users.role}</label>
        <select
          value={filters.role}
          onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value, page: 1 }))}
          className="input"
        >
          <option value="">{t.users.allRoles}</option>
          <option value="all_teachers">{t.users.allTeachers}</option>
          <option value="teacher">{t.users.professionalTeachers}</option>
          <option value="Educator">{t.users.educators}</option>
          <option value="secretary">{t.users.secretaries}</option>
          <option value="admin">{t.users.admins}</option>
        </select>
      </div>
      <div>
        <label className="label">{t.common.search}</label>
        <input
          type="search"
          value={filters.search}
          onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
          className="input"
          placeholder={t.users.searchPlaceholder}
        />
      </div>
      <Button onClick={onCreateClick} className="ms-auto">+ {t.users.newUser}</Button>
    </div>
  );
}
