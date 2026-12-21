import { GlassLoadingIndicator } from './GlassLoadingIndicator';

export function GlassTable({
  columns = [],
  data = [],
  loading = false,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  onRowClick,
  keyField = 'id',
}) {
  if (loading) {
    return <GlassLoadingIndicator variant="table" rows={5} />;
  }

  if (!data || data.length === 0) {
    return (
      <div className="glass-surface rounded-[22px] p-10 text-center">
        <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
          {emptyTitle}
        </p>
        <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
          {emptyDescription}
        </p>
      </div>
    );
  }

  return (
    <div className="glass-surface rounded-[22px] overflow-hidden">
      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr
              className="border-b"
              style={{
                borderColor: 'var(--glass-border-subtle)',
                background: 'var(--glass-bg-subtle)',
              }}
            >
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap ${col.className || ''}`}
                  style={{ color: 'var(--text-muted)' }}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr
                key={row[keyField]}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`border-b last:border-b-0 transition-colors ${
                  onRowClick ? 'cursor-pointer' : ''
                }`}
                style={{ borderColor: 'var(--glass-border-subtle)' }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--table-row-hover)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-5 py-3.5 text-sm ${col.cellClassName || ''}`}
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {col.render ? col.render(row) : row[col.key] ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Card List Adaptation (< 768px) */}
      <div className="md:hidden divide-y" style={{ borderColor: 'var(--glass-border-subtle)' }}>
        {data.map((row) => (
          <div
            key={row[keyField]}
            onClick={onRowClick ? () => onRowClick(row) : undefined}
            className={`p-4 space-y-2 ${onRowClick ? 'cursor-pointer active:opacity-80' : ''}`}
          >
            {columns.map((col) => (
              <div key={col.key} className="flex items-start justify-between gap-3 text-xs">
                <span className="font-semibold shrink-0" style={{ color: 'var(--text-muted)' }}>
                  {col.label}
                </span>
                <span className="text-right" style={{ color: 'var(--text-primary)' }}>
                  {col.render ? col.render(row) : row[col.key] ?? '—'}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
