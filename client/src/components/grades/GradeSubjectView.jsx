import { useState } from 'react';
import GradeBreadcrumb from './GradeBreadcrumb';
import GradeFolderCard from './GradeFolderCard';
import GradeEntry from './GradeEntry';
import Button from '../common/Button';
import Modal from '../common/Modal';
import t from '../../locales/he';

export default function GradeSubjectView({ subjectExamTypes, subjectName, className, onBackToClass, onSelectExamType, classes, subjects, activeClassId, onGradeEntered }) {
  const [showModal, setShowModal] = useState(false);
  const examTypes = Object.keys(subjectExamTypes);

  return (
    <div className="space-y-4">
      <GradeBreadcrumb parts={[
        { label: className, onClick: onBackToClass },
        { label: subjectName },
      ]} />
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-700">{subjectName} — {t.grades.examTypes}</h3>
        <Button size="sm" onClick={() => setShowModal(true)}>+ {t.grades.enter}</Button>
      </div>
      {examTypes.length ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {examTypes.map((et) => {
            const count = subjectExamTypes[et].length;
            return (
              <GradeFolderCard key={et} icon="📄" label={t.examTypes[et] || et}
                count={t.grades.count(count)}
                onClick={() => onSelectExamType(et)} />
            );
          })}
        </div>
      ) : (
        <div className="card p-8 text-center text-gray-400">
          <p className="text-3xl mb-2">📄</p>
          <p className="text-sm">{t.grades.noneForSubject}</p>
          <Button size="sm" className="mt-3" onClick={() => setShowModal(true)}>+ {t.grades.enterFirst}</Button>
        </div>
      )}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={t.grades.enterTitle} size="xl">
        <GradeEntry classes={classes} subjects={subjects} initialClassId={activeClassId}
          initialSubjectId={subjects.find((s) => s.name === subjectName)?.id}
          onSuccess={() => { setShowModal(false); onGradeEntered(); }} />
      </Modal>
    </div>
  );
}
