import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { categoryService } from '../../services/domainServices';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../utils/formatters';
import { GlassBadge, GlassButton, GlassInput, GlassModal, GlassTable } from '../../components/glass';

const EMPTY = { name: '', description: '', icon: 'compass', sort_order: 0, is_active: true };

export function AdminCategoriesPage() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const load = () => {
    setLoading(true);
    categoryService.list().then(setRows).catch(() => setRows([])).finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await categoryService.update(editing.id, form);
        toast.success('Category updated.');
      } else {
        await categoryService.create(form);
        toast.success('Category created.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete category "${row.name}"?`)) return;
    try {
      await categoryService.remove(row.id);
      toast.success('Category deleted.');
      load();
    } catch (err) {
      toast.error(extractApiError(err, 'Category may still have linked services or requests.'));
    }
  };

  const columns = [
    { key: 'sort_order', label: 'Order' },
    { key: 'name', label: 'Name', render: (r) => <span className="font-semibold">{r.name}</span> },
    { key: 'service_count', label: 'Services' },
    { key: 'is_active', label: 'Status', render: (r) => <GlassBadge status={r.is_active ? 'ACTIVE' : 'INACTIVE'} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex gap-2">
          <button type="button" onClick={() => { setEditing(r); setForm(r); setModalOpen(true); }} className="p-1.5 rounded-lg glass-subtle"><Pencil className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => handleDelete(r)} className="p-1.5 rounded-lg glass-subtle text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <GlassButton onClick={() => { setEditing(null); setForm(EMPTY); setModalOpen(true); }}>
          <Plus className="w-4 h-4" /> Add Category
        </GlassButton>
      </div>
      <GlassTable columns={columns} data={rows} loading={loading} />
      <GlassModal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Category' : 'New Category'}>
        <form onSubmit={handleSave} className="space-y-4">
          <GlassInput label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <GlassInput label="Description" type="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <GlassInput label="Sort Order" type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} />
          <label className="flex items-center gap-2 text-xs font-medium"><input type="checkbox" checked={Boolean(form.is_active)} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> Active</label>
          <div className="flex justify-end gap-2">
            <GlassButton variant="secondary" onClick={() => setModalOpen(false)}>Cancel</GlassButton>
            <GlassButton type="submit">Save</GlassButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
}
