import { useState } from 'react';
import { Save } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authService } from '../../services/domainServices';
import { extractApiError } from '../../utils/formatters';
import { GlassButton, GlassCard, GlassInput, GlassProfileCard } from '../../components/glass';

export function ProfilePage() {
  const { user, refreshProfile } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    email: user?.email || '',
    nationality: user?.nationality || '',
    university: user?.university || '',
    phone: user?.phone || '',
    bio: user?.bio || '',
  });
  const [saving, setSaving] = useState(false);

  const [pwForm, setPwForm] = useState({
    current_password: '',
    new_password: '',
    new_password_confirm: '',
  });
  const [pwSaving, setPwSaving] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authService.updateProfile(form);
      await refreshProfile();
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwForm.new_password !== pwForm.new_password_confirm) {
      toast.error('New passwords do not match.');
      return;
    }
    setPwSaving(true);
    try {
      await authService.changePassword(pwForm);
      setPwForm({ current_password: '', new_password: '', new_password_confirm: '' });
      toast.success('Password changed successfully.');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <GlassProfileCard user={user} />

      <GlassCard header={<h3 className="text-section-heading">Personal Information</h3>}>
        <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <GlassInput label="Full Name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          <GlassInput label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <GlassInput label="Nationality" value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })} />
          <GlassInput label="University / College" value={form.university} onChange={(e) => setForm({ ...form, university: e.target.value })} />
          <GlassInput label="Phone (+86)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <div className="sm:col-span-2">
            <GlassInput label="Bio" type="textarea" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <GlassButton type="submit" loading={saving}>
              <Save className="w-4 h-4" /> Save Changes
            </GlassButton>
          </div>
        </form>
      </GlassCard>

      <GlassCard header={<h3 className="text-section-heading">Change Password</h3>}>
        <form onSubmit={handlePasswordChange} className="space-y-4">
          <GlassInput label="Current Password" type="password" value={pwForm.current_password} onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })} required />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <GlassInput label="New Password" type="password" value={pwForm.new_password} onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })} required />
            <GlassInput label="Confirm New Password" type="password" value={pwForm.new_password_confirm} onChange={(e) => setPwForm({ ...pwForm, new_password_confirm: e.target.value })} required />
          </div>
          <div className="flex justify-end">
            <GlassButton type="submit" variant="secondary" loading={pwSaving}>
              Update Password
            </GlassButton>
          </div>
        </form>
      </GlassCard>
    </div>
  );
}
