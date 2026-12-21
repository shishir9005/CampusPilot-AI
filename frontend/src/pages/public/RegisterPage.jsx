import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../utils/formatters';
import { GlassButton, GlassCard, GlassInput } from '../../components/glass';

export function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: '',
    email: '',
    full_name: '',
    student_id: '',
    nationality: '',
    university: '',
    password: '',
    password_confirm: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.password_confirm) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await register(form);
      toast.success('Account created! Welcome to CampusPilot.');
      navigate('/student/dashboard');
    } catch (err) {
      setError(extractApiError(err, 'Registration failed. Please check your details.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 py-10">
      <div className="w-full max-w-xl space-y-5 animate-glass-in">
        <Link to="/" className="inline-flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
          <ArrowLeft className="w-4 h-4" /> Back to home
        </Link>
        <GlassCard elevation="elevated" padding="p-7 sm:p-8">
          <div className="flex flex-col items-center text-center mb-6">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center text-white mb-3 shadow-sm"
              style={{ background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))' }}
            >
              <UserPlus className="w-6 h-6" />
            </div>
            <h1 className="text-page-title" style={{ color: 'var(--text-primary)' }}>
              Student Registration
            </h1>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              Join the International Student Service Platform.
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-xl px-4 py-2.5 text-xs font-medium text-red-600 dark:text-red-300 bg-red-500/10 border border-red-500/20">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <GlassInput label="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />
            <GlassInput label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            <GlassInput label="Full Name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required />
            <GlassInput label="Student ID (optional)" value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })} />
            <GlassInput label="Nationality" value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })} />
            <GlassInput label="University / College" value={form.university} onChange={(e) => setForm({ ...form, university: e.target.value })} />
            <GlassInput label="Password (min 8 chars)" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            <GlassInput label="Confirm Password" type="password" value={form.password_confirm} onChange={(e) => setForm({ ...form, password_confirm: e.target.value })} required />
            <div className="sm:col-span-2 pt-2">
              <GlassButton type="submit" loading={loading} className="w-full" size="lg">
                Create Student Account
              </GlassButton>
            </div>
          </form>

          <p className="mt-5 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
            Already registered?{' '}
            <Link to="/login" className="font-semibold" style={{ color: 'var(--accent-primary)' }}>
              Sign in here
            </Link>
          </p>
        </GlassCard>
      </div>
    </div>
  );
}
