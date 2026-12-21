import { Maximize2, Mic, MicOff, Minimize2, Phone, PhoneOff } from 'lucide-react';
import { useCall } from '../../context/CallContext';
import { SecureAvatar } from '../common/SecureAvatar';

function fmtTime(sec = 0) {
  const m = Math.floor(sec / 60);
  return `${String(m).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}

export function AudioCallOverlay() {
  const {
    incomingCall,
    activeCall,
    muted,
    minimized,
    elapsed,
    acceptIncomingCall,
    declineIncomingCall,
    endCall,
    toggleMute,
    setMinimized,
  } = useCall();

  // Incoming Call Floating Popup
  if (incomingCall && !activeCall) {
    return (
      <div className="fixed top-6 right-6 z-[130] w-[min(340px,calc(100vw-32px))] glass-elevated rounded-[26px] p-5 shadow-2xl animate-glass-in border border-emerald-400/30">
        <div className="flex items-center gap-3.5 mb-4">
          <div className="relative">
            <span className="absolute inset-0 rounded-full bg-emerald-400/40 animate-ping" />
            <SecureAvatar name={incomingCall.caller_name} photoEndpoint={incomingCall.caller_avatar} size="md" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-500">
              Incoming Audio Call
            </p>
            <p className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
              {incomingCall.caller_name}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={declineIncomingCall}
            className="flex-1 h-10 rounded-full bg-red-500 hover:bg-red-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition active:scale-95"
          >
            <PhoneOff className="w-4 h-4" /> Decline
          </button>
          <button
            type="button"
            onClick={acceptIncomingCall}
            className="flex-1 h-10 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition active:scale-95"
          >
            <Phone className="w-4 h-4" /> Accept
          </button>
        </div>
      </div>
    );
  }

  if (!activeCall) return null;

  const statusLabel =
    activeCall.state === 'ringing'
      ? 'Calling...'
      : activeCall.state === 'connecting'
      ? 'Connecting...'
      : `On Call • ${fmtTime(elapsed)}`;

  // Minimized Compact Floating Pill (so users keep typing & sending files during call)
  if (minimized) {
    return (
      <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[125] glass-elevated rounded-full px-4 py-2 flex items-center gap-3 shadow-xl animate-glass-in">
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
        <span className="text-xs font-semibold max-w-[140px] truncate">{activeCall.peerName}</span>
        <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
          {activeCall.state === 'ringing' ? 'Calling...' : fmtTime(elapsed)}
        </span>
        <button
          type="button"
          onClick={toggleMute}
          className="p-1.5 rounded-full glass-subtle"
          aria-label={muted ? 'Unmute' : 'Mute'}
        >
          {muted ? <MicOff className="w-3.5 h-3.5 text-red-500" /> : <Mic className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="p-1.5 rounded-full glass-subtle"
          aria-label="Expand call"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => endCall('ended')}
          className="p-1.5 rounded-full bg-red-500 text-white"
          aria-label="End call"
        >
          <PhoneOff className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  // Full Active / Outgoing Call Card
  return (
    <div className="fixed bottom-24 md:bottom-6 left-4 md:left-auto md:right-[410px] z-[125] w-[min(300px,calc(100vw-32px))] glass-elevated rounded-[28px] p-5 text-center shadow-2xl animate-glass-in">
      <button
        type="button"
        onClick={() => setMinimized(true)}
        className="absolute top-3.5 right-3.5 p-1.5 rounded-full glass-subtle hover:opacity-80"
        aria-label="Minimize call"
      >
        <Minimize2 className="w-3.5 h-3.5" />
      </button>

      <div className="relative w-20 h-20 mx-auto mb-3 flex items-center justify-center">
        {activeCall.state === 'ringing' && (
          <span className="absolute inset-0 rounded-full bg-sky-400/35 animate-ping" />
        )}
        <SecureAvatar name={activeCall.peerName} photoEndpoint={activeCall.peerAvatar} size="lg" />
      </div>

      <p className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
        {activeCall.peerName}
      </p>
      <p className="text-xs font-medium mt-0.5 mb-5" style={{ color: 'var(--accent-primary)' }}>
        {statusLabel}
      </p>

      <div className="flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition active:scale-95 ${
            muted ? 'bg-amber-500 text-white' : 'glass-subtle'
          }`}
        >
          {muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>
        <button
          type="button"
          onClick={() => endCall(activeCall.state === 'ringing' ? 'missed' : 'ended')}
          aria-label="End call"
          className="w-12 h-12 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center shadow-lg transition active:scale-95"
        >
          <PhoneOff className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
