import { useState, useEffect, useCallback } from 'react';
import { gradesApi } from '../api/gradesApi';
import toast from 'react-hot-toast';
import t from '../locales/he';

export function useMyClasses() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    gradesApi.getMyClasses()
      .then((res) => setData(res.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return { data, loading };
}

export function useGradeActions() {
  const [submitting, setSubmitting] = useState(false);

  const submitGrade = useCallback(async (payload, onSuccess) => {
    setSubmitting(true);
    try {
      const { class_id, ...data } = payload;
      await gradesApi.create(data);
      toast.success(t.grades.saved);
      onSuccess?.();
    } catch (err) {
      toast.error(err.message || t.grades.saveFailed);
    } finally {
      setSubmitting(false);
    }
  }, []);

  const updateGrade = useCallback(async (id, payload, onSuccess) => {
    setSubmitting(true);
    try {
      await gradesApi.update(id, payload);
      toast.success(t.grades.updated);
      onSuccess?.();
    } catch (err) {
      toast.error(err.message || t.grades.updateFailed);
    } finally {
      setSubmitting(false);
    }
  }, []);

  return { submitGrade, updateGrade, submitting };
}
