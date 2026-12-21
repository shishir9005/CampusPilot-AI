import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { categoryService, knowledgeBaseApi } from '../../services/domainServices';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../utils/formatters';
import { ANNOUNCEMENT_STATUSES } from '../../utils/constants';
import { GlassBadge, GlassButton, GlassInput, GlassModal, GlassSearchBar, GlassTable } from '../../components/glass';

const EMPTY = { category: '', title: '', summary: '', body: '', tags: '', status: 'PUBLISHED' };

export function AdminArticlesPage() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const load = () => {
    setLoading(true);
    knowledgeBaseApi
      .listArticles({ search: search || undefined, page_size: 100 })
      .then((d) => setRows(Array.isArray(d) ? d : d.results || []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { categoryService.list().then(setCategories).catch(() => {}); }, []);
  useEffect(load, [search]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await knowledgeBaseApi.updateArticle(editing.id, form);
        toast.success('Article updated.');
      } else {
        await knowledgeBaseApi.createArticle(form);
        toast.success('Article created.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete article "${row.title}"?`)) return;
    await knowledgeBaseApi.removeArticle(row.id);
    toast.success('Article deleted.');
    load();
  };

  const columns = [
    { key: 'title', label: 'Title', render: (r) => <span className="font-semibold">{r.title}</span> },
    { key: 'category_name', label: 'Category' },
    { key: 'view_count', label: 'Views' },
    { key: 'status', label: 'Status', render: (r) => <GlassBadge status={r.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex gap-2">
          <button type="button" onClick={() => { setEditing(r); setForm({ ...EMPTY, ...r, category: String(r.category) }); setModalOpen(true); }} className="p-1.5 rounded-lg glass-subtle"><Pencil className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => handleDelete(r)} className="p-1.5 rounded-lg glass-subtle text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <GlassSearchBar value={search} onChange={setSearch} placeholder="Search articles..." className="w-full sm:w-80" />
        <GlassButton onClick={() => { setEditing(null); setForm({ ...EMPTY, category: categories[0]?.id ? String(categories[0].id) : '' }); setModalOpen(true); }}>
          <Plus className="w-4 h-4" /> New Article
        </GlassButton>
      </div>
      <GlassTable columns={columns} data={rows} loading={loading} />
      <GlassModal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Article' : 'Create Article'} maxWidth="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <GlassInput label="Category" type="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} options={categories.map((c) => ({ value: String(c.id), label: c.name }))} required />
            <GlassInput label="Status" type="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} options={ANNOUNCEMENT_STATUSES.map((s) => ({ value: s, label: s }))} />
          </div>
          <GlassInput label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <GlassInput label="Summary" value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
          <GlassInput label="Body" type="textarea" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} required />
          <GlassInput label="Tags (comma-separated)" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
          <div className="flex justify-end gap-2">
            <GlassButton variant="secondary" onClick={() => setModalOpen(false)}>Cancel</GlassButton>
            <GlassButton type="submit">Save Article</GlassButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
}
