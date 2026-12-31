import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import t from '../../locales/he';

function getPageTitle(pathname) {
  const map = {
    '/teacher': t.nav.dashboard,
    '/teacher/print-requests': t.nav.myPrintRequests,
    '/teacher/new-print-request': t.nav.newPrintRequest,
    '/teacher/library': t.nav.myLibrary,
    '/teacher/grades': t.nav.myGrades,
    '/teacher/classes': t.nav.myClasses,
    '/teacher/messages': t.nav.messages,
    '/secretary': t.nav.dashboard,
    '/secretary/print-center': t.nav.printCenter,
    '/secretary/print-history': t.nav.printHistory,
    '/secretary/classes': t.nav.classesStudents,
    '/secretary/school-year': t.nav.schoolYear,
    '/secretary/teachers': t.nav.teachers,
    '/secretary/messages': t.nav.messages,
    '/admin': t.nav.dashboard,
    '/admin/staff': t.nav.staff,
    '/admin/users': t.nav.userManagement,
    '/admin/classes': t.nav.classManagement,
    '/admin/school-year': t.nav.schoolYear,
    '/admin/announcements': t.nav.announcements,
    '/admin/messages': t.nav.messages,
  };
  return map[pathname] || 'EduFlow';
}

export default function DashboardLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const title = getPageTitle(location.pathname);

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="lg:ps-64 flex flex-col min-h-screen">
        <Topbar onMenuClick={() => setMobileOpen(true)} title={title} />
        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
