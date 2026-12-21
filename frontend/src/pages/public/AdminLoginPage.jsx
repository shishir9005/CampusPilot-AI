import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../utils/formatters';
import { GlassButton, GlassCard, GlassInput } from '../../components/glass';

export function AdminLoginPage() {
  const { login, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(form);
      if (user.role !== 'ADMIN' && !user.is_staff) {
        await logout();
        setError('This portal is restricted to administrators only.');
        return;
      }
      toast.success('Signed in to Admin Console.');
      navigate('/admin/dashboard');
    } catch (err) {
      setError(extractApiError(err, 'Invalid administrator credentials.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5 animate-glass-in">
        <Link to="/" className="inline-flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
          <ArrowLeft className="w-4 h-4" /> Back to home
        </Link>
        <GlassCard elevation="elevated" padding="p-7 sm:p-8">
          <div className="flex flex-col items-center text-center mb-6">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center text-white mb-3 shadow-sm"
              style={{ background: 'linear-gradient(135deg, #6366f1, #0ea5e9)' }}
            >
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="text-page-title" style={{ color: 'var(--text-primary)' }}>
              Admin Console
            </h1>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              Authorized International Office staff only.
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-xl px-4 py-2.5 text-xs font-medium text-red-600 dark:text-red-300 bg-red-500/10 border border-red-500/20">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <GlassInput
              label="Administrator Username"
              name="username"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder="admin"
              autoComplete="username"
              required
            />
            <GlassInput
              label="Password"
              name="password"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Enter admin password"
              autoComplete="current-password"
              required
            />
            <GlassButton type="submit" loading={loading} className="w-full" size="lg">
              Sign in as Administrator
            </GlassButton>
          </form>

          <p className="mt-5 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
            Are you a student?{' '}
            <Link to="/login" className="font-semibold" style={{ color: 'var(--accent-primary)' }}>
              Student Sign In
            </Link>
          </p>
        </GlassCard>
      </div>
    </div>
  );
}
