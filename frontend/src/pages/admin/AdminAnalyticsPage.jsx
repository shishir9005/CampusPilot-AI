import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { adminApi } from '../../services/domainServices';
import { GlassCard, GlassLoadingIndicator, GlassStatCard } from '../../components/glass';

export function AdminAnalyticsPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.statistics().then(setStats).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <GlassLoadingIndicator variant="card" rows={3} />;
  const kpis = stats?.kpis || {};

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <GlassStatCard title="Active Students" value={kpis.active_students} />
        <GlassStatCard title="Active Services" value={kpis.active_services} />
        <GlassStatCard title="Published FAQs" value={kpis.total_faqs} />
        <GlassStatCard title="KB Articles" value={kpis.total_articles} />
      </div>

      <GlassCard header={<h3 className="text-section-heading">Monthly Request Volume</h3>}>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={stats?.requests_by_month || []}>
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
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
              <Area type="monotone" dataKey="count" stroke="#007AFF" fill="#007AFF" fillOpacity={0.18} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      <GlassCard header={<h3 className="text-section-heading">Requests Distribution by Status</h3>}>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats?.requests_by_status || []}>
              <XAxis dataKey="status" tick={{ fontSize: 11 }} />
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
              <Bar dataKey="count" fill="#0ea5e9" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>
    </div>
  );
}
