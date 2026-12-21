import { useState } from 'react';
import { Eye, EyeOff, UploadCloud, X } from 'lucide-react';
import { formatFileSize } from '../../utils/formatters';

export function GlassInput({
  label,
  type = 'text',
  error,
  helperText,
  options = [],
  className = '',
  inputClassName = '',
  id,
  onFileSelect,
  selectedFile,
  accept,
  ...rest
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const inputId = id || rest.name || label?.toLowerCase().replace(/\s+/g, '-');

  const baseFieldStyle = {
    background: 'var(--glass-bg-input)',
    border: error ? '1px solid var(--danger-solid)' : '1px solid var(--glass-border-subtle)',
    color: 'var(--text-primary)',
  };

  if (type === 'file') {
    return (
      <div className={`space-y-1.5 ${className}`}>
        {label && (
          <label
            htmlFor={inputId}
            className="block text-xs font-semibold tracking-wide"
            style={{ color: 'var(--text-secondary)' }}
          >
            {label}
          </label>
        )}
        <label
          htmlFor={inputId}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const f = e.dataTransfer.files?.[0];
            if (f && onFileSelect) onFileSelect(f);
          }}
          className={`flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-5 cursor-pointer transition-colors ${
            dragOver ? 'border-sky-400 bg-sky-500/10' : ''
          }`}
          style={{
            background: 'var(--glass-bg-input)',
            borderColor: error ? 'var(--danger-solid)' : dragOver ? 'var(--accent-primary)' : 'var(--glass-border-subtle)',
          }}
        >
          <UploadCloud className="w-6 h-6" style={{ color: 'var(--accent-primary)' }} />
          {selectedFile ? (
            <div className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
              <span>{selectedFile.name}</span>
              <span style={{ color: 'var(--text-muted)' }}>({formatFileSize(selectedFile.size)})</span>
              {onFileSelect && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    onFileSelect(null);
                  }}
                  className="p-0.5 rounded-full hover:bg-red-500/20"
                  aria-label="Remove file"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ) : (
            <div className="text-center">
              <p className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
                Click to upload or drag &amp; drop
              </p>
              <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                PDF, PNG, JPG, DOC, DOCX, TXT (max 10 MB)
              </p>
            </div>
          )}
          <input
            id={inputId}
            type="file"
            accept={accept}
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0] || null;
              if (onFileSelect) onFileSelect(f);
            }}
          />
        </label>
        {error && <p className="text-xs text-red-500 font-medium">{error}</p>}
        {helperText && !error && (
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {helperText}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold tracking-wide"
          style={{ color: 'var(--text-secondary)' }}
        >
          {label}
        </label>
      )}
      <div className="relative">
        {type === 'textarea' ? (
          <textarea
            id={inputId}
            style={baseFieldStyle}
            className={`w-full rounded-2xl px-4 py-2.5 text-sm outline-none transition focus:ring-2 focus:ring-sky-400/50 resize-y min-h-[110px] ${inputClassName}`}
            {...rest}
          />
        ) : type === 'select' ? (
          <select
            id={inputId}
            style={baseFieldStyle}
            className={`w-full rounded-xl px-3.5 py-2.5 text-sm outline-none transition focus:ring-2 focus:ring-sky-400/50 ${inputClassName}`}
            {...rest}
          >
            {options.map((opt) => (
              <option key={opt.value} value={opt.value} style={{ color: '#0f172a' }}>
                {opt.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            id={inputId}
            type={type === 'password' && showPassword ? 'text' : type}
            style={baseFieldStyle}
            className={`w-full rounded-xl px-3.5 py-2.5 text-sm outline-none transition focus:ring-2 focus:ring-sky-400/50 ${
              type === 'password' ? 'pr-10' : ''
            } ${inputClassName}`}
            {...rest}
          />
        )}
        {type === 'password' && (
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            style={{ color: 'var(--text-secondary)' }}
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>
      {error && <p className="text-xs text-red-500 font-medium">{error}</p>}
      {helperText && !error && (
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
          {helperText}
        </p>
      )}
    </div>
  );
}
