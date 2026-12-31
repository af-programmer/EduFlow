import { useState } from 'react';
import ClassesStudents from '../../components/common/ClassesStudents';
import GraduatesView from '../../components/common/GraduatesView';
import t from '../../locales/he';

const TABS = [
  { key: 'classes', label: '🏫 כיתות' },
  { key: 'graduates', label: '🎓 בוגרים' },
];

export default function ClassManagement() {
  const [tab, setTab] = useState('classes');

  return (
    <div className="space-y-5">
      <div className="flex border-b border-gray-200">
        {TABS.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-5 py-2.5 text-sm font-medium transition-colors ${
              tab === t.key
                ? 'border-b-2 border-primary-500 text-primary-700'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'classes' ? <ClassesStudents /> : <GraduatesView />}
    </div>
  );
}
