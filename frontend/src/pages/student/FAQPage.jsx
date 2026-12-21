import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { categoryService, knowledgeBaseApi } from '../../services/domainServices';
import { GlassBadge, GlassCard, GlassLoadingIndicator, GlassSearchBar, GlassTabBar } from '../../components/glass';
import { EmptyState } from '../../components/common/EmptyState';

export function FAQPage() {
  const [faqs, setFaqs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [cat, setCat] = useState('');
  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    categoryService.list().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    knowledgeBaseApi
      .listFaqs({ category: cat || undefined, search: search || undefined, page_size: 50 })
      .then((d) => setFaqs(Array.isArray(d) ? d : d.results || []))
      .catch(() => setFaqs([]))
      .finally(() => setLoading(false));
  }, [cat, search]);

  const tabs = [
    { value: '', label: 'All Topics' },
    ...categories.slice(0, 6).map((c) => ({ value: String(c.id), label: c.name.split('&')[0].trim() })),
  ];

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex flex-col md:flex-row gap-4 md:items-center justify-between">
        <GlassSearchBar value={search} onChange={setSearch} placeholder="Search FAQs..." className="w-full md:w-80" />
        <GlassTabBar tabs={tabs} activeValue={cat} onChange={setCat} />
      </div>

      {loading ? (
        <GlassLoadingIndicator variant="table" rows={5} />
      ) : faqs.length === 0 ? (
        <EmptyState title="No FAQs matched" description="Try a different keyword or topic." />
      ) : (
        <div className="space-y-3">
          {faqs.map((f) => {
            const expanded = openId === f.id;
            return (
              <GlassCard key={f.id} padding="p-0">
                <button
                  type="button"
                  onClick={() => setOpenId(expanded ? null : f.id)}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <div>
                    <GlassBadge status="STUDENT" label={f.category_name} className="mb-1.5" />
                    <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {f.question}
                    </p>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`}
                    style={{ color: 'var(--text-muted)' }}
                  />
                </button>
                {expanded && (
                  <div className="px-5 pb-4 pt-1 text-sm leading-relaxed border-t" style={{ borderColor: 'var(--glass-border-subtle)', color: 'var(--text-secondary)' }}>
                    {f.answer}
                  </div>
                )}
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
