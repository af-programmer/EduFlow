import { filesApi } from '../api/filesApi';

const VIEWABLE_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const REVOKE_DELAY = 60 * 1000;

function download(url, name) {
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
}

// Opens PDFs and images in a new tab. Anything else, or a blocked tab, is downloaded.
export function openBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const opened = VIEWABLE_TYPES.includes(blob.type) && window.open(url, '_blank');
  if (!opened) download(url, name);
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY);
}

export async function openFile(storedPath, originalName) {
  openBlob(await filesApi.getBlob(storedPath), originalName);
}
