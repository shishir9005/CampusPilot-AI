import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, FileText, Megaphone, Users } from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { adminApi, requestApi } from '../../services/domainServices';
import {
  GlassBadge,
  GlassCard,
  GlassLoadingIndicator,
  GlassStatCard,
} from '../../components/glass';
import { formatDate } from '../../utils/formatters';

const COLORS = ['#007AFF', '#0ea5e9', '#10b981', '#f59e0b', '#6366f1', '#ef4444'];

export function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([adminApi.statistics(), requestApi.list({ page_size: 6 })]).then(
      ([sRes, rRes]) => {
        if (sRes.status === 'fulfilled') setStats(sRes.value);
        if (rRes.status === 'fulfilled') setRecent(rRes.value.results || rRes.value || []);
        setLoading(false);
      }
    );
  }, []);

  if (loading) return <GlassLoadingIndicator variant="card" rows={4} />;
  const kpis = stats?.kpis || {};

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassStatCard title="Students" value={kpis.total_students} subtitle={`${kpis.active_students || 0} active`} icon={Users} />
        <GlassStatCard title="Total Requests" value={kpis.total_requests} subtitle={`${kpis.pending_requests || 0} pending`} icon={FileText} accentColor="#f59e0b" />
        <GlassStatCard title="Services" value={kpis.total_services} subtitle={`${kpis.total_categories || 0} categories`} icon={Compass} accentColor="#0ea5e9" />
        <GlassStatCard title="Announcements" value={kpis.total_announcements} subtitle={`${kpis.published_announcements || 0} published`} icon={Megaphone} accentColor="#10b981" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard header={<h3 className="text-section-heading">Requests by Status</h3>}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats?.requests_by_status || []}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={86}
                  paddingAngle={4}
                >
                  {(stats?.requests_by_status || []).map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: 'var(--glass-bg-elevated)',
                    border: '1px solid var(--glass-border)',
                    borderRadius: 14,
                    backdropFilter: 'blur(20px)',
                    color: 'var(--text-primary)',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard header={<h3 className="text-section-heading">Requests by Category</h3>}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.requests_by_category || []} margin={{ left: 36, right: 16, top: 8, bottom: 24 }}>
                <XAxis dataKey="category" tick={{ fontSize: 10 }} interval={0} angle={-15} textAnchor="end" height={56} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    background: 'var(--glass-bg-elevated)',
                    border: '1px solid var(--glass-border)',
                    borderRadius: 14,
                    backdropFilter: 'blur(20px)',
                    color: 'var(--text-primary)',
                  }}
                />
                <Bar dataKey="count" fill="#007AFF" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>

      <GlassCard
        header={
          <div className="flex items-center justify-between">
            <h3 className="text-section-heading">Latest Student Requests</h3>
            <Link to="/admin/requests" className="text-xs font-semibold flex items-center gap-1" style={{ color: 'var(--accent-primary)' }}>
              Open queue <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        }
      >
        <div className="space-y-2.5">
          {recent.length === 0 ? (
            <p className="text-xs text-center py-6" style={{ color: 'var(--text-muted)' }}>No requests yet.</p>
          ) : (
            recent.map((r) => (
              <Link
                key={r.id}
                to={`/admin/requests/${r.id}`}
                className="flex items-center justify-between gap-3 p-3.5 rounded-2xl glass-subtle glass-interactive"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{r.subject}</p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {r.reference_code} · {r.student_name} · {formatDate(r.created_at)}
                  </p>
                </div>
                <GlassBadge status={r.status} />
              </Link>
            ))
          )}
        </div>
      </GlassCard>
    </div>
  );
}
