import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Paperclip, Send, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { requestApi } from '../../services/domainServices';
import { extractApiError, formatDateTime, formatFileSize } from '../../utils/formatters';
import { GlassBadge, GlassButton, GlassCard, GlassInput, GlassLoadingIndicator } from '../../components/glass';

export function RequestDetailPage() {
  const { id } = useParams();
  const { isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [req, setReq] = useState(null);
  const [loading, setLoading] = useState(true);
  const [commentBody, setCommentBody] = useState('');
  const [commenting, setCommenting] = useState(false);

  const load = () => {
    setLoading(true);
    requestApi
      .get(id)
      .then(setReq)
      .catch(() => setReq(null))
      .finally(() => setLoading(false));
  };

  useEffect(load, [id]);

  const handleComment = async (e) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    setCommenting(true);
    try {
      await requestApi.addComment(id, commentBody.trim());
      setCommentBody('');
      toast.success('Reply posted.');
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setCommenting(false);
    }
  };

  const [edit, setEdit] = useState(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => setEdit(null), [id]);

  const saveEdit = async (event) => {
    event.preventDefault();
    if (saving || edit.id !== id) return;
    setSaving(true);
    try {
      await requestApi.update(id, { subject: edit.subject.trim(), description: edit.description.trim() });
      setEdit(null);
      toast.success('Request updated.');
      load();
    } catch (error) {
      toast.error(extractApiError(error));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this pending request permanently?')) return;
    try {
      await requestApi.remove(id);
      toast.success('Request deleted.');
      navigate(isAdmin ? '/admin/requests' : '/student/requests');
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  if (loading) return <GlassLoadingIndicator label="Loading request details..." />;
  if (!req) {
    return (
      <GlassCard>
        <p className="text-sm">Request not found or you do not have access.</p>
        <Link to={isAdmin ? '/admin/requests' : '/student/requests'} className="inline-block mt-3">
          <GlassButton variant="secondary" size="sm">Back to requests</GlassButton>
        </Link>
      </GlassCard>
    );
  }

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex items-center justify-between gap-3">
        <Link to={isAdmin ? '/admin/requests' : '/student/requests'} className="inline-flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
          <ArrowLeft className="w-4 h-4" /> Back to Requests
        </Link>
        {(isAdmin || req.status === 'PENDING') && (
          <GlassButton variant="danger" size="sm" onClick={handleDelete}>
            <Trash2 className="w-3.5 h-3.5" /> Delete
          </GlassButton>
        )}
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
            {!isAdmin && req.status === 'PENDING' && (edit?.id === id ? (
              <form onSubmit={saveEdit} className="my-4 space-y-3">
                <GlassInput label="Edit subject" required maxLength={180} value={edit.subject}
                  onChange={e => setEdit({ ...edit, subject: e.target.value })} />
                <GlassInput label="Edit description" type="textarea" required value={edit.description}
                  onChange={e => setEdit({ ...edit, description: e.target.value })} />
                <div className="flex flex-wrap gap-2">
                  <GlassButton type="submit" loading={saving} disabled={!edit.subject.trim() || !edit.description.trim()}>Save changes</GlassButton>
                  <GlassButton type="button" variant="secondary" disabled={saving} onClick={() => setEdit(null)}>Cancel</GlassButton>
                </div>
              </form>
            ) : (
              <GlassButton className="my-3" size="sm" variant="secondary"
                onClick={() => setEdit({ id, subject: req.subject, description: req.description })}>Edit request</GlassButton>
            ))}
            <h2 className="text-page-title" style={{ color: 'var(--text-primary)' }}>
              {req.subject}
            </h2>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              Submitted {formatDateTime(req.created_at)}
              {req.service_title ? ` · Service: ${req.service_title}` : ''}
            </p>
            <div className="mt-5 text-sm leading-relaxed whitespace-pre-line" style={{ color: 'var(--text-primary)' }}>
              {req.description}
            </div>

            {req.admin_remarks && (
              <div className="mt-5 p-4 rounded-2xl glass-subtle border-l-4" style={{ borderLeftColor: 'var(--accent-primary)' }}>
                <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--accent-primary)' }}>
                  Latest Administrator Remark
                </p>
                <p className="text-sm" style={{ color: 'var(--text-primary)' }}>
                  {req.admin_remarks}
                </p>
              </div>
            )}

            {req.attachments?.length > 0 && (
              <div className="mt-5 pt-4 border-t" style={{ borderColor: 'var(--glass-border-subtle)' }}>
                <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
                  Attachments
                </p>
                <div className="flex flex-wrap gap-2">
                  {req.attachments.map((att) => (
                    <a
                      key={att.id}
                      href={att.file_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 glass-subtle px-3 py-1.5 rounded-full text-xs font-medium hover:opacity-80"
                    >
                      <Paperclip className="w-3.5 h-3.5" />
                      <span>{att.original_name}</span>
                      <span style={{ color: 'var(--text-muted)' }}>({formatFileSize(att.file_size)})</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </GlassCard>

          {/* Comments Thread */}
          <GlassCard
            header={<h3 className="text-section-heading">Messages &amp; Replies</h3>}
          >
            <div className="space-y-3 mb-4">
              {(!req.comments || req.comments.length === 0) ? (
                <p className="text-xs py-4 text-center" style={{ color: 'var(--text-muted)' }}>
                  No replies yet. Add a note below if you have extra details.
                </p>
              ) : (
                req.comments.map((c) => (
                  <div key={c.id} className="glass-subtle rounded-2xl p-3.5">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {c.author_name}
                        </span>
                        <GlassBadge status={c.author_role} />
                      </div>
                      <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {formatDateTime(c.created_at)}
                      </span>
                    </div>
                    <p className="text-sm whitespace-pre-line" style={{ color: 'var(--text-secondary)' }}>
                      {c.body}
                    </p>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleComment} className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
              <GlassInput
                className="flex-1"
                placeholder="Write a reply..."
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
              />
              <GlassButton type="submit" loading={commenting}>
                <Send className="w-4 h-4" /> Send
              </GlassButton>
            </form>
          </GlassCard>
        </div>

        {/* Chronological Status Timeline */}
        <GlassCard header={<h3 className="text-section-heading">Status Timeline</h3>} className="h-fit">
          <ol className="space-y-4">
            {(req.status_logs || []).map((log, i) => (
              <li key={log.id || i} className="relative pl-5 border-l-2" style={{ borderColor: 'var(--accent-primary)' }}>
                <span
                  className="absolute -left-[5px] top-1.5 w-2 h-2 rounded-full"
                  style={{ background: 'var(--accent-primary)' }}
                />
                <div className="flex items-center gap-2">
                  <GlassBadge status={log.to_status} />
                </div>
                {log.remark && (
                  <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                    {log.remark}
                  </p>
                )}
                <p className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
                  {log.changed_by_name} · {formatDateTime(log.created_at)}
                </p>
              </li>
            ))}
          </ol>
        </GlassCard>
      </div>
    </div>
  );
}
