import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { categoryService, knowledgeBaseApi } from '../../services/domainServices';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../utils/formatters';
import { GlassBadge, GlassButton, GlassInput, GlassModal, GlassSearchBar, GlassTable } from '../../components/glass';

const EMPTY = { category: '', question: '', answer: '', sort_order: 0, is_published: true };

export function AdminFAQsPage() {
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
      .listFaqs({ search: search || undefined, page_size: 100 })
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
        await knowledgeBaseApi.updateFaq(editing.id, form);
        toast.success('FAQ updated.');
      } else {
        await knowledgeBaseApi.createFaq(form);
        toast.success('FAQ created.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm('Delete this FAQ?')) return;
    await knowledgeBaseApi.removeFaq(row.id);
    toast.success('FAQ deleted.');
    load();
  };

  const columns = [
    { key: 'question', label: 'Question', render: (r) => <span className="font-semibold line-clamp-1">{r.question}</span> },
    { key: 'category_name', label: 'Category' },
    { key: 'view_count', label: 'Views' },
    { key: 'is_published', label: 'Status', render: (r) => <GlassBadge status={r.is_published ? 'PUBLISHED' : 'DRAFT'} /> },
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
        <GlassSearchBar value={search} onChange={setSearch} placeholder="Search FAQs..." className="w-full sm:w-80" />
        <GlassButton onClick={() => { setEditing(null); setForm({ ...EMPTY, category: categories[0]?.id ? String(categories[0].id) : '' }); setModalOpen(true); }}>
          <Plus className="w-4 h-4" /> Add FAQ
        </GlassButton>
      </div>
      <GlassTable columns={columns} data={rows} loading={loading} />
      <GlassModal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit FAQ' : 'Create FAQ'}>
        <form onSubmit={handleSave} className="space-y-4">
          <GlassInput label="Category" type="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} options={categories.map((c) => ({ value: String(c.id), label: c.name }))} required />
          <GlassInput label="Question" value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} required />
          <GlassInput label="Answer" type="textarea" value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })} required />
          <label className="flex items-center gap-2 text-xs font-medium"><input type="checkbox" checked={Boolean(form.is_published)} onChange={(e) => setForm({ ...form, is_published: e.target.checked })} /> Published</label>
          <div className="flex justify-end gap-2">
            <GlassButton variant="secondary" onClick={() => setModalOpen(false)}>Cancel</GlassButton>
            <GlassButton type="submit">Save FAQ</GlassButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
}
