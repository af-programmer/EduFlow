import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api/authApi';
import useAuthStore from '../store/authStore';
import toast from 'react-hot-toast';
import t from '../locales/he';

export function useAuthActions() {
  const [loading, setLoading] = useState(false);
  const { setAuth, logout: storeLogout } = useAuthStore();
  const navigate = useNavigate();

  const login = async (email, password) => {
    setLoading(true);
    try {
      const { data } = await authApi.login({ email, password });
      setAuth(data.user, data.token);
      toast.success(t.auth.welcome(data.user.name));
      const roleRoutes = { admin: '/admin', secretary: '/secretary', teacher: '/teacher' };
      navigate(roleRoutes[data.user.role] || '/');
      return null;
    } catch (err) {
      const status = err.status;
      const msg = err.data?.message;
      let errorMsg;
      if (status === 401) errorMsg = t.auth.wrongCredentials;
      else if (status === 403) errorMsg = msg || t.auth.accountBlocked;
      else if (status === 429) errorMsg = t.auth.tooManyAttempts;
      else errorMsg = msg || t.auth.loginFailed;
      toast.error(errorMsg);
      return errorMsg;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try { await authApi.logout(); } catch {}
    storeLogout();
    navigate('/login');
    toast.success(t.auth.loggedOut);
  };

  return { login, logout, loading };
}
