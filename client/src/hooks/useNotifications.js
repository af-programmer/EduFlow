import { useCallback } from 'react';
import useNotificationStore from '../store/notificationStore';
import { notificationsApi } from '../api/notificationsApi';
import toast from 'react-hot-toast';
import t from '../locales/he';

export function useNotificationActions() {
  const { markAllRead } = useNotificationStore();

  const markAll = useCallback(async () => {
    try {
      await notificationsApi.markAllRead();
      markAllRead();
    } catch {
      toast.error(t.notifications.markFailed);
    }
  }, [markAllRead]);

  return { markAll };
}
