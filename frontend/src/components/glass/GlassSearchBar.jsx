import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useDebounce } from '../../hooks/useDebounce';

export function GlassSearchBar({
  value = '',
  onChange,
  placeholder = 'Search...',
  className = '',
  delay = 300,
}) {
  const [inner, setInner] = useState(value);
  const debounced = useDebounce(inner, delay);

  useEffect(() => {
    setInner(value);
  }, [value]);

  useEffect(() => {
    if (onChange && debounced !== value) {
      onChange(debounced);
    }
  }, [debounced]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      className={`relative flex items-center rounded-full px-3.5 py-2 glass-subtle ${className}`}
      style={{ background: 'var(--glass-bg-input)' }}
    >
      <Search className="w-4 h-4 shrink-0 mr-2.5" style={{ color: 'var(--text-muted)' }} />
      <input
        type="text"
        value={inner}
        onChange={(e) => setInner(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-transparent text-sm outline-none placeholder:opacity-60"
        style={{ color: 'var(--text-primary)' }}
      />
      {inner && (
        <button
          type="button"
          onClick={() => {
            setInner('');
            if (onChange) onChange('');
          }}
          className="ml-2 p-0.5 rounded-full hover:bg-slate-400/20"
          aria-label="Clear search"
        >
          <X className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
        </button>
      )}
    </div>
  );
}
