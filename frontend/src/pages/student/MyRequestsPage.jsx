import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FilePlus2 } from 'lucide-react';
import { requestApi } from '../../services/domainServices';
import { GlassBadge, GlassButton, GlassSearchBar, GlassTabBar, GlassTable } from '../../components/glass';
import { formatDate } from '../../utils/formatters';

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'UNDER_REVIEW', label: 'In Review' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'REJECTED', label: 'Rejected' },
];

export function MyRequestsPage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    requestApi
      .list({ status: status || undefined, search: search || undefined, page_size: 50 })
      .then((d) => setRows(Array.isArray(d) ? d : d.results || []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, [status, search]);

  const columns = [
    { key: 'reference_code', label: 'Ref #', render: (r) => <span className="font-mono text-xs font-semibold">{r.reference_code}</span> },
    { key: 'subject', label: 'Subject', render: (r) => <span className="font-medium">{r.subject}</span> },
    { key: 'category_name', label: 'Category' },
    { key: 'priority', label: 'Priority', render: (r) => <GlassBadge status={r.priority} /> },
    { key: 'status', label: 'Status', render: (r) => <GlassBadge status={r.status} /> },
    { key: 'created_at', label: 'Submitted', render: (r) => formatDate(r.created_at) },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <GlassSearchBar value={search} onChange={setSearch} placeholder="Search ref # or subject..." className="w-full sm:w-72" />
          <GlassTabBar tabs={STATUS_TABS} activeValue={status} onChange={setStatus} />
        </div>
        <Link to="/student/requests/new">
          <GlassButton>
            <FilePlus2 className="w-4 h-4" /> New Request
          </GlassButton>
        </Link>
      </div>

      <GlassTable
        columns={columns}
        data={rows}
        loading={loading}
        emptyTitle="No service requests found"
        emptyDescription="Submit a new request whenever you need assistance from the International Office."
        onRowClick={(r) => navigate(`/student/requests/${r.id}`)}
      />
    </div>
  );
}
