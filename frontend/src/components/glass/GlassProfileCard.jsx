import { getInitials } from '../../utils/formatters';
import { GlassBadge } from './GlassBadge';

export function GlassProfileCard({ user, className = '' }) {
  if (!user) return null;
  const displayName = user.full_name || user.username;
  return (
    <div className={`glass-surface rounded-[22px] p-5 flex items-center gap-4 ${className}`}>
      <div
        className="w-14 h-14 rounded-2xl flex items-center justify-center text-lg font-bold text-white shrink-0 shadow-sm"
        style={{
          background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
        }}
      >
        {getInitials(displayName)}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <h3 className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
            {displayName}
          </h3>
          <GlassBadge status={user.role} />
          <GlassBadge status={user.is_active ? 'ACTIVE' : 'INACTIVE'} />
        </div>
        <p className="text-xs truncate mt-0.5" style={{ color: 'var(--text-secondary)' }}>
          {user.email}
        </p>
        {(user.university || user.nationality) && (
          <p className="text-[11px] truncate mt-1" style={{ color: 'var(--text-muted)' }}>
            {[user.university, user.nationality].filter(Boolean).join(' · ')}
          </p>
        )}
      </div>
    </div>
  );
}
