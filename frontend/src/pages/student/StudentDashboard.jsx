import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BookOpen,
  CalendarClock,
  CheckCheck,
  CheckCircle2,
  Compass,
  Edit3,
  FileCheck2,
  FilePlus2,
  FileText,
  FolderOpen,
  GraduationCap,
  HelpCircle,
  Home,
  Megaphone,
  MessageSquare,
  Shield,
  Upload,
  User,
} from 'lucide-react';
import { notificationApi, studentProfileApi } from '../../services/domainServices';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatRelativeTime } from '../../utils/formatters';
import {
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassLoadingIndicator,
  GlassSearchBar,
  GlassStatCard,
} from '../../components/glass';
import { SecureAvatar } from '../../components/common/SecureAvatar';

const QUICK_ACTIONS = [
  { to: '/student/services', label: 'Browse Services', icon: Compass },
  { to: '/student/requests/new', label: 'New Request', icon: FilePlus2 },
  { to: '/student/requests', label: 'Track Requests', icon: FileText },
  { to: '/student/profile', label: 'Update Profile', icon: User },
  { to: '/student/profile?tab=documents', label: 'Upload Docs', icon: Upload },
  { to: '/student/profile?tab=passport', label: 'Passport & Visa', icon: Shield },
  { to: '/student/announcements', label: 'Announcements', icon: Megaphone },
  { to: '/student/faq', label: 'FAQs', icon: HelpCircle },
  { to: '/student/knowledge-base', label: 'Knowledge Base', icon: BookOpen },
  { to: '/student/notifications', label: 'Alerts', icon: Bell },
];

const IMMIGRATION_BADGE = {
  VERIFIED: { status: 'APPROVED', label: 'Verified' },
  PENDING_VERIFICATION: { status: 'PENDING', label: 'Pending' },
  REJECTED: { status: 'REJECTED', label: 'Rejected' },
  EXPIRED: { status: 'URGENT', label: 'Expired' },
  MISSING: { status: 'NORMAL', label: 'Missing' },
};

