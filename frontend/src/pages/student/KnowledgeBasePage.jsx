import { useEffect, useState } from 'react';
import { Eye } from 'lucide-react';
import { knowledgeBaseApi } from '../../services/domainServices';
import { GlassBadge, GlassCard, GlassLoadingIndicator, GlassModal, GlassSearchBar } from '../../components/glass';
import { EmptyState } from '../../components/common/EmptyState';
import { formatDate } from '../../utils/formatters';

export function KnowledgeBasePage() {
  const [articles, setArticles] = useState([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    knowledgeBaseApi
      .listArticles({ search: search || undefined, page_size: 40 })
      .then((d) => setArticles(Array.isArray(d) ? d : d.results || []))
      .catch(() => setArticles([]))
      .finally(() => setLoading(false));
  }, [search]);

  const openArticle = async (article) => {
    try {
      const full = await knowledgeBaseApi.getArticle(article.id);
      setSelected(full);
    } catch {
      setSelected(article);
    }
  };

  return (
    <div className="space-y-5">
      <GlassSearchBar value={search} onChange={setSearch} placeholder="Search guides & checklists..." className="w-full md:w-96" />

      {loading ? (
        <GlassLoadingIndicator variant="card" rows={3} />
      ) : articles.length === 0 ? (
        <EmptyState title="No guides found" description="Try another search query." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {articles.map((art) => (
            <GlassCard key={art.id} interactive onClick={() => openArticle(art)}>
              <div className="flex items-center justify-between gap-2 mb-3">
                <GlassBadge status="STUDENT" label={art.category_name} />
                <span className="inline-flex items-center gap-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  <Eye className="w-3.5 h-3.5" /> {art.view_count}
                </span>
              </div>
              <h3 className="text-base font-semibold line-clamp-2" style={{ color: 'var(--text-primary)' }}>
                {art.title}
              </h3>
              <p className="text-xs mt-1.5 line-clamp-3" style={{ color: 'var(--text-secondary)' }}>
                {art.summary || art.body}
              </p>
              <p className="text-[11px] mt-3" style={{ color: 'var(--text-muted)' }}>
                Updated {formatDate(art.updated_at || art.created_at)}
              </p>
            </GlassCard>
          ))}
        </div>
      )}

      <GlassModal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title || ''}
        subtitle={selected ? `${selected.category_name} · ${selected.view_count} views` : ''}
        maxWidth="max-w-2xl"
      >
        <div className="text-sm whitespace-pre-line leading-relaxed" style={{ color: 'var(--text-primary)' }}>
          {selected?.body}
        </div>
      </GlassModal>
    </div>
  );
}
