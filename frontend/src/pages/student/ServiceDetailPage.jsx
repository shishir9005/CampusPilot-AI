import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, ExternalLink, FilePlus2, Mail, MapPin, Phone } from 'lucide-react';
import { serviceDirectoryApi } from '../../services/domainServices';
import { GlassBadge, GlassButton, GlassCard, GlassLoadingIndicator } from '../../components/glass';

export function ServiceDetailPage() {
  const { id } = useParams();
  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    serviceDirectoryApi
      .get(id)
      .then(setService)
      .catch(() => setService(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <GlassLoadingIndicator label="Loading service details..." />;
  if (!service) {
    return (
      <GlassCard>
        <p className="text-sm">Service not found.</p>
        <Link to="/student/services" className="inline-block mt-3">
          <GlassButton variant="secondary" size="sm">Back to directory</GlassButton>
        </Link>
      </GlassCard>
    );
  }

  return (
    <div className="space-y-5 max-w-4xl">
      <Link to="/student/services" className="inline-flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
        <ArrowLeft className="w-4 h-4" /> Back to Services Directory
      </Link>

      <GlassCard>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <GlassBadge status="STUDENT" label={service.category_name} />
          <div className="flex flex-wrap gap-2">
            {service.external_url && (
              <a href={service.external_url} target="_blank" rel="noreferrer">
                <GlassButton variant="secondary" size="sm">
                  Official Site <ExternalLink className="w-3.5 h-3.5" />
                </GlassButton>
              </a>
            )}
            <Link to={`/student/requests/new?service=${service.id}&category=${service.category}`}>
              <GlassButton size="sm">
                <FilePlus2 className="w-3.5 h-3.5" /> Request This Service
              </GlassButton>
            </Link>
          </div>
        </div>

        <h2 className="text-page-title" style={{ color: 'var(--text-primary)' }}>
          {service.title}
        </h2>
        {service.summary && (
          <p className="text-sm mt-2" style={{ color: 'var(--text-secondary)' }}>
            {service.summary}
          </p>
        )}

        <div className="mt-6 space-y-5 text-sm leading-relaxed" style={{ color: 'var(--text-primary)' }}>
          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Overview
            </h3>
            <p className="whitespace-pre-line">{service.description}</p>
          </section>

          {service.eligibility && (
            <section className="glass-subtle rounded-2xl p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                Eligibility
              </h3>
              <p className="whitespace-pre-line">{service.eligibility}</p>
            </section>
          )}

          {service.required_documents && (
            <section className="glass-subtle rounded-2xl p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                Required Documents
              </h3>
              <p className="whitespace-pre-line">{service.required_documents}</p>
            </section>
          )}
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <GlassCard elevation="subtle">
          <h3 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--text-muted)' }}>
            Office &amp; Hours
          </h3>
          <div className="space-y-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
            <p className="flex items-center gap-2"><MapPin className="w-4 h-4" /> {service.office_location || 'See International Office'}</p>
            <p className="flex items-center gap-2"><Clock className="w-4 h-4" /> {service.availability_hours || 'Mon–Fri, 09:00–17:00'}</p>
            {service.processing_time && <p>Processing time: <strong>{service.processing_time}</strong></p>}
          </div>
        </GlassCard>
        <GlassCard elevation="subtle">
          <h3 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--text-muted)' }}>
            Contact Information
          </h3>
          <div className="space-y-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
            <p className="flex items-center gap-2"><Mail className="w-4 h-4" /> {service.contact_email || 'support@campus-issp.edu.cn'}</p>
            <p className="flex items-center gap-2"><Phone className="w-4 h-4" /> {service.contact_phone || 'Available on campus'}</p>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