export function StudentDashboard() {
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Global search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await studentProfileApi.getDashboard();
      setData(res);
    } catch {
      setError('Could not load dashboard data. Please refresh.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSearch = useCallback(async (q) => {
    setSearchQuery(q);
    if (!q || q.trim().length < 2) {
      setSearchResults(null);
      return;
    }
    try {
      const res = await studentProfileApi.globalSearch(q.trim());
      setSearchResults(res);
    } catch {
      setSearchResults(null);
    }
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await notificationApi.markAllRead();
      toast.success('All notifications marked as read.');
      load();
    } catch {
      toast.error('Failed to update notifications.');
    }
  };

  if (loading) return <GlassLoadingIndicator variant="card" rows={4} />;
  if (error || !data) {
    return (
      <GlassCard>
        <p className="text-sm text-red-500">{error || 'Unable to load dashboard.'}</p>
        <GlassButton size="sm" className="mt-3" onClick={load}>Retry</GlassButton>
      </GlassCard>
    );
  }

  const {
    identity,
    request_stats: reqStats,
    document_stats: docStats,
    notification_stats: notifStats,
    completion,
    international_summary: intl,
    immigration_items: immigrationItems,
    accommodation,
    deadlines,
    recent_requests: recentRequests,
    recent_notifications: recentNotifications,
    recent_announcements: recentAnnouncements,
    featured_services: featuredServices,
  } = data;

  const hasSearchHits =
    searchResults &&
    Object.values(searchResults).some((arr) => Array.isArray(arr) && arr.length > 0);

  return (
    <div className="space-y-6">
      {/* Global Dashboard Search */}
      <div className="relative max-w-2xl">
        <GlassSearchBar
          value={searchQuery}
          onChange={handleSearch}
          placeholder="Search services, your requests, FAQs, guides, or announcements..."
        />
        {searchResults && (
          <div className="absolute left-0 right-0 top-full mt-2 z-40 glass-elevated rounded-[22px] p-3 max-h-80 overflow-y-auto space-y-2 animate-glass-in">
            {!hasSearchHits ? (
              <p className="text-xs text-center py-4" style={{ color: 'var(--text-muted)' }}>
                No results found for &ldquo;{searchQuery}&rdquo;.
              </p>
            ) : (
              Object.entries(searchResults).map(([group, items]) =>
                items.length > 0 ? (
                  <div key={group}>
                    <p className="text-[10px] font-bold uppercase tracking-wider px-2 pb-1" style={{ color: 'var(--text-muted)' }}>
                      {group}
                    </p>
                    {items.map((item) => (
                      <button
                        key={`${group}-${item.id}`}
                        type="button"
                        onClick={() => {
                          setSearchResults(null);
                          setSearchQuery('');
                          navigate(item.url);
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-white/20 dark:hover:bg-white/10 flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-medium truncate">{item.title}</span>
                        <span className="shrink-0 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          {item.subtitle}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : null
              )
            )}
          </div>
        )}
      </div>

      {/* Personalized Student Identity Header */}
      <GlassCard>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <SecureAvatar name={identity.full_name} photoEndpoint={identity.photo_endpoint} size="lg" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-page-title truncate">{identity.full_name}</h2>
                {identity.chinese_name && (
                  <span className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>
                    ({identity.chinese_name})
                  </span>
                )}
                {identity.academic_status && (
                  <GlassBadge status="APPROVED" label={identity.academic_status} />
                )}
              </div>
              <p className="text-xs mt-1 truncate" style={{ color: 'var(--text-secondary)' }}>
                {[
                  identity.student_id ? `ID: ${identity.student_id}` : 'Student ID not provided',
                  identity.nationality || 'Nationality not set',
                  identity.major || identity.department || 'Major not set',
                ].join(' · ')}
              </p>
              <p className="text-[11px] mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                {[
                  identity.university,
                  identity.current_academic_year,
                  identity.current_semester,
                ]
                  .filter(Boolean)
                  .join(' · ') || 'Complete your academic profile to display semester details.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link to="/student/profile">
              <GlassButton variant="secondary" size="sm">
                <User className="w-3.5 h-3.5" /> View Profile
              </GlassButton>
            </Link>
            <Link to="/student/profile?tab=personal">
              <GlassButton size="sm">
                <Edit3 className="w-3.5 h-3.5" /> Edit Profile ({completion.percentage}%)
              </GlassButton>
            </Link>
          </div>
        </div>
      </GlassCard>

      {/* 4 Smart Clickable KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link to="/student/requests">
          <GlassStatCard
            title="Service Requests"
            value={reqStats.total}
            subtitle={`${reqStats.pending} pending · ${reqStats.processing} active · ${reqStats.completed} done`}
            icon={FileText}
          />
        </Link>
        <Link to="/student/notifications">
          <GlassStatCard
            title="Unread Alerts"
            value={notifStats.unread_count}
            subtitle={`${notifStats.important_announcements} important notice(s)`}
            icon={Bell}
            accentColor="#ef4444"
          />
        </Link>
        <Link to="/student/profile">
          <GlassStatCard
            title="Profile Complete"
            value={`${completion.percentage}%`}
            subtitle={`${completion.completed_sections}/${completion.total_sections} sections done`}
            icon={User}
            accentColor="#0ea5e9"
          />
        </Link>
        <Link to="/student/profile?tab=documents">
          <GlassStatCard
            title="Documents"
            value={docStats.total}
            subtitle={`${docStats.verified} verified · ${docStats.pending} pending`}
            icon={FolderOpen}
            accentColor="#10b981"
          />
        </Link>
      </div>

      {/* Quick Action Center */}
      <GlassCard header={<h3 className="text-section-heading">Quick Actions</h3>}>
        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2.5">
          {QUICK_ACTIONS.map((qa) => {
            const Icon = qa.icon;
            return (
              <Link
                key={qa.to}
                to={qa.to}
                className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl glass-subtle glass-interactive text-center"
              >
                <span
                  className="w-9 h-9 rounded-xl flex items-center justify-center"
                  style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span className="text-[11px] font-semibold leading-tight" style={{ color: 'var(--text-primary)' }}>
                  {qa.label}
                </span>
              </Link>
            );
          })}
        </div>
      </GlassCard>

      {/* Immigration & Document Status + Profile Completion Tracker */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <GlassCard
          className="lg:col-span-2"
          header={
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-section-heading flex items-center gap-2">
                <Shield className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
                Immigration &amp; Document Status
              </h3>
              <Link to="/student/profile?tab=documents" className="text-xs font-semibold flex items-center gap-1" style={{ color: 'var(--accent-primary)' }}>
                Document Center <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          }
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
            {immigrationItems.map((item) => {
              const badge = IMMIGRATION_BADGE[item.document_status] || IMMIGRATION_BADGE.MISSING;
              return (
                <Link
                  key={item.category}
                  to={`/student/profile?tab=${item.category === 'PASSPORT' ? 'passport' : 'visa'}`}
                  className="glass-subtle rounded-2xl p-4 glass-interactive flex flex-col justify-between gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold">{item.label}</span>
                    <GlassBadge status={badge.status} label={badge.label} />
                  </div>
                  {item.expiration_date ? (
                    <div>
                      <p className="text-xs font-medium">Exp: {item.expiration_date}</p>
                      <p
                        className="text-[11px] font-semibold mt-0.5"
                        style={{
                          color:
                            item.days_remaining < 0
                              ? 'var(--danger-solid)'
                              : item.days_remaining <= 90
                              ? '#d97706'
                              : 'var(--text-muted)',
                        }}
                      >
                        {item.days_remaining < 0
                          ? `Expired ${Math.abs(item.days_remaining)}d ago`
                          : `${item.days_remaining} days left`}
                      </p>
                    </div>
                  ) : (
                    <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Information not provided
                    </p>
                  )}
                </Link>
              );
            })}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs glass-subtle rounded-2xl p-3.5">
            <div>
              <p className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Passport</p>
              <p className="font-mono font-semibold mt-0.5">{intl.passport_masked || 'Not set'}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Visa Type</p>
              <p className="font-semibold mt-0.5">{intl.visa_category || 'Not set'}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>PSB Address</p>
              <p className="font-semibold mt-0.5 truncate">{intl.address_registration_status || (intl.address_china ? 'On file' : 'Not set')}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Emergency Contacts</p>
              <p className="font-semibold mt-0.5">{intl.emergency_contacts_count} saved</p>
            </div>
          </div>
        </GlassCard>

        {/* Profile Completion Tracker */}
        <GlassCard
          header={
            <div className="flex items-center justify-between">
              <h3 className="text-section-heading">Completion Tracker</h3>
              <span className="text-sm font-bold" style={{ color: 'var(--accent-primary)' }}>{completion.percentage}%</span>
            </div>
          }
        >
          <div className="w-full h-2.5 rounded-full overflow-hidden mb-3" style={{ background: 'rgba(148,163,184,0.22)' }}>
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${completion.percentage}%`, background: 'var(--accent-gradient)' }}
            />
          </div>
          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
            {completion.sections.map((s) => (
              <Link
                key={s.key}
                to={`/student/profile?tab=${s.key === 'present_address' || s.key === 'permanent_address' ? 'addresses' : s.key}`}
                className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl text-xs hover:bg-white/20 dark:hover:bg-white/5"
              >
                <span className="truncate">{s.label}</span>
                {s.complete ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                ) : (
                  <span className="text-[11px] font-semibold text-amber-500 shrink-0">Complete</span>
                )}
              </Link>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* Recent Requests + Upcoming Deadlines */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <GlassCard
          className="lg:col-span-2"
          header={
            <div className="flex items-center justify-between">
              <h3 className="text-section-heading">My Service Requests</h3>
              <Link to="/student/requests" className="text-xs font-semibold flex items-center gap-1" style={{ color: 'var(--accent-primary)' }}>
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          }
        >
          {recentRequests.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No service requests submitted yet.</p>
              <Link to="/student/requests/new" className="inline-block mt-3">
                <GlassButton size="sm"><FilePlus2 className="w-4 h-4" /> Submit Request</GlassButton>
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
                    <p className="text-sm font-semibold truncate">{req.subject}</p>
                    <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                      {req.reference_code} · {req.category_name} · Updated {formatDate(req.updated_at)}
                      {req.assigned_to_name ? ` · Handler: ${req.assigned_to_name}` : ''}
                    </p>
                  </div>
                  <GlassBadge status={req.status} />
                </Link>
              ))}
            </div>
          )}
        </GlassCard>

        <GlassCard
          header={
            <h3 className="text-section-heading flex items-center gap-2">
              <CalendarClock className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
              Upcoming Deadlines
            </h3>
          }
        >
          {deadlines.length === 0 ? (
            <div className="text-center py-6 text-xs" style={{ color: 'var(--text-muted)' }}>
              <p>No expiration dates recorded yet.</p>
              <Link to="/student/profile?tab=passport" className="inline-block mt-2 font-semibold" style={{ color: 'var(--accent-primary)' }}>
                Add passport &amp; visa dates
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {deadlines.map((d) => (
                <Link key={d.id} to={d.link_url} className="block p-3 rounded-2xl glass-subtle glass-interactive">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <GlassBadge status={d.priority} label={d.category} />
                    <span className="text-[11px] font-semibold">{d.date}</span>
                  </div>
                  <p className="text-xs font-semibold">{d.title}</p>
                  <p className="text-[11px] mt-0.5 flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                    {d.days_remaining <= 30 && <AlertTriangle className="w-3 h-3 text-amber-500" />}
                    {d.description}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      {/* Notifications + Announcements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <GlassCard
          header={
            <div className="flex items-center justify-between">
              <h3 className="text-section-heading flex items-center gap-2">
                <Bell className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
                Recent Notifications
              </h3>
              <div className="flex items-center gap-3">
                {notifStats.unread_count > 0 && (
                  <button type="button" onClick={handleMarkAllRead} className="text-[11px] font-semibold flex items-center gap-1" style={{ color: 'var(--accent-primary)' }}>
                    <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                  </button>
                )}
                <Link to="/student/notifications" className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>All</Link>
              </div>
            </div>
          }
        >
          {recentNotifications.length === 0 ? (
            <p className="text-xs text-center py-6" style={{ color: 'var(--text-muted)' }}>You&apos;re all caught up!</p>
          ) : (
            <div className="space-y-2">
              {recentNotifications.map((n) => (
                <Link
                  key={n.id}
                  to={n.link_url || '/student/notifications'}
                  className="block p-3 rounded-2xl glass-subtle glass-interactive"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold truncate">{n.title}</p>
                    <span className="text-[10px] shrink-0" style={{ color: 'var(--text-muted)' }}>{formatRelativeTime(n.created_at)}</span>
                  </div>
                  <p className="text-[11px] mt-0.5 line-clamp-1" style={{ color: 'var(--text-secondary)' }}>{n.message}</p>
                </Link>
              ))}
            </div>
          )}
        </GlassCard>

        <GlassCard
          header={
            <div className="flex items-center justify-between">
              <h3 className="text-section-heading flex items-center gap-2">
                <Megaphone className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
                University Announcements
              </h3>
              <Link to="/student/announcements" className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>All</Link>
            </div>
          }
        >
          {recentAnnouncements.length === 0 ? (
            <p className="text-xs text-center py-6" style={{ color: 'var(--text-muted)' }}>No announcements published.</p>
          ) : (
            <div className="space-y-2">
              {recentAnnouncements.map((a) => (
                <Link key={a.id} to={`/student/announcements/${a.id}`} className="block p-3 rounded-2xl glass-subtle glass-interactive">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <GlassBadge status={a.priority} />
                    <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{formatDate(a.publish_at)}</span>
                  </div>
                  <p className="text-xs font-semibold line-clamp-1">{a.title}</p>
                </Link>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      {/* Academic Info + Housing / Support */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <GlassCard
          header={
            <div className="flex items-center justify-between">
              <h3 className="text-section-heading flex items-center gap-2">
                <GraduationCap className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
                Academic Overview
              </h3>
              <Link to="/student/profile?tab=academic" className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>Edit</Link>
            </div>
          }
        >
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div><span style={{ color: 'var(--text-muted)' }}>University</span><p className="font-semibold mt-0.5">{identity.university || 'Not provided'}</p></div>
            <div><span style={{ color: 'var(--text-muted)' }}>Student ID</span><p className="font-semibold mt-0.5">{identity.student_id || 'Not provided'}</p></div>
            <div><span style={{ color: 'var(--text-muted)' }}>Department</span><p className="font-semibold mt-0.5">{identity.department || 'Not provided'}</p></div>
            <div><span style={{ color: 'var(--text-muted)' }}>Major</span><p className="font-semibold mt-0.5">{identity.major || 'Not provided'}</p></div>
            <div><span style={{ color: 'var(--text-muted)' }}>Degree Level</span><p className="font-semibold mt-0.5">{identity.degree_level || 'Not provided'}</p></div>
            <div><span style={{ color: 'var(--text-muted)' }}>Graduation Year</span><p className="font-semibold mt-0.5">{identity.expected_graduation_year || 'Not provided'}</p></div>
          </div>
        </GlassCard>

        <GlassCard
          header={
            <div className="flex items-center justify-between">
              <h3 className="text-section-heading flex items-center gap-2">
                <Home className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
                Accommodation &amp; Support
              </h3>
              <Link to="/student/profile?tab=accommodation" className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>Update</Link>
            </div>
          }
        >
          <div className="grid grid-cols-2 gap-3 text-xs mb-4">
            <div><span style={{ color: 'var(--text-muted)' }}>Housing Type</span><p className="font-semibold mt-0.5">{accommodation.accommodation_type || 'Not provided'}</p></div>
            <div><span style={{ color: 'var(--text-muted)' }}>Dorm / Apartment</span><p className="font-semibold mt-0.5">{accommodation.dorm_or_apartment_name || 'Not provided'}</p></div>
            <div><span style={{ color: 'var(--text-muted)' }}>Building / Room</span><p className="font-semibold mt-0.5">{[accommodation.building_number, accommodation.room_number].filter(Boolean).join(' · ') || 'Not provided'}</p></div>
            <div><span style={{ color: 'var(--text-muted)' }}>Arrival Date</span><p className="font-semibold mt-0.5">{accommodation.arrival_date || 'Not provided'}</p></div>
          </div>
          <div className="flex flex-wrap gap-2 pt-3 border-t" style={{ borderColor: 'var(--glass-border-subtle)' }}>
            <Link to="/student/requests/new">
              <GlassButton size="sm"><MessageSquare className="w-3.5 h-3.5" /> Contact International Office</GlassButton>
            </Link>
            <Link to="/student/services">
              <GlassButton size="sm" variant="secondary"><FileCheck2 className="w-3.5 h-3.5" /> Browse Services</GlassButton>
            </Link>
          </div>
        </GlassCard>
      </div>

      {/* Featured Services Support Strip */}
      {featuredServices.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-section-heading">International Student Support Services</h3>
            <Link to="/student/services" className="text-xs font-semibold flex items-center gap-1" style={{ color: 'var(--accent-primary)' }}>
              Explore all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {featuredServices.map((s) => (
              <Link key={s.id} to={`/student/services/${s.id}`}>
                <GlassCard interactive className="h-full">
                  <GlassBadge status="STUDENT" label={s.category_name} />
                  <h4 className="text-sm font-semibold mt-2.5 line-clamp-2">{s.title}</h4>
                  <p className="text-xs mt-1 line-clamp-2" style={{ color: 'var(--text-secondary)' }}>{s.summary}</p>
                </GlassCard>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
