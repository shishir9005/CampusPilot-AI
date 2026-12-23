import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  FileCheck2,
  HeartPulse,
  Home,
  Megaphone,
  Monitor,
  Moon,
  Shield,
  Sun,
  Train,
  CreditCard,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { categoryService, announcementApi } from '../../services/domainServices';
import { GlassBadge, GlassButton, GlassCard } from '../../components/glass';
import { formatDate } from '../../utils/formatters';

const HIGHLIGHTS = [
  { icon: Shield, title: 'Visa & Residence Permits', desc: 'Step-by-step renewal checklists and stamped university support letters.' },
  { icon: Home, title: 'Housing & 24h PSB', desc: 'Dormitory assistance and mandatory off-campus police registration guidance.' },
  { icon: CreditCard, title: 'UnionPay & Mobile Pay', desc: 'Open a local bank account and bind Alipay / WeChat Pay seamlessly.' },
  { icon: HeartPulse, title: 'Healthcare & Insurance', desc: 'Campus clinics, Grade-A hospitals, and PingAn claim walkthroughs.' },
  { icon: Train, title: 'Transit & 12306 Rail', desc: 'Metro NFC cards and passport verification for China high-speed rail.' },
  { icon: FileCheck2, title: 'Tracked Requests', desc: 'Submit applications with attachments and follow every status update live.' },
];

export function LandingPage() {
  const { preference, cycleTheme } = useTheme();
  const [categories, setCategories] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const ThemeIcon = preference === 'dark' ? Moon : preference === 'light' ? Sun : Monitor;

  useEffect(() => {
    categoryService.list().then((d) => setCategories(d.slice(0, 10))).catch(() => {});
    announcementApi
      .list({ page_size: 3 })
      .then((d) => setAnnouncements(Array.isArray(d) ? d : d.results || []))
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen px-4 sm:px-6 lg:px-10 py-5 max-w-7xl mx-auto space-y-10">
      {/* Top Floating Nav */}
      <header className="glass-surface rounded-full px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
        <Link to="/" className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <span
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-2xl flex items-center justify-center text-white shadow-sm shrink-0"
            style={{ background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))' }}
          >
            <Compass className="w-4 h-4 sm:w-5 sm:h-5" />
          </span>
          <span className="text-sm sm:text-base font-bold tracking-tight whitespace-nowrap" style={{ color: 'var(--text-primary)' }}>
            CampusPilot
          </span>
        </Link>
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={cycleTheme}
            aria-label="Toggle theme"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full glass-subtle flex items-center justify-center shrink-0"
            style={{ color: 'var(--text-primary)' }}
          >
            <ThemeIcon className="w-4 h-4" />
          </button>
          <Link to="/admin/login" className="hidden sm:inline-block">
            <GlassButton variant="ghost" size="sm" className="whitespace-nowrap">Admin</GlassButton>
          </Link>
          <Link to="/login" className="shrink-0">
            <GlassButton variant="secondary" size="sm" className="whitespace-nowrap !px-3 sm:!px-4">Sign in</GlassButton>
          </Link>
          <Link to="/register" className="hidden sm:inline-block shrink-0">
            <GlassButton size="sm" className="whitespace-nowrap">Get Started</GlassButton>
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="glass-surface rounded-[32px] p-7 sm:p-12 lg:p-16 text-center relative overflow-hidden">
        <div className="inline-flex items-center gap-2 glass-subtle rounded-full px-3.5 py-1 text-xs font-semibold mb-6" style={{ color: 'var(--accent-primary)' }}>
          <span>Service Platform for International Students in China</span>
        </div>
        <h1 className="text-display max-w-4xl mx-auto" style={{ color: 'var(--text-primary)' }}>
          Every essential campus &amp; life service in one calm glass workspace.
        </h1>
        <p className="text-base sm:text-lg max-w-2xl mx-auto mt-5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          Navigate residence permits, 24-hour PSB registration, UnionPay banking, healthcare, transit, and academic requests — with real-time status tracking and verified university guidance.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 mt-8">
          <Link to="/register">
            <GlassButton size="lg">
              Create Student Account <ArrowRight className="w-4 h-4" />
            </GlassButton>
          </Link>
          <Link to="/login">
            <GlassButton variant="secondary" size="lg">
              Student Sign In
            </GlassButton>
          </Link>
          <Link to="/admin/login">
            <GlassButton variant="ghost" size="lg">
              Administrator Portal
            </GlassButton>
          </Link>
        </div>
      </section>

      {/* Highlights Grid */}
      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-page-title" style={{ color: 'var(--text-primary)' }}>
              Essential China Student Services
            </h2>
            <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
              Centralized across 10 curated international student categories.
            </p>
          </div>
          {categories.length > 0 && (
            <GlassBadge status="STUDENT" label={`${categories.length} Categories`} />
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {HIGHLIGHTS.map((h) => {
            const Icon = h.icon;
            return (
              <GlassCard key={h.title} interactive>
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center mb-4"
                  style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {h.title}
                </h3>
                <p className="text-sm mt-1.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {h.desc}
                </p>
              </GlassCard>
            );
          })}
        </div>
      </section>

      {/* Live Announcements Preview */}
      {announcements.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Megaphone className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
            <h2 className="text-page-title" style={{ color: 'var(--text-primary)' }}>
              Latest Campus Notices
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {announcements.map((a) => (
              <GlassCard key={a.id} elevation="subtle">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <GlassBadge status={a.priority} />
                  <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {formatDate(a.publish_at || a.created_at)}
                  </span>
                </div>
                <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {a.title}
                </h3>
                <p className="text-xs mt-1.5 line-clamp-3" style={{ color: 'var(--text-secondary)' }}>
                  {a.summary || a.body}
                </p>
              </GlassCard>
            ))}
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="glass-subtle rounded-[24px] px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs" style={{ color: 'var(--text-muted)' }}>
        <p>© 2026 CampusPilot AI · International Student Service Platform</p>
        <p>Original translucent web design system · React 18 · Django 5 · MySQL 8.0</p>
      </footer>
    </div>
  );
}
