import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, FileText, Pause, Phone, PhoneMissed, Play, X } from 'lucide-react';
import { formatFileSize, formatRelativeTime } from '../../utils/formatters';
import { getStickerById } from './stickers';

function formatDuration(sec = 0) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function VoicePlayer({ src, duration = 0, mine = false }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [total, setTotal] = useState(duration || 0);

  useEffect(() => {
    setTotal(duration || 0);
  }, [duration]);

  const toggle = () => {
    const a = audioRef.current;
    if (!a) return;
    if (playing) {
      a.pause();
    } else {
      a.play().catch(() => {});
    }
  };

  return (
    <div className="flex items-center gap-2.5 min-w-[190px] py-0.5">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setProgress(0);
          setElapsed(0);
        }}
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0) {
            setTotal(Math.round(e.currentTarget.duration));
          }
        }}
        onTimeUpdate={(e) => {
          const cur = e.currentTarget.currentTime;
          const dur = e.currentTarget.duration || total || 1;
          setElapsed(cur);
          setProgress(Math.min(100, (cur / dur) * 100));
        }}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? 'Pause voice message' : 'Play voice message'}
        className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition active:scale-95"
        style={{
          background: mine ? 'rgba(255,255,255,0.24)' : 'var(--accent-soft)',
          color: mine ? '#ffffff' : 'var(--accent-primary)',
        }}
      >
        {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
      </button>
      <div className="flex-1 min-w-0">
        <div
          className="h-1.5 rounded-full overflow-hidden cursor-pointer"
          style={{ background: mine ? 'rgba(255,255,255,0.28)' : 'rgba(148,163,184,0.35)' }}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            if (audioRef.current && audioRef.current.duration) {
              audioRef.current.currentTime = ratio * audioRef.current.duration;
            }
          }}
        >
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${progress}%`,
              background: mine ? '#ffffff' : 'var(--accent-primary)',
            }}
          />
        </div>
        <div className="flex justify-between text-[10px] mt-1 opacity-80">
          <span>{formatDuration(playing ? elapsed : 0)}</span>
          <span>{formatDuration(total)}</span>
        </div>
      </div>
    </div>
  );
}

export function MessageBubble({ message, mine, showSenderLabel = false }) {
  const [lightbox, setLightbox] = useState(false);
  const mtype = message.message_type || 'text';

  if (mtype === 'call') {
    const missed = /missed|declined/i.test(message.body || '');
    return (
      <div className="flex flex-col items-center my-1">
        <div
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-medium glass-subtle"
          style={{ color: missed ? 'var(--danger-solid)' : 'var(--text-secondary)' }}
        >
          {missed ? <PhoneMissed className="w-3.5 h-3.5" /> : <Phone className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />}
          <span>{message.body || 'Audio call'}</span>
          <span className="opacity-65">· {formatRelativeTime(message.created_at)}</span>
        </div>
      </div>
    );
  }

  if (mtype === 'sticker') {
    const sticker = getStickerById(message.sticker_id);
    return (
      <div className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
        {showSenderLabel && !mine && (
          <span className="text-[10px] font-bold mb-1 px-1" style={{ color: 'var(--accent-primary)' }}>
            {message.sender_name}
          </span>
        )}
        <div
          className="w-28 h-28 rounded-[26px] flex flex-col items-center justify-center shadow-md border"
          style={{
            background: sticker?.bg || 'var(--accent-gradient)',
            borderColor: 'rgba(255,255,255,0.35)',
          }}
        >
          <span className="text-5xl leading-none">{sticker?.emoji || '✨'}</span>
          <span className="text-[11px] font-bold text-white mt-1 drop-shadow">
            {sticker?.label || 'Sticker'}
          </span>
        </div>
        <span className="text-[10px] mt-1 px-1" style={{ color: 'var(--text-muted)' }}>
          {formatRelativeTime(message.created_at)}
        </span>
      </div>
    );
  }

  return (
    <div className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
      <div
        className={`max-w-[82%] rounded-2xl text-xs leading-relaxed shadow-sm overflow-hidden ${
          mtype === 'image' ? 'p-1.5' : 'px-3.5 py-2.5'
        }`}
        style={
          mine
            ? {
                background: 'var(--accent-gradient)',
                color: '#ffffff',
                borderBottomRightRadius: 6,
              }
            : {
                background: 'var(--glass-bg-subtle)',
                border: '1px solid var(--glass-border-subtle)',
                color: 'var(--text-primary)',
                borderBottomLeftRadius: 6,
              }
        }
      >
        {showSenderLabel && !mine && (
          <p
            className={`text-[10px] font-bold mb-1 ${mtype === 'image' ? 'px-2 pt-1' : ''}`}
            style={{ color: 'var(--accent-primary)' }}
          >
            {message.sender_name}
          </p>
        )}

        {mtype === 'image' && message.attachment_url && (
          <>
            <img
              src={message.attachment_url}
              alt={message.attachment_name || 'Image attachment'}
              onClick={() => setLightbox(true)}
              className="rounded-xl max-h-52 w-auto object-cover cursor-pointer hover:opacity-95 transition"
            />
            {message.body && (
              <p className="px-2 pt-1.5 pb-1 whitespace-pre-wrap break-words">{message.body}</p>
            )}
          </>
        )}

        {mtype === 'file' && message.attachment_url && (
          <div className="space-y-1.5">
            <a
              href={message.attachment_url}
              target="_blank"
              rel="noreferrer"
              download={message.attachment_name}
              className="flex items-center gap-2.5 p-2 rounded-xl transition hover:opacity-90"
              style={{
                background: mine ? 'rgba(255,255,255,0.18)' : 'var(--glass-bg-input)',
              }}
            >
              <FileText className="w-5 h-5 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold truncate text-[11px]">{message.attachment_name || 'Document'}</p>
                <p className="text-[10px] opacity-80">{formatFileSize(message.attachment_size)}</p>
              </div>
              <Download className="w-4 h-4 shrink-0" />
            </a>
            {message.body && <p className="whitespace-pre-wrap break-words">{message.body}</p>}
          </div>
        )}

        {mtype === 'voice' && message.attachment_url && (
          <VoicePlayer src={message.attachment_url} duration={message.voice_duration} mine={mine} />
        )}

        {mtype === 'text' && (
          <p className="whitespace-pre-wrap break-words">{message.body}</p>
        )}
      </div>

      <span className="text-[10px] mt-1 px-1" style={{ color: 'var(--text-muted)' }}>
        {formatRelativeTime(message.created_at)}
      </span>

      {lightbox &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
            onClick={() => setLightbox(false)}
          >
            <div className="relative max-w-4xl max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
              <div className="absolute -top-12 right-0 flex items-center gap-2">
                <a
                  href={message.attachment_url}
                  download={message.attachment_name}
                  className="px-3 py-1.5 rounded-full bg-white/15 text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-white/25"
                >
                  <Download className="w-3.5 h-3.5" /> Download
                </a>
                <button
                  type="button"
                  onClick={() => setLightbox(false)}
                  className="p-1.5 rounded-full bg-white/15 text-white hover:bg-white/25"
                  aria-label="Close lightbox"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <img
                src={message.attachment_url}
                alt={message.attachment_name || 'Preview'}
                className="max-h-[82vh] max-w-full rounded-2xl object-contain shadow-2xl"
              />
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
