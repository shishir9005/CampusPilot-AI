import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Clock, Headphones, Loader2, MessageSquare, Phone } from 'lucide-react';
import { supportChatApi } from '../../services/domainServices';
import { useToast } from '../../context/ToastContext';
import { useCall } from '../../context/CallContext';
import { extractApiError, formatRelativeTime } from '../../utils/formatters';
import { GlassBadge, GlassLoadingIndicator, GlassSearchBar, GlassTabBar } from '../../components/glass';
import { SecureAvatar } from '../../components/common/SecureAvatar';
import { MessageBubble } from '../../components/chat/MessageBubble';
import { RichChatComposer } from '../../components/chat/RichChatComposer';

const FILTER_TABS = [
  { value: 'all', label: 'All' },
  { value: 'unread', label: 'Unread' },
];

export function AdminSupportChatPage() {
  const toast = useToast();
  const { startCall } = useCall();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStudentId = searchParams.get('student');

  const [threads, setThreads] = useState([]);
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const [activeStudent, setActiveStudent] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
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

  const loadThread = useCallback(
    async (studentId, silent = false) => {
      if (!silent) setLoadingMsgs(true);
      try {
        const data = await supportChatApi.adminGetThread(studentId);
        setActiveStudent(data.student);
        setMessages(data.messages || []);
        setSearchParams({ student: String(studentId) }, { replace: true });
        setThreads((prev) =>
          prev.map((t) => (t.student_id === Number(studentId) ? { ...t, unread_count: 0 } : t))
        );
      } catch (err) {
        if (!silent) toast.error(extractApiError(err, 'Could not load conversation.'));
      } finally {
        if (!silent) setLoadingMsgs(false);
      }
    },
    [setSearchParams, toast]
  );

  useEffect(() => {
    loadThreads();
    const id = setInterval(loadThreads, 12000);
    return () => clearInterval(id);
  }, [loadThreads]);

  // Deep-link from notification ?student=<id>
  useEffect(() => {
    if (initialStudentId && !activeStudent) {
      loadThread(initialStudentId);
    }
  }, [initialStudentId, activeStudent, loadThread]);

  // Poll open conversation for two-way live sync
  useEffect(() => {
    if (!activeStudent?.id) return undefined;
    const id = setInterval(() => loadThread(activeStudent.id, true), 10000);
    return () => clearInterval(id);
  }, [activeStudent?.id, loadThread]);

  useEffect(() => {
    if (bottomRef.current) bottomRef.current.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const filteredThreads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return threads.filter((t) => {
      if (filter === 'unread' && !(t.unread_count > 0)) return false;
      if (!q) return true;
      return (
        (t.student__full_name || '').toLowerCase().includes(q) ||
        (t.student__username || '').toLowerCase().includes(q) ||
        (t.student__email || '').toLowerCase().includes(q) ||
        (t.student__student_id || '').toLowerCase().includes(q)
      );
    });
  }, [threads, search, filter]);

  const handleReply = async (payload) => {
    if (!activeStudent || sending) return false;
    setSending(true);
    try {
      const msg = await supportChatApi.adminReply(activeStudent.id, payload);
      setMessages((prev) => [...prev, msg]);
      loadThreads();
      return true;
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to send reply.'));
      return false;
    } finally {
      setSending(false);
    }
  };

  if (loadingThreads) return <GlassLoadingIndicator label="Loading Messenger..." />;

  return (
    <div className="glass-surface rounded-[26px] overflow-hidden flex flex-col md:flex-row h-[calc(100vh-13.5rem)] md:h-[calc(100vh-8.5rem)] min-h-[460px] md:min-h-[540px]">
      {/* LEFT PANE: Conversations List */}
      <aside
        className="w-full md:w-[330px] shrink-0 flex flex-col border-b md:border-b-0 md:border-r h-[42%] md:h-full"
        style={{ borderColor: 'var(--glass-border-subtle)' }}
      >
        <div
          className="shrink-0 p-4 space-y-3 border-b"
          style={{ borderColor: 'var(--glass-border-subtle)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <Headphones className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
              Messenger
            </h2>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {threads.length} chat(s)
            </span>
          </div>
          <GlassSearchBar value={search} onChange={setSearch} placeholder="Search name, email or ID..." />
          <GlassTabBar tabs={FILTER_TABS} activeValue={filter} onChange={setFilter} />
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2 space-y-1">
          {filteredThreads.length === 0 ? (
            <p className="text-xs text-center py-10 px-4" style={{ color: 'var(--text-muted)' }}>
              {filter === 'unread' ? 'No unread conversations.' : 'No active student conversations.'}
            </p>
          ) : (
            filteredThreads.map((t) => {
              const selected = activeStudent?.id === t.student_id;
              const name = t.student__full_name || t.student__username;
              return (
                <button
                  key={t.student_id}
                  type="button"
                  onClick={() => loadThread(t.student_id)}
                  className={`w-full text-left p-3 rounded-2xl flex items-center gap-3 transition ${
                    selected ? 'glass-active-pill' : 'hover:bg-white/20 dark:hover:bg-white/5'
                  }`}
                >
                  <SecureAvatar name={name} photoEndpoint={t.student__avatar_url} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold truncate">{name}</p>
                      <span className="text-[10px] shrink-0" style={{ color: 'var(--text-muted)' }}>
                        {formatRelativeTime(t.last_message_at)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p className="text-[11px] truncate" style={{ color: 'var(--text-secondary)' }}>
                        {t.last_message_from_staff ? 'You: ' : ''}
                        {t.last_message_body || 'Opened conversation'}
                      </p>
                      {t.unread_count > 0 && (
                        <span
                          className="min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold text-white flex items-center justify-center shrink-0"
                          style={{ background: 'var(--danger-solid)' }}
                        >
                          {t.unread_count}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* RIGHT PANE: Active Conversation */}
      <section className="flex-1 min-w-0 flex flex-col h-[58%] md:h-full">
        {!activeStudent ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 gap-3">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
            >
              <MessageSquare className="w-7 h-7" />
            </div>
            <h3 className="text-base font-semibold">Select a conversation</h3>
            <p className="text-xs max-w-sm" style={{ color: 'var(--text-muted)' }}>
              Choose a student from the left pane to view their Instant Support helpline history and reply in real time.
            </p>
          </div>
        ) : (
          <>
            {/* Fixed Chat Header */}
            <header
              className="shrink-0 px-5 py-3.5 border-b flex items-center justify-between gap-3"
              style={{ borderColor: 'var(--glass-border-subtle)', background: 'var(--glass-bg-subtle)' }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <SecureAvatar
                  name={activeStudent.full_name || activeStudent.username}
                  photoEndpoint={activeStudent.avatar_url}
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">
                    {activeStudent.full_name || activeStudent.username}
                  </p>
                  <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                    {activeStudent.email}
                    {activeStudent.student_id ? ` · ID: ${activeStudent.student_id}` : ''}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    startCall({
                      targetStudentId: activeStudent.id,
                      peerName: activeStudent.full_name || activeStudent.username,
                      peerAvatar: activeStudent.avatar_url || '',
                    })
                  }
                  title="Audio call student"
                  aria-label="Audio call student"
                  className="w-9 h-9 rounded-full glass-subtle flex items-center justify-center hover:opacity-85 transition"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  <Phone className="w-4 h-4" />
                </button>
                <GlassBadge
                  status="STUDENT"
                  label={
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" /> 7-day helpline
                    </span>
                  }
                />
              </div>
            </header>

            {/* Scrollable Message History */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-3">
              {loadingMsgs ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-5 h-5 animate-spin" style={{ color: 'var(--accent-primary)' }} />
                </div>
              ) : messages.length === 0 ? (
                <p className="text-xs text-center py-12" style={{ color: 'var(--text-muted)' }}>
                  No messages in this conversation yet.
                </p>
              ) : (
                messages.map((m) => (
                  <MessageBubble key={m.id} message={m} mine={m.is_from_staff} />
                ))
              )}
              <div ref={bottomRef} />
            </div>

            {/* Pinned Rich Composer */}
            <RichChatComposer
              onSend={handleReply}
              sending={sending}
              placeholder="Write a reply... (Enter to send)"
              autoFocusKey={activeStudent?.id}
            />
          </>
        )}
      </section>
    </div>
  );
}
