import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Pin } from 'lucide-react';
import { announcementApi } from '../../services/domainServices';
import { GlassBadge, GlassCard, GlassLoadingIndicator, GlassSearchBar } from '../../components/glass';
import { EmptyState } from '../../components/common/EmptyState';
import { formatDateTime } from '../../utils/formatters';

export function AnnouncementsPage() {
  const { id } = useParams();
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);
    announcementApi.list({ search: search || undefined, page_size: 40 })
      .then(data => { if (active) setItems(Array.isArray(data) ? data : data.results || []); })
      .catch(() => { if (active) setFailed(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [search, retry]);

  return (
    <div className="space-y-5 max-w-4xl">
      <GlassSearchBar value={search} onChange={setSearch} placeholder="Search campus announcements..." className="w-full sm:w-96" />

      {loading ? (
        <GlassLoadingIndicator variant="card" rows={3} />
      ) : failed ? (
        <div role="alert" className="text-sm">Could not load results. <button className="underline" onClick={() => setRetry(v => v + 1)}>Retry</button></div>
      ) : items.length === 0 ? (
        <EmptyState title="No announcements published" description="Check back later for campus updates." />
      ) : (
        <div className="space-y-4">
          {items.map((a) => {
            const highlighted = id && String(a.id) === String(id);
            return (
            <GlassCard
              key={a.id}
              className={highlighted ? 'ring-2 ring-sky-400' : ''}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2">
                  <GlassBadge status={a.priority} />
                  {a.is_pinned && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold" style={{ color: 'var(--accent-primary)' }}>
                      <Pin className="w-3.5 h-3.5" /> Pinned
                    </span>
                  )}
                </div>
                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {formatDateTime(a.publish_at || a.created_at)}
                </span>
              </div>
              <h3 className="text-section-heading" style={{ color: 'var(--text-primary)' }}>
                {a.title}
              </h3>
              <p className="text-sm mt-2 whitespace-pre-line leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {a.body}
              </p>
              <p className="text-[11px] mt-3" style={{ color: 'var(--text-muted)' }}>
                Posted by {a.author_name || 'International Office'}
              </p>
            </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
