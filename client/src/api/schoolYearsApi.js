import apiFetch from './apiFetch';

const ROLLOVER = '/school-years/rollover';

export const schoolYearsApi = {
  getOverview: () => apiFetch.get(ROLLOVER),
  createPlan: () => apiFetch.post(ROLLOVER),
  cancelPlan: () => apiFetch.delete(ROLLOVER),
  submitPlan: () => apiFetch.post(`${ROLLOVER}/submit`),
  updateSettings: (settings) => apiFetch.put(`${ROLLOVER}/settings`, settings),
  addClass: (data) => apiFetch.post(`${ROLLOVER}/classes`, data),
  renameClass: (id, name) => apiFetch.put(`${ROLLOVER}/classes/${id}`, { name }),
  removeClass: (id) => apiFetch.delete(`${ROLLOVER}/classes/${id}`),
  setAssignment: (classId, teacherId, data) => apiFetch.put(`${ROLLOVER}/classes/${classId}/teachers/${teacherId}`, data),
  setStudent: (studentId, data) => apiFetch.put(`${ROLLOVER}/students/${studentId}`, data),
  clearStudent: (studentId) => apiFetch.delete(`${ROLLOVER}/students/${studentId}`),
  sendCode: () => apiFetch.post(`${ROLLOVER}/code`),
  execute: (data) => apiFetch.post(`${ROLLOVER}/execute`, data),
  undo: (data) => apiFetch.post(`${ROLLOVER}/undo`, data),
  nameCohort: (graduationYear, name) => apiFetch.put(`/school-years/cohorts/${graduationYear}`, { name }),
};
