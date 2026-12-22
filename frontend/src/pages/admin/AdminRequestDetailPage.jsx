import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Paperclip, Save, Send, Trash2 } from 'lucide-react';
import { adminApi, requestApi } from '../../services/domainServices';
import { useToast } from '../../context/ToastContext';
import { extractApiError, formatDateTime, formatFileSize } from '../../utils/formatters';
import { GlassBadge, GlassButton, GlassCard, GlassInput, GlassLoadingIndicator } from '../../components/glass';
import { REQUEST_PRIORITIES, REQUEST_STATUSES } from '../../utils/constants';

export function AdminRequestDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [req, setReq] = useState(null);
  const [loading, setLoading] = useState(true);
  const [handlers, setHandlers] = useState([]);
  const [handler, setHandler] = useState('');
  useEffect(() => {
    adminApi.listUsers({ role: 'ADMIN', is_active: 'true', page_size: 100 })
      .then(data => setHandlers(data.results || data))
      .catch(() => setHandlers(null));
  }, []);
  const [statusVal, setStatusVal] = useState('PENDING');
  const [priorityVal, setPriorityVal] = useState('NORMAL');
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);
  const [commentBody, setCommentBody] = useState('');

  const load = () => {
    setLoading(true);
    requestApi
      .get(id)
      .then((d) => {
        setReq(d);
        setStatusVal(d.status);
        setHandler(String(d.assigned_to ?? ''));
        setPriorityVal(d.priority);
        setRemarks(d.admin_remarks || '');
      })
      .catch(() => setReq(null))
      .finally(() => setLoading(false));
  };

  useEffect(load, [id]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await requestApi.update(id, {
        status: statusVal,
        ...(handler !== String(req.assigned_to ?? '') ? { assigned_to: handler ? Number(handler) : null } : {}),
        priority: priorityVal,
        admin_remarks: remarks,
        remark: remarks || `Status updated to ${statusVal}.`,
      });
      toast.success('Request updated & student notified.');
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    try {
      await requestApi.addComment(id, commentBody.trim());
      setCommentBody('');
      toast.success('Reply sent to student.');
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Permanently delete this request?')) return;
    try {
      await requestApi.remove(id);
      toast.success('Request deleted.');
      navigate('/admin/requests');
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  if (loading) return <GlassLoadingIndicator label="Loading request..." />;
  if (!req) return <GlassCard>Request not found.</GlassCard>;

  return (
    <div className="space-y-5 max-w-6xl">
      <div className="flex items-center justify-between gap-3">
        <Link to="/admin/requests" className="inline-flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
          <ArrowLeft className="w-4 h-4" /> Back to Queue
        </Link>
        <GlassButton variant="danger" size="sm" onClick={handleDelete}>
          <Trash2 className="w-3.5 h-3.5" /> Delete
        </GlassButton>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <GlassCard>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="font-mono text-xs font-bold glass-subtle px-2.5 py-1 rounded-full">{req.reference_code}</span>
              <GlassBadge status={req.status} />
              <GlassBadge status={req.priority} />
              <GlassBadge status="STUDENT" label={req.category_name} />
            </div>
            <h2 className="text-page-title">{req.subject}</h2>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              Submitted by <strong>{req.student_name}</strong> ({req.student_email}) · {formatDateTime(req.created_at)}
            </p>
            <p className="mt-4 text-sm whitespace-pre-line leading-relaxed">{req.description}</p>

            {req.attachments?.length > 0 && (
              <div className="mt-4 pt-4 border-t flex flex-wrap gap-2" style={{ borderColor: 'var(--glass-border-subtle)' }}>
                {req.attachments.map((att) => (
                  <a key={att.id} href={att.file_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 glass-subtle px-3 py-1.5 rounded-full text-xs font-medium">
                    <Paperclip className="w-3.5 h-3.5" /> {att.original_name} ({formatFileSize(att.file_size)})
                  </a>
                ))}
              </div>
            )}
          </GlassCard>

          <GlassCard header={<h3 className="text-section-heading">Conversation</h3>}>
            <div className="space-y-3 mb-4">
              {(req.comments || []).map((c) => (
                <div key={c.id} className="glass-subtle rounded-2xl p-3.5">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold">{c.author_name}</span>
                      <GlassBadge status={c.author_role} />
                    </div>
                    <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{formatDateTime(c.created_at)}</span>
                  </div>
                  <p className="text-sm whitespace-pre-line">{c.body}</p>
                </div>
              ))}
            </div>
            <form onSubmit={handleComment} className="flex gap-2.5 items-end">
              <GlassInput className="flex-1" placeholder="Reply to student..." value={commentBody} onChange={(e) => setCommentBody(e.target.value)} />
              <GlassButton type="submit"><Send className="w-4 h-4" /> Reply</GlassButton>
            </form>
          </GlassCard>
        </div>

        <div className="space-y-5">
          <GlassCard header={<h3 className="text-section-heading">Workflow Action</h3>}>
            <form onSubmit={handleUpdate} className="space-y-4">
              {handlers ? <GlassInput label="Assigned administrator" type="select" value={handler}
                onChange={e => setHandler(e.target.value)}
                options={[
                  { value: '', label: 'Unassigned' },
                  ...handlers.map(user => ({ value: String(user.id), label: user.full_name || user.username })),
                ]} /> : <p role="alert">Could not load administrators. Reopen this request to retry.</p>}
              <GlassInput
                label="Status"
                type="select"
                value={statusVal}
                onChange={(e) => setStatusVal(e.target.value)}
                options={REQUEST_STATUSES.map((s) => ({ value: s, label: s.replace('_', ' ') }))}
              />
              <GlassInput
                label="Priority"
                type="select"
                value={priorityVal}
                onChange={(e) => setPriorityVal(e.target.value)}
                options={REQUEST_PRIORITIES.map((p) => ({ value: p, label: p }))}
              />
              <GlassInput
                label="Administrator Remark (Notifies Student)"
                type="textarea"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Provide guidance, pickup location, or decision reason..."
              />
              <GlassButton type="submit" loading={saving} className="w-full">
                <Save className="w-4 h-4" /> Save &amp; Notify Student
              </GlassButton>
            </form>
          </GlassCard>

          <GlassCard header={<h3 className="text-section-heading">Status History</h3>}>
            <ol className="space-y-3">
              {(req.status_logs || []).map((log, i) => (
                <li key={log.id || i} className="pl-4 border-l-2" style={{ borderColor: 'var(--accent-primary)' }}>
                  <GlassBadge status={log.to_status} />
                  {log.remark && <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{log.remark}</p>}
                  <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {log.changed_by_name} · {formatDateTime(log.created_at)}
                  </p>
                </li>
              ))}
            </ol>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
