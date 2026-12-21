import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { categoryService, serviceDirectoryApi } from '../../services/domainServices';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../utils/formatters';
import { GlassBadge, GlassButton, GlassInput, GlassModal, GlassSearchBar, GlassTable } from '../../components/glass';

const EMPTY = {
  category: '',
  title: '',
  summary: '',
  description: '',
  eligibility: '',
  required_documents: '',
  office_location: '',
  contact_email: '',
  contact_phone: '',
  availability_hours: '',
  processing_time: '',
  external_url: '',
  is_featured: false,
  is_active: true,
};

export function AdminServicesPage() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    serviceDirectoryApi
      .list({ search: search || undefined, page_size: 100 })
      .then((d) => setRows(Array.isArray(d) ? d : d.results || []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    categoryService.list().then(setCategories).catch(() => {});
  }, []);
  useEffect(load, [search]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY, category: categories[0]?.id ? String(categories[0].id) : '' });
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({ ...EMPTY, ...row, category: String(row.category) });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await serviceDirectoryApi.update(editing.id, form);
        toast.success('Service updated.');
      } else {
        await serviceDirectoryApi.create(form);
        toast.success('Service created.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete service "${row.title}"?`)) return;
    try {
      await serviceDirectoryApi.remove(row.id);
      toast.success('Service deleted.');
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const columns = [
    { key: 'title', label: 'Service', render: (r) => <span className="font-semibold">{r.title}</span> },
    { key: 'category_name', label: 'Category' },
    { key: 'is_active', label: 'Status', render: (r) => <GlassBadge status={r.is_active ? 'ACTIVE' : 'INACTIVE'} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-2">
          <button type="button" onClick={(e) => { e.stopPropagation(); openEdit(r); }} className="p-1.5 rounded-lg glass-subtle hover:opacity-80" aria-label="Edit"><Pencil className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={(e) => { e.stopPropagation(); handleDelete(r); }} className="p-1.5 rounded-lg glass-subtle text-red-500 hover:opacity-80" aria-label="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <GlassSearchBar value={search} onChange={setSearch} placeholder="Search services..." className="w-full sm:w-80" />
        <GlassButton onClick={openCreate}><Plus className="w-4 h-4" /> Add Service</GlassButton>
      </div>

      <GlassTable columns={columns} data={rows} loading={loading} emptyTitle="No services found" />

      <GlassModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Service' : 'Create New Service'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <GlassInput label="Category" type="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} options={categories.map((c) => ({ value: String(c.id), label: c.name }))} required />
          <GlassInput label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <div className="sm:col-span-2">
            <GlassInput label="Summary" value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <GlassInput label="Description" type="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
          </div>
          <GlassInput label="Office Location" value={form.office_location} onChange={(e) => setForm({ ...form, office_location: e.target.value })} />
          <GlassInput label="Availability Hours" value={form.availability_hours} onChange={(e) => setForm({ ...form, availability_hours: e.target.value })} />
          <GlassInput label="Contact Email" value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} />
          <GlassInput label="External URL" value={form.external_url} onChange={(e) => setForm({ ...form, external_url: e.target.value })} />
          <label className="flex items-center gap-2 text-xs font-medium"><input type="checkbox" checked={Boolean(form.is_featured)} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} /> Featured</label>
          <label className="flex items-center gap-2 text-xs font-medium"><input type="checkbox" checked={Boolean(form.is_active)} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> Active</label>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <GlassButton variant="secondary" onClick={() => setModalOpen(false)}>Cancel</GlassButton>
            <GlassButton type="submit" loading={saving}>Save Service</GlassButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
}
