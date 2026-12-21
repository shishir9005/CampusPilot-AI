import { createContext, useCallback, useContext, useState } from 'react';
import { GlassToastStack } from '../components/glass/GlassNotification';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (message, variant = 'info', title = '') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-4), { id, message, variant, title }]);
      setTimeout(() => dismiss(id), 4200);
    },
    [dismiss]
  );

  const toast = {
    success: (msg, title = 'Success') => push(msg, 'success', title),
    error: (msg, title = 'Error') => push(msg, 'danger', title),
    info: (msg, title = 'Notice') => push(msg, 'info', title),
    warning: (msg, title = 'Heads up') => push(msg, 'warning', title),
  };

  return (
    <ToastContext.Provider value={{ toast, push, dismiss }}>
      {children}
      <GlassToastStack toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx.toast;
}
