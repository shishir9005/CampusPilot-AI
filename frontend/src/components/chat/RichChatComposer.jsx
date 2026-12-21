import { useEffect, useRef, useState } from 'react';
import {
  FileText,
  Image as ImageIcon,
  Loader2,
  Mic,
  Paperclip,
  Send,
  Smile,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { formatFileSize } from '../../utils/formatters';
import { STICKER_PACKS } from './stickers';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

function fmtTime(sec) {
  const m = Math.floor(sec / 60);
  return `${String(m).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}

export function RichChatComposer({ onSend, sending = false, placeholder = 'Type a message...', autoFocusKey }) {
  const toast = useToast();
  const inputRef = useRef(null);
  const imgInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const mediaRecRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const recCanceledRef = useRef(false);

  const [text, setText] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [attPreview, setAttPreview] = useState('');
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [stickerOpen, setStickerOpen] = useState(false);
  const [stickerTab, setStickerTab] = useState(STICKER_PACKS[0].name);
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);

  useEffect(() => {
    if (!attachment || !IMAGE_TYPES.includes(attachment.type)) {
      setAttPreview('');
      return undefined;
    }
    const url = URL.createObjectURL(attachment);
    setAttPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [attachment]);

  useEffect(() => {
    if (autoFocusKey !== undefined && autoFocusKey !== null && !recording) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [autoFocusKey, recording]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (mediaRecRef.current && mediaRecRef.current.state !== 'inactive') {
        mediaRecRef.current.stop();
      }
    };
  }, []);

  const pickFile = (file) => {
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      toast.error('File must be 15 MB or smaller.');
      return;
    }
    setAttachment(file);
    setAttachMenuOpen(false);
    setStickerOpen(false);
  };

  const refocusInput = () => {
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (sending) {
      refocusInput();
      return;
    }
    if (attachment) {
      const fd = new FormData();
      const isImg = IMAGE_TYPES.includes(attachment.type);
      fd.append('message_type', isImg ? 'image' : 'file');
      fd.append('attachment', attachment);
      const caption = text.trim();
      if (caption) fd.append('body', caption);
      const prevAtt = attachment;
      setText('');
      setAttachment(null);
      refocusInput();
      const ok = await onSend(fd);
      if (!ok) {
        setText(caption);
        setAttachment(prevAtt);
      }
      refocusInput();
      return;
    }
    const content = text.trim();
    if (!content) {
      refocusInput();
      return;
    }
    setText('');
    refocusInput();
    const ok = await onSend({ message_type: 'text', body: content });
    if (!ok) {
      setText(content);
    }
    refocusInput();
  };

  const handleSticker = async (stickerId) => {
    setStickerOpen(false);
    refocusInput();
    await onSend({ message_type: 'sticker', sticker_id: stickerId });
    refocusInput();
  };

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      toast.error('Voice recording is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : 'audio/ogg';
      const rec = new MediaRecorder(stream, { mimeType: mime });
      chunksRef.current = [];
      recCanceledRef.current = false;

      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (timerRef.current) clearInterval(timerRef.current);
        const dur = recSeconds;
        setRecording(false);
        setRecSeconds(0);
        if (recCanceledRef.current || chunksRef.current.length === 0) return;
        const ext = mime.includes('mp4') ? 'mp4' : mime.includes('ogg') ? 'ogg' : 'webm';
        const blob = new Blob(chunksRef.current, { type: mime });
        const fd = new FormData();
        fd.append('message_type', 'voice');
        fd.append('attachment', blob, `voice_${Date.now()}.${ext}`);
        fd.append('voice_duration', String(Math.max(1, dur)));
        await onSend(fd);
      };

      mediaRecRef.current = rec;
      rec.start();
      setRecording(true);
      setRecSeconds(0);
      timerRef.current = setInterval(() => setRecSeconds((s) => s + 1), 1000);
    } catch {
      toast.error('Microphone permission denied or unavailable.');
    }
  };

  const stopRecording = (cancel = false) => {
    recCanceledRef.current = cancel;
    if (mediaRecRef.current && mediaRecRef.current.state !== 'inactive') {
      mediaRecRef.current.stop();
    }
  };

  const activePack = STICKER_PACKS.find((p) => p.name === stickerTab) || STICKER_PACKS[0];

  return (
    <div
      className="shrink-0 relative border-t"
      style={{ borderColor: 'var(--glass-border-subtle)', background: 'var(--glass-bg-subtle)' }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const f = e.dataTransfer.files?.[0];
        if (f) pickFile(f);
      }}
    >
      {/* Sticker Picker Popover */}
      {stickerOpen && (
        <div className="absolute bottom-full left-2 mb-2 z-50 w-[min(320px,calc(100vw-48px))] glass-elevated rounded-2xl p-3 animate-glass-in">
          <div className="flex gap-1 overflow-x-auto pb-2 mb-2 border-b" style={{ borderColor: 'var(--glass-border-subtle)' }}>
            {STICKER_PACKS.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => setStickerTab(p.name)}
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap"
                style={{
                  background: stickerTab === p.name ? 'var(--accent-soft)' : 'transparent',
                  color: stickerTab === p.name ? 'var(--accent-primary)' : 'var(--text-muted)',
                }}
              >
                {p.name}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {activePack.items.map((st) => (
              <button
                key={st.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleSticker(st.id)}
                className="h-16 rounded-2xl flex flex-col items-center justify-center transition hover:scale-105 active:scale-95 border"
                style={{ background: st.bg, borderColor: 'rgba(255,255,255,0.35)' }}
                title={st.label}
              >
                <span className="text-2xl leading-none">{st.emoji}</span>
                <span className="text-[9px] font-bold text-white mt-0.5">{st.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Attach Menu Popover */}
      {attachMenuOpen && (
        <div className="absolute bottom-full left-10 mb-2 z-50 glass-elevated rounded-2xl p-1.5 min-w-[160px] animate-glass-in">
          <button
            type="button"
            onClick={() => imgInputRef.current?.click()}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium hover:bg-white/20"
            style={{ color: 'var(--text-primary)' }}
          >
            <ImageIcon className="w-4 h-4 text-sky-500" /> Photo / Image
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium hover:bg-white/20"
            style={{ color: 'var(--text-primary)' }}
          >
            <FileText className="w-4 h-4 text-indigo-500" /> Document / File
          </button>
        </div>
      )}

      {/* Pre-Send Attachment Preview */}
      {attachment && (
        <div className="px-3 pt-2.5 flex items-center gap-2.5">
          {attPreview ? (
            <img src={attPreview} alt="preview" className="w-12 h-12 rounded-xl object-cover border" style={{ borderColor: 'var(--glass-border)' }} />
          ) : (
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}>
              <FileText className="w-5 h-5" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold truncate">{attachment.name}</p>
            <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{formatFileSize(attachment.size)}</p>
          </div>
          <button
            type="button"
            onClick={() => setAttachment(null)}
            className="p-1 rounded-full hover:bg-red-500/15"
            aria-label="Remove attachment"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Hidden inputs */}
      <input
        ref={imgInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,.gif"
        className="hidden"
        onChange={(e) => { pickFile(e.target.files?.[0]); e.target.value = ''; }}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip"
        className="hidden"
        onChange={(e) => { pickFile(e.target.files?.[0]); e.target.value = ''; }}
      />

      {/* Active Recording Bar OR Normal Composer */}
      {recording ? (
        <div className="p-3 flex items-center gap-3">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse shrink-0" />
          <span className="text-xs font-mono font-semibold flex-1">Recording {fmtTime(recSeconds)}</span>
          <button
            type="button"
            onClick={() => stopRecording(true)}
            className="p-2 rounded-full text-red-500 hover:bg-red-500/15"
            aria-label="Cancel recording"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => stopRecording(false)}
            className="px-3.5 h-9 rounded-full text-xs font-semibold text-white flex items-center gap-1.5"
            style={{ background: 'var(--accent-gradient)' }}
          >
            <Square className="w-3 h-3 fill-white" /> Send
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="p-2.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => { setStickerOpen((o) => !o); setAttachMenuOpen(false); }}
            className="p-2 rounded-full hover:bg-white/20 transition shrink-0"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Stickers"
          >
            <Smile className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => { setAttachMenuOpen((o) => !o); setStickerOpen(false); }}
            className="p-2 rounded-full hover:bg-white/20 transition shrink-0"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Attach photo or file"
          >
            <Paperclip className="w-4 h-4" />
          </button>
          <input
            ref={inputRef}
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onPaste={(e) => {
              const items = e.clipboardData?.items || [];
              for (const item of items) {
                if (item.type.startsWith('image/')) {
                  const file = item.getAsFile();
                  if (file) {
                    pickFile(file);
                    break;
                  }
                }
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder={attachment ? 'Add a caption...' : placeholder}
            maxLength={2000}
            className="flex-1 min-w-0 rounded-full px-3.5 py-2 text-xs outline-none focus:ring-2 focus:ring-sky-400/50"
            style={{
              background: 'var(--glass-bg-input)',
              border: '1px solid var(--glass-border-subtle)',
              color: 'var(--text-primary)',
            }}
          />
          {!text.trim() && !attachment ? (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={startRecording}
              disabled={sending}
              aria-label="Record voice message"
              className="w-9 h-9 rounded-full flex items-center justify-center text-white shrink-0 transition active:scale-95"
              style={{ background: 'var(--accent-gradient)', boxShadow: 'var(--accent-glow)' }}
            >
              <Mic className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="submit"
              onMouseDown={(e) => e.preventDefault()}
              disabled={sending}
              aria-label="Send message"
              className="w-9 h-9 rounded-full flex items-center justify-center text-white shrink-0 transition active:scale-95 disabled:opacity-50"
              style={{ background: 'var(--accent-gradient)', boxShadow: 'var(--accent-glow)' }}
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          )}
        </form>
      )}
    </div>
  );
}
