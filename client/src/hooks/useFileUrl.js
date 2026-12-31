import { useState, useEffect } from 'react';
import { filesApi } from '../api/filesApi';

// Loads a protected file and returns a local URL for it, or null until it is ready.
export function useFileUrl(storedPath) {
  const [url, setUrl] = useState(null);

  useEffect(() => {
    setUrl(null);
    if (!storedPath) return;

    let active = true;
    let objectUrl = null;
    filesApi.getBlob(storedPath)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => {});

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [storedPath]);

  return url;
}
