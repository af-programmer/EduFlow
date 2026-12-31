import { useState, useRef } from 'react';
import useAuthStore from '../store/authStore';
import apiFetch from '../api/apiFetch';
import { usersApi } from '../api/usersApi';
import { useFileUrl } from './useFileUrl';
import toast from 'react-hot-toast';
import t from '../locales/he';

export function useProfileModal(onClose) {
  const { user, updateUser } = useAuthStore();
  const [tab, setTab] = useState(0);
  const [pwStep, setPwStep] = useState(1);
  const [currentPw, setCurrentPw] = useState('');
  const [saving, setSaving] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef(null);
  const savedAvatar = useFileUrl(user?.avatar_url);

  async function handleSaveProfile(data) {
    setSaving(true);
    try {
      const res = await apiFetch.put('/users/me', { name: data.name, phone: data.phone, phone2: data.phone2 });
      updateUser({ name: res.data.data.name, phone: res.data.data.phone, phone2: res.data.data.phone2 });
      toast.success(t.profile.updated);
    } catch (err) { toast.error(err.message || t.profile.updateFailed); }
    finally { setSaving(false); }
  }

  function handleAvatarChange(e) {
    const file = e.target.files[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  }

  async function handleAvatarUpload() {
    if (!avatarFile) return;
    setUploadingAvatar(true);
    try {
      const fd = new FormData();
      fd.append('avatar', avatarFile);
      const res = await usersApi.uploadAvatar(fd);
      updateUser({ avatar_url: res.data.data.avatar_url });
      setAvatarPreview(null); setAvatarFile(null);
      toast.success(t.profile.photoUpdated);
    } catch (err) { toast.error(err.message || t.profile.photoFailed); }
    finally { setUploadingAvatar(false); }
  }

  async function handleVerifyStep(data) {
    setSaving(true);
    try {
      await apiFetch.post('/auth/verify-password', { password: data.currentPassword });
      setCurrentPw(data.currentPassword); setPwStep(2);
    } catch (err) {
      toast.error(err.status === 401 ? t.profile.wrongPassword : err.message || t.profile.verifyFailed);
    } finally { setSaving(false); }
  }

  async function handleChangePassword(data) {
    if (data.newPassword !== data.confirmPassword) { toast.error(t.profile.passwordsMismatch); return; }
    setSaving(true);
    try {
      await apiFetch.put('/auth/change-password', { currentPassword: currentPw, newPassword: data.newPassword });
      toast.success(t.profile.passwordChanged); setPwStep(1); setCurrentPw('');
    } catch (err) {
      if (err.status === 401) { toast.error(t.profile.wrongPassword); setPwStep(1); setCurrentPw(''); }
      else toast.error(err.message || t.profile.passwordFailed);
    } finally { setSaving(false); }
  }

  function handleClose() {
    setPwStep(1); setCurrentPw(''); setTab(0); setAvatarPreview(null); setAvatarFile(null); onClose();
  }

  return {
    user, tab, setTab, pwStep, setPwStep, saving, currentPw, setCurrentPw,
    avatarFile, uploadingAvatar, fileInputRef,
    currentAvatar: avatarPreview || savedAvatar,
    handleSaveProfile, handleAvatarChange, handleAvatarUpload, handleVerifyStep, handleChangePassword, handleClose,
  };
}
