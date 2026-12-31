import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import clsx from 'clsx';
import useAuthStore from '../../store/authStore';
import { useAuthActions } from '../../hooks/useAuth';
import { sidebarColors } from '../../styles/variantClasses';
import ProfileModal from '../common/ProfileModal';
import Avatar from '../common/Avatar';
import t from '../../locales/he';

const navItems = {
  secretary: [
    { to: '/secretary', label: t.nav.dashboard, icon: '🏠', end: true },
    { to: '/secretary/print-center', label: t.nav.printCenter, icon: '🖨️' },
    { to: '/secretary/print-history', label: t.nav.printHistory, icon: '📋' },
    { to: '/secretary/classes', label: t.nav.classesStudents, icon: '🏫' },
    { to: '/secretary/school-year', label: t.nav.schoolYear, icon: '🎓' },
    { to: '/secretary/teachers', label: t.nav.teachers, icon: '👩‍🏫' },
    { to: '/secretary/messages', label: t.nav.messages, icon: '✉️' },
  ],
  admin: [
    { to: '/admin', label: t.nav.dashboard, icon: '🏠', end: true },
    { to: '/admin/users', label: t.nav.userManagement, icon: '👥' },
    { to: '/admin/staff', label: t.nav.staff, icon: '👩‍💼' },
    { to: '/admin/classes', label: t.nav.classes, icon: '🏫' },
    { to: '/admin/school-year', label: t.nav.schoolYear, icon: '🎓' },
    { to: '/admin/announcements', label: t.nav.announcements, icon: '📢' },
    { to: '/admin/messages', label: t.nav.messages, icon: '✉️' },
  ],
};

export default function Sidebar({ mobileOpen, onClose }) {
  const { user } = useAuthStore();
  const { logout } = useAuthActions();
  const [profileOpen, setProfileOpen] = useState(false);

  const isHomeroom = user?.role === 'Educator';

  const baseTeacherItems = [
    { to: '/teacher', label: t.nav.dashboard, icon: '🏠', end: true },
    { to: '/teacher/print-requests', label: t.nav.printRequests, icon: '🖨️' },
    { to: '/teacher/new-print-request', label: t.nav.newRequest, icon: '➕' },
    { to: '/teacher/library', label: t.nav.myLibrary, icon: '📚' },
    { to: '/teacher/grades', label: t.nav.myGrades, icon: '📊' },
    { to: '/teacher/messages', label: t.nav.messages, icon: '✉️' },
  ];

  const teacherItems = isHomeroom
    ? [...baseTeacherItems.slice(0, 4), { to: '/teacher/classes', label: t.nav.myClasses, icon: '🏫' }, ...baseTeacherItems.slice(4)]
    : baseTeacherItems;

  const isTeacher = user?.role === 'teacher' || user?.role === 'Educator';
  const items = isTeacher ? teacherItems : (navItems[user?.role] || []);

  const SidebarContent = () => (
    <div className={clsx('flex flex-col h-full bg-gradient-to-b text-white', sidebarColors[user?.role] || sidebarColors.teacher)}>
      <div className="flex items-center gap-3 px-6 py-5 border-b border-white/10">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 font-bold text-lg">E</div>
        <div>
          <p className="font-bold text-base leading-none">EduFlow</p>
          <p className="text-xs text-white/60 mt-0.5 capitalize">{t.app.portal(t.roles[user?.role] ?? '')}</p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onClose}
            className={({ isActive }) => clsx(
              'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
              isActive ? 'bg-white/20 text-white shadow-sm' : 'text-white/70 hover:bg-white/10 hover:text-white'
            )}
          >
            <span className="text-base">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="px-3 py-4 border-t border-white/10">
        <button
          onClick={() => setProfileOpen(true)}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 mb-2 transition-all text-start"
        >
          <Avatar user={user} className="h-8 w-8 rounded-full flex-shrink-0" fallbackClassName="bg-white/20 text-sm" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium truncate">{user?.name}</p>
            <p className="text-xs text-white/60 truncate">{user?.email}</p>
          </div>
        </button>
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-white/70 hover:bg-white/10 hover:text-white transition-all"
        >
          <span>🚪</span> {t.nav.logout}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:start-0 lg:z-50">
        <SidebarContent />
      </aside>
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/50" onClick={onClose} />
          <aside className="relative w-64 flex-col flex">
            <SidebarContent />
          </aside>
        </div>
      )}
      <ProfileModal isOpen={profileOpen} onClose={() => setProfileOpen(false)} />
    </>
  );
}
