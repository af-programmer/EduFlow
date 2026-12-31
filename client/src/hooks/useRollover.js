import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { schoolYearsApi } from '../api/schoolYearsApi';

// Every action returns the updated overview, so the screen always shows what the server holds.
export default function useRollover() {
  const [overview, setOverview] = useState(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const run = useCallback(async (request, successMessage) => {
    setBusy(true);
    try {
      const { data } = await request();
      setOverview(data.data);
      if (successMessage) toast.success(successMessage);
      return true;
    } catch (err) {
      toast.error(err.message);
      // The plan may have been changed by someone else.
      if (err.status === 409) schoolYearsApi.getOverview().then((res) => setOverview(res.data.data)).catch(() => {});
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    run(schoolYearsApi.getOverview).then((ok) => setFailed(!ok));
  }, [run]);

  return { overview, failed, busy, run };
}
