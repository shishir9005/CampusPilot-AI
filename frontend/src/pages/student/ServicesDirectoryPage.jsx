import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, MapPin, Star } from 'lucide-react';
import { categoryService, serviceDirectoryApi } from '../../services/domainServices';
import {
  GlassBadge,
  GlassCard,
  GlassLoadingIndicator,
  GlassSearchBar,
  GlassTabBar,
} from '../../components/glass';
import { EmptyState } from '../../components/common/EmptyState';

export function ServicesDirectoryPage() {
  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [selectedCat, setSelectedCat] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    categoryService.list().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    serviceDirectoryApi
      .list({
        category: selectedCat || undefined,
        search: search || undefined,
        page_size: 50,
      })
      .then((d) => setServices(Array.isArray(d) ? d : d.results || []))
      .catch(() => setServices([]))
      .finally(() => setLoading(false));
  }, [selectedCat, search]);

  const tabItems = [
    { value: '', label: 'All' },
    ...categories.slice(0, 6).map((c) => ({ value: String(c.id), label: c.name.split('&')[0].trim() })),
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <GlassSearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search visa, banking, housing, clinic..."
          className="w-full md:w-96"
        />
        <GlassTabBar tabs={tabItems} activeValue={selectedCat} onChange={setSelectedCat} />
      </div>

      {loading ? (
        <GlassLoadingIndicator variant="card" rows={6} />
      ) : services.length === 0 ? (
        <EmptyState
          title="No matching services"
          description="Try clearing your search or selecting a different category."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {services.map((s) => (
            <Link key={s.id} to={`/student/services/${s.id}`}>
              <GlassCard interactive className="h-full flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <GlassBadge status="STUDENT" label={s.category_name} />
                    {s.is_featured && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-500">
                        <Star className="w-3.5 h-3.5 fill-amber-400" /> Featured
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {s.title}
                  </h3>
                  <p className="text-xs mt-1.5 line-clamp-3 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {s.summary || s.description}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t space-y-1 text-[11px]" style={{ borderColor: 'var(--glass-border-subtle)', color: 'var(--text-muted)' }}>
                  {s.office_location && (
                    <p className="flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 shrink-0" /> {s.office_location}
                    </p>
                  )}
                  {s.availability_hours && (
                    <p className="flex items-center gap-1.5 truncate">
                      <Clock className="w-3.5 h-3.5 shrink-0" /> {s.availability_hours}
                    </p>
                  )}
                </div>
              </GlassCard>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
