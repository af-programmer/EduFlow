import Badge from '../Badge';
import t from '../../../locales/he';

function getRoleDisplay(role) {
  if (role === 'Educator') return { label: t.roles.Educator, variant: 'Educator' };
  if (role === 'teacher') return { label: t.roles.teacher, variant: 'professional_teacher' };
  return {
    label: t.roles[role] ?? '',
    variant: role || 'default',
  };
}

export default function ProfileTab({ user, currentAvatar }) {
  const { label: roleLabel, variant: roleVariant } = getRoleDisplay(user?.role);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        {currentAvatar ? (
          <img src={currentAvatar} alt={user?.name} className="h-16 w-16 rounded-2xl object-cover flex-shrink-0" />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-100 text-primary-700 text-2xl font-bold flex-shrink-0">
            {user?.name?.[0]?.toUpperCase()}
          </div>
        )}
        <div>
          <h3 className="text-lg font-semibold text-gray-900">{user?.name}</h3>
          <p className="text-sm text-gray-500">{user?.email}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 text-sm pt-1">
        <div>
          <p className="text-xs text-gray-400 uppercase font-semibold mb-1">{t.users.role}</p>
          <Badge label={roleLabel} variant={roleVariant} />
        </div>
        {user?.phone && (
          <div>
            <p className="text-xs text-gray-400 uppercase font-semibold mb-1">{t.users.phone}</p>
            <p className="text-gray-700">{user.phone}</p>
          </div>
        )}
        {user?.phone2 && (
          <div>
            <p className="text-xs text-gray-400 uppercase font-semibold mb-1">{t.users.phone2}</p>
            <p className="text-gray-700">{user.phone2}</p>
          </div>
        )}
      </div>
    </div>
  );
}
