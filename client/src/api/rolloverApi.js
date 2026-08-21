import apiFetch from './apiFetch';

export const rolloverApi = {
  getPreview: () => apiFetch.get('/classes/rollover/preview'),
  requestOtp: () => apiFetch.post('/classes/rollover/otp'),
  execute: (otp, password, newYearClasses) =>
    apiFetch.post('/classes/rollover/execute', { otp, password, newYearClasses }),
  getArchivedGrades: (studentId) => apiFetch.get(`/classes/students/${studentId}/grade-archives`),
};
