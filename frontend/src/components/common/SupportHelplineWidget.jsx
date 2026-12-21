import { useCallback, useEffect, useRef, useState } from 'react';
import { Clock, Headphones, Loader2, Minus, Send, X } from 'lucide-react';
import { supportChatApi } from '../../services/domainServices';
import { useToast } from '../../context/ToastContext';
import { extractApiError, formatRelativeTime } from '../../utils/formatters';

export function SupportHelplineWidget() {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  const fetchUnread = useCallback(async () => {
    try {
      const res = await supportChatApi.unreadCount();
      setUnreadCount(res.unread_count || 0);
    } catch {
      // ignore transient errors
    }
  }, []);

  const fetchMessages = useCallback(async (markRead = true) => {
    setLoading(true);
    try {
      const res = await supportChatApi.getMessages(markRead);
      setMessages(res.messages || []);
      setUnreadCount(markRead ? 0 : res.unread_count || 0);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      fetchMessages(true);
      const id = setInterval(() => fetchMessages(true), 15000);
      return () => clearInterval(id);
    }
    fetchUnread();
    const id = setInterval(fetchUnread, 45000);
    return () => clearInterval(id);
  }, [open, fetchMessages, fetchUnread]);

  useEffect(() => {
    if (open && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, messages.length]);

  const handleSend = async (e) => {
    e?.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      const created = await supportChatApi.sendMessage(text);
      setMessages((prev) => [...prev, created]);
      setDraft('');
    } catch (err) {
      toast.error(extractApiError(err, 'Could not send message.'));
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open Instant Support chat"
        className="fixed bottom-24 md:bottom-6 right-4 md:right-6 z-50 flex items-center gap-2.5 pl-4 pr-5 h-14 rounded-full text-white shadow-xl transition-transform duration-150 hover:scale-105 active:scale-95"
        style={{
          background: 'var(--accent-gradient)',
          border: '1px solid rgba(255,255,255,0.42)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45), var(--accent-glow), 0 16px 32px -10px rgba(0,0,0,0.35)',
        }}
      >
        <Headphones className="w-5 h-5" />
        <span className="text-sm font-semibold hidden sm:inline">Instant Support</span>
        {unreadCount > 0 && (
          <span
            className="absolute -top-1 -right-1 min-w-[20px] h-[20px] px-1 rounded-full text-[11px] font-bold text-white flex items-center justify-center shadow"
            style={{ background: 'var(--danger-solid)' }}
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-label="Instant Support Chat"
      className="fixed bottom-24 md:bottom-6 right-4 md:right-6 z-50 w-[min(370px,calc(100vw-32px))] h-[min(500px,calc(100vh-140px))] glass-elevated rounded-[26px] flex flex-col overflow-hidden animate-glass-in"
    >
      {/* Header */}
      <div
        className="shrink-0 px-4 py-3.5 flex items-center justify-between gap-3 border-b"
        style={{
          borderColor: 'var(--glass-border-subtle)',
          background: 'var(--accent-gradient)',
          color: '#ffffff',
        }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
            <Headphones className="w-4.5 h-4.5 w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold leading-tight">Instant Support</p>
            <p className="text-[11px] text-white/85 flex items-center gap-1.5 mt-0.5">
              <span className="w-2 h-2 rounded-full bg-emerald-300 inline-block" />
              International Office Helpline
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1.5 rounded-full hover:bg-white/20 transition"
            aria-label="Minimize support chat"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1.5 rounded-full hover:bg-white/20 transition"
            aria-label="Close support chat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 7-day Disappearing Messages Banner */}
      <div
        className="shrink-0 px-4 py-2 text-[11px] flex items-center gap-2 border-b"
        style={{
          borderColor: 'var(--glass-border-subtle)',
          background: 'var(--glass-bg-subtle)',
          color: 'var(--text-secondary)',
        }}
      >
        <Clock className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
        <span>Messages automatically disappear after 7 days.</span>
      </div>

      {/* Scrollable Message List */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-3">
        {loading && messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-5 h-5 animate-spin" style={{ color: 'var(--accent-primary)' }} />
          </div>
        ) : messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4 gap-2">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
            >
              <Headphones className="w-5 h-5" />
            </div>
            <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
              Need help right away?
            </p>
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Send a message below and an International Office staff member will reply shortly.
            </p>
          </div>
        ) : (
          messages.map((m) => {
            const mine = !m.is_from_staff;
            return (
              <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                <div
                  className="max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap break-words shadow-sm"
                  style={
                    mine
                      ? {
                          background: 'var(--accent-gradient)',
                          color: '#ffffff',
                          borderBottomRightRadius: '6px',
                        }
                      : {
                          background: 'var(--glass-bg-subtle)',
                          color: 'var(--text-primary)',
                          border: '1px solid var(--glass-border-subtle)',
                          borderBottomLeftRadius: '6px',
                        }
                  }
                >
                  {!mine && (
                    <p className="text-[10px] font-bold mb-0.5" style={{ color: 'var(--accent-primary)' }}>
                      {m.sender_name || 'Support'}
                    </p>
                  )}
                  {m.body}
                </div>
                <span className="text-[10px] mt-1 px-1" style={{ color: 'var(--text-muted)' }}>
                  {formatRelativeTime(m.created_at)}
                </span>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Pinned Input Bar */}
      <form
        onSubmit={handleSend}
        className="shrink-0 p-3 border-t flex items-center gap-2"
        style={{ borderColor: 'var(--glass-border-subtle)', background: 'var(--glass-bg-subtle)' }}
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type your message..."
          maxLength={2000}
          disabled={sending}
          className="flex-1 min-w-0 rounded-full px-3.5 py-2 text-xs outline-none focus:ring-2 focus:ring-sky-400/50"
          style={{
            background: 'var(--glass-bg-input)',
            border: '1px solid var(--glass-border-subtle)',
            color: 'var(--text-primary)',
          }}
        />
        <button
          type="submit"
          disabled={!draft.trim() || sending}
          aria-label="Send message"
          className="w-9 h-9 rounded-full flex items-center justify-center text-white shrink-0 transition active:scale-95 disabled:opacity-50"
          style={{
            background: 'var(--accent-gradient)',
            boxShadow: 'var(--accent-glow)',
          }}
        >
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </button>
      </form>
    </div>
  );
}
