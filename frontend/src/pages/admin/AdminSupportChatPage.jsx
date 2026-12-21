import { useCallback, useEffect, useRef, useState } from 'react';
import { Clock, Headphones, Loader2, Send } from 'lucide-react';
import { supportChatApi } from '../../services/domainServices';
import { useToast } from '../../context/ToastContext';
import { extractApiError, formatRelativeTime } from '../../utils/formatters';
import { GlassBadge, GlassCard, GlassLoadingIndicator } from '../../components/glass';

export function AdminSupportChatPage() {
  const toast = useToast();
  const [threads, setThreads] = useState([]);
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [activeStudent, setActiveStudent] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  const loadThreads = useCallback(async () => {
    try {
      const data = await supportChatApi.adminThreads();
      setThreads(Array.isArray(data) ? data : []);
    } catch {
      setThreads([]);
    } finally {
      setLoadingThreads(false);
    }
  }, []);

  const loadThread = useCallback(async (studentId) => {
    setLoadingMsgs(true);
    try {
      const data = await supportChatApi.adminGetThread(studentId);
      setActiveStudent(data.student);
      setMessages(data.messages || []);
      setThreads((prev) =>
        prev.map((t) => (t.student_id === studentId ? { ...t, unread_count: 0 } : t))
      );
    } catch (err) {
      toast.error(extractApiError(err, 'Could not load conversation.'));
    } finally {
      setLoadingMsgs(false);
    }
  }, [toast]);

  useEffect(() => {
    loadThreads();
    const id = setInterval(loadThreads, 15000);
    return () => clearInterval(id);
  }, [loadThreads]);

  useEffect(() => {
    if (bottomRef.current) bottomRef.current.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleReply = async (e) => {
    e.preventDefault();
    if (!activeStudent || !reply.trim() || sending) return;
    setSending(true);
    try {
      const msg = await supportChatApi.adminReply(activeStudent.id, reply.trim());
      setMessages((prev) => [...prev, msg]);
      setReply('');
      loadThreads();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to send reply.'));
    } finally {
      setSending(false);
    }
  };

  if (loadingThreads) return <GlassLoadingIndicator label="Loading support conversations..." />;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 min-h-[540px]">
      {/* Threads List */}
      <GlassCard
        padding="p-3"
        header={
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-section-heading flex items-center gap-2">
              <Headphones className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
              Active Threads
            </h3>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>7-day retention</span>
          </div>
        }
      >
        {threads.length === 0 ? (
          <p className="text-xs text-center py-10" style={{ color: 'var(--text-muted)' }}>
            No active Instant Support messages.
          </p>
        ) : (
          <div className="space-y-2 max-h-[460px] overflow-y-auto overscroll-contain">
            {threads.map((t) => {
              const selected = activeStudent?.id === t.student_id;
              return (
                <button
                  key={t.student_id}
                  type="button"
                  onClick={() => loadThread(t.student_id)}
                  className={`w-full text-left p-3 rounded-2xl transition flex items-center justify-between gap-2 ${
                    selected ? 'glass-active-pill' : 'glass-subtle hover:opacity-90'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">
                      {t.student__full_name || t.student__username}
                    </p>
                    <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                      {t.student__email}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {t.unread_count > 0 && (
                      <GlassBadge status="URGENT" label={`${t.unread_count} new`} />
                    )}
                    <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                      {formatRelativeTime(t.last_message_at)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </GlassCard>

      {/* Active Conversation */}
      <GlassCard
        className="lg:col-span-2 flex flex-col"
        padding="p-0"
        header={
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-section-heading">
                {activeStudent
                  ? activeStudent.full_name || activeStudent.username
                  : 'Select a student conversation'}
              </h3>
              <p className="text-[11px] flex items-center gap-1 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                <Clock className="w-3 h-3" /> Messages automatically disappear after 7 days.
              </p>
            </div>
          </div>
        }
      >
        <div className="flex flex-col h-[460px]">
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-3">
            {!activeStudent ? (
              <p className="text-xs text-center py-16" style={{ color: 'var(--text-muted)' }}>
                Choose a student thread on the left to view messages and reply.
              </p>
            ) : loadingMsgs ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-5 h-5 animate-spin" style={{ color: 'var(--accent-primary)' }} />
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className={`flex flex-col ${m.is_from_staff ? 'items-end' : 'items-start'}`}>
                  <div
                    className="max-w-[78%] px-4 py-2.5 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap break-words"
                    style={
                      m.is_from_staff
                        ? { background: 'var(--accent-gradient)', color: '#ffffff', borderBottomRightRadius: 6 }
                        : { background: 'var(--glass-bg-subtle)', border: '1px solid var(--glass-border-subtle)', borderBottomLeftRadius: 6 }
                    }
                  >
                    {!m.is_from_staff && (
                      <p className="text-[10px] font-bold mb-0.5" style={{ color: 'var(--accent-primary)' }}>
                        {m.sender_name}
                      </p>
                    )}
                    {m.body}
                  </div>
                  <span className="text-[10px] mt-1 px-1" style={{ color: 'var(--text-muted)' }}>
                    {formatRelativeTime(m.created_at)}
                  </span>
                </div>
              ))
            )}
            <div ref={bottomRef} />
          </div>

          {activeStudent && (
            <form
              onSubmit={handleReply}
              className="shrink-0 p-3.5 border-t flex items-center gap-2.5"
              style={{ borderColor: 'var(--glass-border-subtle)', background: 'var(--glass-bg-subtle)' }}
            >
              <input
                type="text"
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Write a reply to the student..."
                disabled={sending}
                className="flex-1 min-w-0 rounded-full px-4 py-2 text-xs outline-none focus:ring-2 focus:ring-sky-400/50"
                style={{
                  background: 'var(--glass-bg-input)',
                  border: '1px solid var(--glass-border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
              <button
                type="submit"
                disabled={!reply.trim() || sending}
                className="px-4 h-9 rounded-full text-xs font-semibold text-white flex items-center gap-1.5 disabled:opacity-50"
                style={{ background: 'var(--accent-gradient)', boxShadow: 'var(--accent-glow)' }}
              >
                {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                Reply
              </button>
            </form>
          )}
        </div>
      </GlassCard>
    </div>
  );
}
