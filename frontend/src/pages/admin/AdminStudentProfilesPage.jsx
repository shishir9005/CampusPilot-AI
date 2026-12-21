import { useCallback, useEffect, useState } from 'react';
import { BellRing, CheckCircle2, Eye, XCircle } from 'lucide-react';
import { studentProfileApi } from '../../services/domainServices';
import { useToast } from '../../context/ToastContext';
import { extractApiError, formatDate } from '../../utils/formatters';
import {
  GlassBadge,
  GlassButton,
  GlassInput,
  GlassModal,
  GlassSearchBar,
  GlassTable,
} from '../../components/glass';
import { SecureAvatar } from '../../components/common/SecureAvatar';

export function AdminStudentProfilesPage() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState('');
  const [nationality, setNationality] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [rejectDoc, setRejectDoc] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    studentProfileApi
      .adminList({ search: search || undefined, nationality: nationality || undefined })
      .then(setRows)
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, [search, nationality]);

  useEffect(load, [load]);

  const openDetail = async (row) => {
    try {
      const detail = await studentProfileApi.adminGet(row.id, true);
      setSelected(detail);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleVerify = async (doc, status, reason = '') => {
    try {
      await studentProfileApi.adminVerifyDocument(doc.id, { status, reason });
      toast.success(`Document marked ${status}.`);
      setRejectDoc(null);
      setRejectReason('');
      if (selected) openDetail({ id: selected.user.id });
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handlePreview = async (doc) => {
    try {
      const blob = await studentProfileApi.fetchProtectedBlob(doc.download_endpoint);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(URL.createObjectURL(blob));
      setPreviewDoc(doc);
    } catch (err) {
      toast.error(extractApiError(err, 'Not authorized to view this document.'));
    }
  };

  const handleReminders = async () => {
    try {
      const res = await studentProfileApi.adminRunReminders();
      toast.success(`Expiration reminders sent: ${res.reminders_sent}`);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const columns = [
    {
      key: 'full_name',
      label: 'Student',
      render: (r) => (
        <div className="flex items-center gap-3">
          <SecureAvatar name={r.full_name} photoEndpoint={r.photo_endpoint} size="sm" />
          <div>
            <p className="font-semibold">{r.full_name}</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{r.student_id || `@${r.username}`}</p>
          </div>
        </div>
      ),
    },
    { key: 'nationality', label: 'Nationality', render: (r) => r.nationality || '—' },
    { key: 'department', label: 'Department', render: (r) => r.department || '—' },
    {
      key: 'completion_percentage',
      label: 'Completion',
      render: (r) => (
        <div className="flex items-center gap-2 min-w-[110px]">
          <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: 'rgba(148,163,184,0.25)' }}>
            <div className="h-full rounded-full" style={{ width: `${r.completion_percentage}%`, background: 'var(--accent-gradient)' }} />
          </div>
          <span className="text-xs font-semibold">{r.completion_percentage}%</span>
        </div>
      ),
    },
    {
      key: 'pending_documents',
      label: 'Docs',
      render: (r) => r.pending_documents > 0 ? <GlassBadge status="PENDING" label={`${r.pending_documents} Pending`} /> : <GlassBadge status="APPROVED" label="Clear" />,
    },
    {
      key: 'actions',
      label: 'Inspect',
      render: (r) => (
        <GlassButton size="sm" variant="secondary" onClick={() => openDetail(r)}>
          View Profile
        </GlassButton>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-3">
          <GlassSearchBar value={search} onChange={setSearch} placeholder="Search name, student ID, email..." className="w-full sm:w-72" />
          <GlassSearchBar value={nationality} onChange={setNationality} placeholder="Filter nationality..." className="w-full sm:w-52" />
        </div>
        <GlassButton variant="secondary" onClick={handleReminders}>
          <BellRing className="w-4 h-4" /> Send Expiration Reminders
        </GlassButton>
      </div>

      <GlassTable columns={columns} data={rows} loading={loading} emptyTitle="No student profiles found" />

      <GlassModal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.personal?.full_legal_name || selected.user.username} — Student Record` : ''}
        subtitle={selected ? `Completion: ${selected.completion?.percentage}% · Sensitive access: ${selected.can_view_sensitive ? 'Authorized' : 'Restricted'}` : ''}
        maxWidth="max-w-4xl"
      >
        {selected && (
          <div className="space-y-5 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="glass-subtle rounded-2xl p-4 space-y-1">
                <h4 className="font-semibold text-sm mb-2">Personal &amp; Academic</h4>
                <p><strong>Email:</strong> {selected.user.email}</p>
                <p><strong>Nationality:</strong> {selected.personal?.nationality || '—'}</p>
                <p><strong>Phone:</strong> {selected.personal?.phone_country_code} {selected.personal?.primary_phone || '—'}</p>
                <p><strong>University ID:</strong> {selected.academic?.university_student_id || '—'}</p>
                <p><strong>Department / Major:</strong> {selected.academic?.department || '—'} / {selected.academic?.major || '—'}</p>
              </div>
              <div className="glass-subtle rounded-2xl p-4 space-y-1">
                <h4 className="font-semibold text-sm mb-2">Passport &amp; Visa</h4>
                <p><strong>Passport #:</strong> {selected.can_view_sensitive ? selected.passport?.passport_number : selected.passport?.passport_number_masked || 'Restricted'}</p>
                <p><strong>Passport Expiry:</strong> {selected.passport?.expiration_date || '—'}</p>
                <p><strong>Visa Category:</strong> {selected.visa?.visa_category || '—'}</p>
                <p><strong>Visa Expiry:</strong> {selected.visa?.visa_expiration_date || '—'}</p>
                <p><strong>Permit Expiry:</strong> {selected.visa?.residence_permit_expiration_date || '—'}</p>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-sm mb-2">Submitted Documents ({selected.documents?.length || 0})</h4>
              {(selected.documents || []).length === 0 ? (
                <p style={{ color: 'var(--text-muted)' }}>No visible documents uploaded yet.</p>
              ) : (
                <div className="space-y-2">
                  {selected.documents.map((doc) => (
                    <div key={doc.id} className="glass-subtle rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold">{doc.category.replace('_', ' ')} — {doc.original_name}</p>
                        <p style={{ color: 'var(--text-muted)' }}>Uploaded {formatDate(doc.uploaded_at)} {doc.expiration_date ? `· Expires ${doc.expiration_date}` : ''}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <GlassBadge status={doc.effective_status === 'VERIFIED' ? 'APPROVED' : doc.effective_status === 'REJECTED' ? 'REJECTED' : 'PENDING'} label={doc.effective_status} />
                        <GlassButton size="sm" variant="ghost" onClick={() => handlePreview(doc)}><Eye className="w-3.5 h-3.5" /></GlassButton>
                        <GlassButton size="sm" variant="success" onClick={() => handleVerify(doc, 'VERIFIED')}><CheckCircle2 className="w-3.5 h-3.5" /> Verify</GlassButton>
                        <GlassButton size="sm" variant="danger" onClick={() => setRejectDoc(doc)}><XCircle className="w-3.5 h-3.5" /> Reject</GlassButton>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </GlassModal>

      <GlassModal open={Boolean(rejectDoc)} onClose={() => setRejectDoc(null)} title="Reject Document">
        <div className="space-y-4">
          <GlassInput label="Rejection Reason (Required)" type="textarea" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} required />
          <div className="flex justify-end gap-2">
            <GlassButton variant="secondary" onClick={() => setRejectDoc(null)}>Cancel</GlassButton>
            <GlassButton variant="danger" onClick={() => handleVerify(rejectDoc, 'REJECTED', rejectReason)}>Confirm Rejection</GlassButton>
          </div>
        </div>
      </GlassModal>

      <GlassModal
        open={Boolean(previewDoc)}
        onClose={() => { if (previewUrl) URL.revokeObjectURL(previewUrl); setPreviewUrl(''); setPreviewDoc(null); }}
        title={previewDoc?.original_name || 'Preview'}
        maxWidth="max-w-3xl"
      >
        {previewDoc && previewUrl && (
          previewDoc.content_type?.includes('pdf') ? (
            <iframe title="Preview" src={previewUrl} className="w-full h-[65vh] rounded-xl" />
          ) : (
            <img src={previewUrl} alt={previewDoc.original_name} className="max-h-[65vh] mx-auto rounded-xl object-contain" />
          )
        )}
      </GlassModal>
    </div>
  );
}
