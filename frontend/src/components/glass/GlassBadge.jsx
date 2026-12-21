import { STATUS_LABELS } from '../../utils/constants';

const VARIANT_STYLES = {
  PENDING: { bg: 'var(--status-pending-bg)', fg: 'var(--status-pending-fg)' },
  DRAFT: { bg: 'var(--status-pending-bg)', fg: 'var(--status-pending-fg)' },
  UNDER_REVIEW: { bg: 'var(--status-review-bg)', fg: 'var(--status-review-fg)' },
  IMPORTANT: { bg: 'var(--status-review-bg)', fg: 'var(--status-review-fg)' },
  APPROVED: { bg: 'var(--status-approved-bg)', fg: 'var(--status-approved-fg)' },
  PUBLISHED: { bg: 'var(--status-approved-bg)', fg: 'var(--status-approved-fg)' },
  REJECTED: { bg: 'var(--status-rejected-bg)', fg: 'var(--status-rejected-fg)' },
  URGENT: { bg: 'var(--status-rejected-bg)', fg: 'var(--status-rejected-fg)' },
  COMPLETED: { bg: 'var(--status-completed-bg)', fg: 'var(--status-completed-fg)' },
  ADMIN: { bg: 'var(--status-completed-bg)', fg: 'var(--status-completed-fg)' },
  STUDENT: { bg: 'var(--accent-soft)', fg: 'var(--accent-primary)' },
  HIGH: { bg: 'var(--status-pending-bg)', fg: 'var(--status-pending-fg)' },
  NORMAL: { bg: 'var(--glass-bg-subtle)', fg: 'var(--text-secondary)' },
  LOW: { bg: 'var(--glass-bg-subtle)', fg: 'var(--text-muted)' },
  ACTIVE: { bg: 'var(--status-approved-bg)', fg: 'var(--status-approved-fg)' },
  INACTIVE: { bg: 'var(--status-rejected-bg)', fg: 'var(--status-rejected-fg)' },
};

export function GlassBadge({ status, label, className = '' }) {
  const key = String(status || '').toUpperCase();
  const tone = VARIANT_STYLES[key] || VARIANT_STYLES.NORMAL;
  return (
    <span
      style={{
        background: tone.bg,
        color: tone.fg,
        border: '1px solid var(--glass-border-subtle)',
      }}
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide whitespace-nowrap ${className}`}
    >
      {label || STATUS_LABELS[key] || status}
    </span>
  );
}
