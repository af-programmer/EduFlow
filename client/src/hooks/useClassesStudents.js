import { useState, useEffect } from 'react';
import { classesStudentsApi } from '../api/usersApi';
import { printRoster } from '../utils/printRoster';
import toast from 'react-hot-toast';
import t from '../locales/he';

export function useClassesStudents(filterClassIds = null) {
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [students, setStudents] = useState([]);
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editStudent, setEditStudent] = useState(null);
  const [gradesStudent, setGradesStudent] = useState(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    classesStudentsApi.getAllClasses()
      .then((r) => {
        const all = r.data.data || [];
        setClasses(filterClassIds ? all.filter((c) => filterClassIds.includes(c.id)) : all);
      })
      .catch(() => {})
      .finally(() => setLoadingClasses(false));
  }, []);

  async function loadStudents(cls) {
    setSelectedClass(cls);
    setLoadingStudents(true);
    setShowForm(false);
    setEditStudent(null);
    setSearch('');
    try {
      const r = await classesStudentsApi.getStudents(cls.id);
      setStudents(r.data.data || []);
    } catch { toast.error(t.students.loadFailed); }
    finally { setLoadingStudents(false); }
  }

  function handleSaved() {
    setShowForm(false);
    setEditStudent(null);
    if (selectedClass) loadStudents(selectedClass);
  }

  const filtered = students.filter((s) => {
    const q = search.toLowerCase();
    return s.name.toLowerCase().includes(q) || (s.id_number || '').toLowerCase().includes(q) || (s.student_number || '').toLowerCase().includes(q);
  });

  return { classes, selectedClass, students: filtered, loadingClasses, loadingStudents, showForm, setShowForm, editStudent, setEditStudent, gradesStudent, setGradesStudent, search, setSearch, loadStudents, handleSaved, printRoster: () => printRoster(selectedClass.name, students) };
}
