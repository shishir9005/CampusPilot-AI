import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { announcementApi } from '../../services/domainServices';
import { useToast } from '../../context/ToastContext';
import { extractApiError, formatDate } from '../../utils/formatters';
import { ANNOUNCEMENT_PRIORITIES, ANNOUNCEMENT_STATUSES } from '../../utils/constants';
import { GlassBadge, GlassButton, GlassInput, GlassModal, GlassSearchBar, GlassTable } from '../../components/glass';

const EMPTY = { title: '', summary: '', body: '', priority: 'NORMAL', status: 'DRAFT', is_pinned: false };

export function AdminAnnouncementsPage() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const load = () => {
    setLoading(true);
    announcementApi
      .list({ search: search || undefined, page_size: 100 })
      .then((d) => setRows(Array.isArray(d) ? d : d.results || []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  };

  useEffect(load, [search]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await announcementApi.update(editing.id, form);
        toast.success('Announcement updated.');
      } else {
        await announcementApi.create(form);
        toast.success('Announcement created.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete "${row.title}"?`)) return;
    try {
      await announcementApi.remove(row.id);
      toast.success('Announcement deleted.');
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const columns = [
    { key: 'title', label: 'Title', render: (r) => <span className="font-semibold">{r.title}</span> },
    { key: 'priority', label: 'Priority', render: (r) => <GlassBadge status={r.priority} /> },
    { key: 'status', label: 'Status', render: (r) => <GlassBadge status={r.status} /> },
    { key: 'publish_at', label: 'Date', render: (r) => formatDate(r.publish_at || r.created_at) },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex gap-2">
          <button type="button" onClick={() => { setEditing(r); setForm({ ...EMPTY, ...r }); setModalOpen(true); }} className="p-1.5 rounded-lg glass-subtle"><Pencil className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => handleDelete(r)} className="p-1.5 rounded-lg glass-subtle text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <GlassSearchBar value={search} onChange={setSearch} placeholder="Search announcements..." className="w-full sm:w-80" />
        <GlassButton onClick={() => { setEditing(null); setForm(EMPTY); setModalOpen(true); }}>
          <Plus className="w-4 h-4" /> New Announcement
        </GlassButton>
      </div>
      <GlassTable columns={columns} data={rows} loading={loading} />
      <GlassModal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Announcement' : 'Create Announcement'} maxWidth="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-4">
          <GlassInput label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <GlassInput label="Summary" value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
          <GlassInput label="Body" type="textarea" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} required />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <GlassInput label="Priority" type="select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} options={ANNOUNCEMENT_PRIORITIES.map((p) => ({ value: p, label: p }))} />
            <GlassInput label="Status" type="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} options={ANNOUNCEMENT_STATUSES.map((s) => ({ value: s, label: s }))} />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium"><input type="checkbox" checked={Boolean(form.is_pinned)} onChange={(e) => setForm({ ...form, is_pinned: e.target.checked })} /> Pin to top</label>
          <div className="flex justify-end gap-2">
            <GlassButton variant="secondary" onClick={() => setModalOpen(false)}>Cancel</GlassButton>
            <GlassButton type="submit">Save Announcement</GlassButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
}
