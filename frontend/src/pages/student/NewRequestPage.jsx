import { useEffect, useState, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Send } from 'lucide-react';
import { categoryService, requestApi, serviceDirectoryApi } from '../../services/domainServices';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../utils/formatters';
import { GlassButton, GlassCard, GlassInput } from '../../components/glass';

export function NewRequestPage({ draft, onCancel }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const locked = useRef(false);
  const [key] = useState(() => crypto.randomUUID());
  const toast = useToast();

  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    category: draft ? String(draft.category) : params.get('category') || '',
    service: params.get('service') || '',
    subject: draft?.subject || '',
    description: draft?.description || '',
    priority: 'NORMAL',
  });

  useEffect(() => {
    categoryService.list().then((d) => {
      setCategories(d);
      if (!form.category && d.length > 0) {
        setForm((prev) => ({ ...prev, category: String(d[0].id) }));
      }
    }).catch(() => {});
    serviceDirectoryApi.list({ page_size: 100 }).then((d) => {
      setServices(Array.isArray(d) ? d : d.results || []);
    }).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (locked.current) return;
    locked.current = true;
    setError('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('category', form.category);
      if (form.service) fd.append('service', form.service);
      fd.append('subject', form.subject.trim());
      fd.append('description', form.description.trim());
      fd.append('priority', form.priority);
      fd.append('idempotency_key', key);
      if (file) fd.append('file', file);

      const created = await requestApi.create(fd);
      toast.success(`Request ${created.reference_code} submitted!`);
      navigate(`/student/requests/${created.id}`);
    } catch (err) {
      locked.current = false;
      setError(extractApiError(err, 'Could not submit request.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-5">
      <GlassCard
        header={
          <div>
            <h2 className="text-section-heading" style={{ color: 'var(--text-primary)' }}>
              {draft ? 'Review your draft' : 'Submit a Service Request'}
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {draft ? 'Add your building, room and issue details. Nothing is sent until you confirm.' : 'All requests are private to your account and tracked with full status history.'}
            </p>
          </div>
        }
      >
        {error && (
          <div className="mb-4 rounded-xl px-4 py-2.5 text-xs font-medium text-red-600 dark:text-red-300 bg-red-500/10 border border-red-500/20">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <GlassInput
              label="Category"
              type="select"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              options={categories.map((c) => ({ value: String(c.id), label: c.name }))}
              required
            />
            <GlassInput
              label="Related Service (Optional)"
              type="select"
              value={form.service}
              onChange={(e) => setForm({ ...form, service: e.target.value })}
              options={[
                { value: '', label: 'None / General Inquiry' },
                ...services.map((s) => ({ value: String(s.id), label: s.title })),
              ]}
            />
          </div>

          <GlassInput
            label="Subject"
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
            placeholder="e.g. Residence Permit Support Letter for Spring Renewal"
            required
          />

          <GlassInput
            label="Detailed Description"
            type="textarea"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Include dates, dorm/building, or relevant details to speed up review..."
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <GlassInput
              label="Priority"
              type="select"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
              options={[
                { value: 'LOW', label: 'Low' },
                { value: 'NORMAL', label: 'Normal' },
                { value: 'HIGH', label: 'High' },
                { value: 'URGENT', label: 'Urgent' },
              ]}
            />
            <GlassInput
              label="Attachment (Optional)"
              type="file"
              selectedFile={file}
              onFileSelect={setFile}
              accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.txt"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t" style={{ borderColor: 'var(--glass-border-subtle)' }}>
            <GlassButton type="button" disabled={submitting} variant="secondary" onClick={onCancel || (() => navigate('/student/requests'))}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" loading={submitting}>
              <Send className="w-4 h-4" /> Confirm &amp; Submit Request
            </GlassButton>
          </div>
        </form>
      </GlassCard>
    </div>
  );
}
