import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { adminApi } from '../../services/domainServices';
import { useToast } from '../../context/ToastContext';
import { extractApiError, formatDate } from '../../utils/formatters';
import { GlassBadge, GlassButton, GlassSearchBar, GlassTable } from '../../components/glass';

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    adminApi
      .listUsers({ search: search || undefined, page_size: 100 })
      .then((d) => setRows(Array.isArray(d) ? d : d.results || []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  };

  useEffect(load, [search]);

  const toggleActive = async (user) => {
    try {
      await adminApi.updateUser(user.id, { is_active: !user.is_active });
      toast.success(`${user.username} ${user.is_active ? 'deactivated' : 'activated'}.`);
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const columns = [
    {
      key: 'username',
      label: 'User',
      render: (r) => (
        <div className="min-w-0">
          <p className="font-semibold truncate">{r.full_name || r.username}</p>
          <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>@{r.username}</p>
        </div>
      ),
    },
    { key: 'email', label: 'Email', render: (r) => <span className="text-xs break-all">{r.email}</span> },
    { key: 'nationality', label: 'Nationality', render: (r) => <span className="whitespace-nowrap">{r.nationality || '—'}</span> },
    { key: 'role', label: 'Role', render: (r) => <GlassBadge status={r.role} /> },
    { key: 'is_active', label: 'Status', render: (r) => <GlassBadge status={r.is_active ? 'ACTIVE' : 'INACTIVE'} /> },
    { key: 'date_joined', label: 'Joined', render: (r) => <span className="whitespace-nowrap text-xs">{formatDate(r.date_joined)}</span> },
    {
      key: 'actions',
      label: 'Action',
      render: (r) =>
        currentUser && r.id === currentUser.id ? (
          <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
            Current user
          </span>
        ) : (
          <GlassButton variant={r.is_active ? 'secondary' : 'success'} size="sm" onClick={() => toggleActive(r)}>
            {r.is_active ? 'Deactivate' : 'Activate'}
          </GlassButton>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <GlassSearchBar value={search} onChange={setSearch} placeholder="Search students, email, nationality..." className="w-full sm:w-96" />
      <GlassTable columns={columns} data={rows} loading={loading} emptyTitle="No users found" />
    </div>
  );
}
