import apiFetch from './apiFetch';

// Accepts either a stored file name or a saved "/uploads/<name>" path.
const toName = (storedPath) => encodeURIComponent(storedPath.split('/').pop());

export const filesApi = {
  getBlob: (storedPath) =>
    apiFetch.get(`/files/${toName(storedPath)}`, { responseType: 'blob', timeout: 0 }).then((res) => res.data),
};
