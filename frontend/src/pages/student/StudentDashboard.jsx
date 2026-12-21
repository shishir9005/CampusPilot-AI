import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, Compass, FilePlus2, FileText, Megaphone } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  announcementApi,
  notificationApi,
  requestApi,
  serviceDirectoryApi,
} from '../../services/domainServices';
import {
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassLoadingIndicator,
  GlassStatCard,
} from '../../components/glass';
import { formatDate } from '../../utils/formatters';

export function StudentDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, pending: 0, active: 0, unread: 0 });
  const [recentRequests, setRecentRequests] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [featuredServices, setFeaturedServices] = useState([]);

  useEffect(() => {
    Promise.allSettled([
      requestApi.list({ page_size: 5 }),
      announcementApi.list({ page_size: 4 }),
      serviceDirectoryApi.list({ is_featured: true, page_size: 4 }),
      notificationApi.unreadCount(),
    ]).then(([reqRes, annRes, svcRes, notifRes]) => {
      const reqList = reqRes.status === 'fulfilled' ? reqRes.value.results || reqRes.value || [] : [];
      const total = reqRes.status === 'fulfilled' ? reqRes.value.count ?? reqList.length : 0;
      const pending = reqList.filter((r) => r.status === 'PENDING').length;
      const active = reqList.filter((r) => ['UNDER_REVIEW', 'APPROVED'].includes(r.status)).length;
      setRecentRequests(reqList);
      setAnnouncements(annRes.status === 'fulfilled' ? annRes.value.results || annRes.value || [] : []);
      setFeaturedServices(svcRes.status === 'fulfilled' ? svcRes.value.results || svcRes.value || [] : []);
      setStats({
        total,
        pending,
        active,
        unread: notifRes.status === 'fulfilled' ? notifRes.value.unread_count || 0 : 0,
      });
      setLoading(false);
    });
  }, []);

  if (loading) return <GlassLoadingIndicator variant="card" rows={3} />;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <GlassCard>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent-primary)' }}>
              Welcome back
            </p>
            <h2 className="text-page-title mt-1" style={{ color: 'var(--text-primary)' }}>
              {user?.full_name || user?.username}
            </h2>
            <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
              Track your service requests, browse essential guides, and stay on top of campus deadlines.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link to="/student/requests/new">
              <GlassButton>
                <FilePlus2 className="w-4 h-4" /> Submit Request
              </GlassButton>
            </Link>
            <Link to="/student/services">
              <GlassButton variant="secondary">
                <Compass className="w-4 h-4" /> Browse Services
              </GlassButton>
            </Link>
          </div>
        </div>
      </GlassCard>

      {/* KPI Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassStatCard title="Total Requests" value={stats.total} icon={FileText} subtitle="All submissions" />
        <GlassStatCard title="Pending" value={stats.pending} icon={FilePlus2} accentColor="#f59e0b" subtitle="Awaiting review" />
        <GlassStatCard title="In Progress" value={stats.active} icon={Compass} accentColor="#0ea5e9" subtitle="Under review / approved" />
        <GlassStatCard title="Unread Alerts" value={stats.unread} icon={Bell} accentColor="#ef4444" subtitle="Notifications" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Requests */}
        <GlassCard
          className="lg:col-span-2"
          header={
            <div className="flex items-center justify-between">
              <h3 className="text-section-heading" style={{ color: 'var(--text-primary)' }}>
                Recent Service Requests
              </h3>
              <Link to="/student/requests" className="text-xs font-semibold flex items-center gap-1" style={{ color: 'var(--accent-primary)' }}>
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          }
        >
          {recentRequests.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                You haven&apos;t submitted any service requests yet.
              </p>
              <Link to="/student/requests/new" className="inline-block mt-3">
                <GlassButton size="sm">Create your first request</GlassButton>
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentRequests.map((req) => (
                <Link
                  key={req.id}
                  to={`/student/requests/${req.id}`}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-2xl glass-subtle glass-interactive"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                      {req.subject}
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      {req.reference_code} · {req.category_name} · {formatDate(req.created_at)}
                    </p>
                  </div>
                  <GlassBadge status={req.status} />
                </Link>
              ))}
            </div>
          )}
        </GlassCard>

        {/* Pinned Announcements */}
        <GlassCard
          header={
            <div className="flex items-center justify-between">
              <h3 className="text-section-heading flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                <Megaphone className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
                Notices
              </h3>
              <Link to="/student/announcements" className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>
                All
              </Link>
            </div>
          }
        >
          <div className="space-y-3">
            {announcements.length === 0 ? (
              <p className="text-xs py-6 text-center" style={{ color: 'var(--text-muted)' }}>
                No announcements yet.
              </p>
            ) : (
              announcements.map((a) => (
                <Link
                  key={a.id}
                  to={`/student/announcements/${a.id}`}
                  className="block p-3 rounded-2xl glass-subtle glass-interactive"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <GlassBadge status={a.priority} />
                    <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {formatDate(a.publish_at || a.created_at)}
                    </span>
                  </div>
                  <p className="text-xs font-semibold line-clamp-2" style={{ color: 'var(--text-primary)' }}>
                    {a.title}
                  </p>
                </Link>
              ))
            )}
          </div>
        </GlassCard>
      </div>

      {/* Featured Services */}
      {featuredServices.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-section-heading" style={{ color: 'var(--text-primary)' }}>
              Featured Student Services
            </h3>
            <Link to="/student/services" className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>
              Explore directory
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {featuredServices.map((s) => (
              <Link key={s.id} to={`/student/services/${s.id}`}>
                <GlassCard interactive className="h-full">
                  <GlassBadge status="STUDENT" label={s.category_name} />
                  <h4 className="text-sm font-semibold mt-3 line-clamp-2" style={{ color: 'var(--text-primary)' }}>
                    {s.title}
                  </h4>
                  <p className="text-xs mt-1.5 line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                    {s.summary || s.description}
                  </p>
                </GlassCard>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
