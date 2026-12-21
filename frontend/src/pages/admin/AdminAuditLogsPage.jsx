import { useEffect, useState } from 'react';
import { adminApi } from '../../services/domainServices';
import { formatDateTime } from '../../utils/formatters';
import { GlassBadge, GlassSearchBar, GlassTable } from '../../components/glass';

export function AdminAuditLogsPage() {
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    adminApi
      .auditLogs({ search: search || undefined, page_size: 100 })
      .then((d) => setRows(Array.isArray(d) ? d : d.results || []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, [search]);

  const columns = [
    { key: 'created_at', label: 'Timestamp', render: (r) => <span className="text-xs whitespace-nowrap">{formatDateTime(r.created_at)}</span> },
    { key: 'actor_username', label: 'Actor', render: (r) => <span className="font-semibold">{r.actor_username}</span> },
    { key: 'action', label: 'Action', render: (r) => <GlassBadge status="UNDER_REVIEW" label={r.action} /> },
    { key: 'entity_type', label: 'Entity', render: (r) => `${r.entity_type}${r.entity_id ? ` #${r.entity_id}` : ''}` },
    { key: 'description', label: 'Details' },
  ];

  return (
    <div className="space-y-5">
      <GlassSearchBar value={search} onChange={setSearch} placeholder="Filter audit logs..." className="w-full sm:w-96" />
      <GlassTable columns={columns} data={rows} loading={loading} emptyTitle="No audit events recorded yet" />
    </div>
  );
}
