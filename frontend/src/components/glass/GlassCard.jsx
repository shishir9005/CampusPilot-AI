export function GlassCard({
  children,
  className = '',
  elevation = 'primary',
  interactive = false,
  padding = 'p-5 sm:p-6',
  header,
  footer,
  onClick,
  ...rest
}) {
  const surfaceClass =
    elevation === 'elevated'
      ? 'glass-elevated'
      : elevation === 'subtle'
      ? 'glass-subtle'
      : 'glass-surface';

  return (
    <div
      onClick={onClick}
      className={`${surfaceClass} ${interactive ? 'glass-interactive cursor-pointer' : ''} rounded-[22px] overflow-hidden ${className}`}
      {...rest}
    >
      {header && (
        <div
          className="px-5 py-4 sm:px-6 border-b"
          style={{ borderColor: 'var(--glass-border-subtle)' }}
        >
          {header}
        </div>
      )}
      <div className={padding}>{children}</div>
      {footer && (
        <div
          className="px-5 py-3.5 sm:px-6 border-t"
          style={{ borderColor: 'var(--glass-border-subtle)' }}
        >
          {footer}
        </div>
      )}
    </div>
  );
}
