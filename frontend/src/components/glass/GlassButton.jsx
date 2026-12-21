import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'text-white shadow-sm hover:brightness-105',
  secondary:
    'glass-subtle hover:opacity-95',
  ghost:
    'bg-transparent hover:bg-white/20 dark:hover:bg-white/10',
  danger:
    'text-white shadow-sm hover:brightness-105',
  success:
    'text-white shadow-sm hover:brightness-105',
};

const SIZES = {
  sm: 'px-3.5 py-1.5 text-xs rounded-full gap-1.5',
  md: 'px-4.5 py-2.5 text-sm rounded-full gap-2 px-5',
  lg: 'px-6 py-3 text-sm font-semibold rounded-full gap-2',
};

export function GlassButton({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...rest
}) {
  const inlineStyle =
    variant === 'primary'
      ? { background: 'var(--accent-primary)', border: '1px solid rgba(255,255,255,0.28)' }
      : variant === 'danger'
      ? { background: 'var(--danger-solid)', border: '1px solid rgba(255,255,255,0.22)' }
      : variant === 'success'
      ? { background: 'var(--success-solid)', border: '1px solid rgba(255,255,255,0.22)' }
      : { color: 'var(--text-primary)' };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      style={inlineStyle}
      className={`inline-flex items-center justify-center font-medium transition-all duration-150 active:scale-[0.97] disabled:opacity-55 disabled:pointer-events-none select-none ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
}
