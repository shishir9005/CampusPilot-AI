import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Compass, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../utils/formatters';
import { GlassButton, GlassCard, GlassInput } from '../../components/glass';

export function LoginPage() {
  const { login } = useAuth();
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
      toast.success(`Welcome back, ${user.full_name || user.username}!`);
      if (user.role === 'ADMIN' || user.is_staff) {
        navigate('/admin/dashboard');
      } else {
        navigate('/student/dashboard');
      }
    } catch (err) {
      setError(extractApiError(err, 'Invalid username or password.'));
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
              style={{ background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))' }}
            >
              <Compass className="w-6 h-6" />
            </div>
            <h1 className="text-page-title" style={{ color: 'var(--text-primary)' }}>
              Student Sign In
            </h1>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              Access services, track requests, and stay updated.
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-xl px-4 py-2.5 text-xs font-medium text-red-600 dark:text-red-300 bg-red-500/10 border border-red-500/20">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <GlassInput
              label="Username"
              name="username"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder="e.g. student_demo"
              autoComplete="username"
              required
            />
            <GlassInput
              label="Password"
              name="password"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />
            <GlassButton type="submit" loading={loading} className="w-full" size="lg">
              Sign in to Student Portal
            </GlassButton>
          </form>

          <div className="mt-5 pt-4 border-t text-center space-y-2 text-xs" style={{ borderColor: 'var(--glass-border-subtle)', color: 'var(--text-muted)' }}>
            <p>
              New student?{' '}
              <Link to="/register" className="font-semibold" style={{ color: 'var(--accent-primary)' }}>
                Create an account
              </Link>
            </p>
            <p>
              <Link to="/admin/login" className="inline-flex items-center gap-1 font-medium hover:underline">
                <ShieldCheck className="w-3.5 h-3.5" /> Administrator sign in
              </Link>
            </p>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
