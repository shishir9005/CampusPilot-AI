import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { callApi } from '../services/domainServices';
import { useToast } from './ToastContext';
import { useAuth } from './AuthContext';
import { AudioCallOverlay } from '../components/call/AudioCallOverlay';

const CallContext = createContext(null);

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export function CallProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const toast = useToast();

  const [incomingCall, setIncomingCall] = useState(null);
  const [activeCall, setActiveCall] = useState(null); // { id, peerName, peerAvatar, direction, state }
  const [muted, setMuted] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const callIdRef = useRef(null);
  const addedIceRef = useRef(new Set());
  const pollRef = useRef(null);
  const timerRef = useRef(null);
  const timeoutRef = useRef(null);
  const remoteSetRef = useRef(false);

  const cleanupMedia = useCallback(() => {
    if (pollRef.current) clearInterval(pollRef.current);
    if (timerRef.current) clearInterval(timerRef.current);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    pollRef.current = null;
    timerRef.current = null;
    timeoutRef.current = null;

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (pcRef.current) {
      try {
        pcRef.current.close();
      } catch {
        // ignore
      }
      pcRef.current = null;
    }
    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = null;
    }
    callIdRef.current = null;
    addedIceRef.current = new Set();
    remoteSetRef.current = false;
    setActiveCall(null);
    setMuted(false);
    setMinimized(false);
    setElapsed(0);
  }, []);

  useEffect(() => cleanupMedia, [cleanupMedia]);

  const startCallTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    setElapsed(0);
    timerRef.current = setInterval(() => setElapsed((s) => s + 1), 1000);
  }, []);

  const createPeer = useCallback(async (onIce) => {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Browser audio calling is not supported here.');
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    localStreamRef.current = stream;

    const pc = new RTCPeerConnection(ICE_SERVERS);
    pcRef.current = pc;

    stream.getTracks().forEach((track) => pc.addTrack(track, stream));

    pc.ontrack = (event) => {
      if (remoteAudioRef.current && event.streams?.[0]) {
        remoteAudioRef.current.srcObject = event.streams[0];
        remoteAudioRef.current.play().catch(() => {});
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate && onIce) {
        onIce(event.candidate.toJSON());
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        setActiveCall((prev) => (prev ? { ...prev, state: 'connected' } : prev));
      }
    };

    return pc;
  }, []);

  const applyRemoteIce = useCallback(async (candidates = []) => {
    const pc = pcRef.current;
    if (!pc || !pc.remoteDescription) return;
    for (const c of candidates) {
      const key = JSON.stringify(c);
      if (addedIceRef.current.has(key)) continue;
      addedIceRef.current.add(key);
      try {
        await pc.addIceCandidate(new RTCIceCandidate(c));
      } catch {
        // ignore stale ICE candidates
      }
    }
  }, []);

  const endCall = useCallback(
    async (statusOverride = 'ended') => {
      const id = callIdRef.current;
      const dur = elapsed;
      cleanupMedia();
      if (id) {
        try {
          await callApi.end(id, statusOverride, dur);
        } catch {
          // ignore
        }
      }
    },
    [cleanupMedia, elapsed]
  );

  const watchCall = useCallback(
    (callId, isCaller) => {
      if (pollRef.current) clearInterval(pollRef.current);
      pollRef.current = setInterval(async () => {
        try {
          const data = await callApi.get(callId);
          if (['declined', 'missed', 'busy', 'ended'].includes(data.status)) {
            toast.info(
              data.status === 'declined'
                ? 'Call declined.'
                : data.status === 'missed'
                ? 'No answer (missed call).'
                : 'Call ended.'
            );
            cleanupMedia();
            return;
          }
          if (isCaller && data.sdp_answer && !remoteSetRef.current && pcRef.current) {
            remoteSetRef.current = true;
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
            await pcRef.current.setRemoteDescription(
              new RTCSessionDescription({ type: 'answer', sdp: data.sdp_answer })
            );
            setActiveCall((prev) => (prev ? { ...prev, state: 'connecting' } : prev));
            startCallTimer();
          }
          if (data.remote_candidates?.length) {
            await applyRemoteIce(data.remote_candidates);
          }
        } catch {
          // ignore transient poll errors
        }
      }, 1200);
    },
    [applyRemoteIce, cleanupMedia, startCallTimer, toast]
  );

  const startCall = useCallback(
    async ({ targetStudentId = null, peerName = 'International Office Helpline', peerAvatar = '' } = {}) => {
      if (activeCall) {
        toast.info('You are already in a call.');
        return;
      }
      try {
        const queuedIce = [];
        const pc = await createPeer((cand) => {
          if (callIdRef.current) {
            callApi.sendIce(callIdRef.current, cand).catch(() => {});
          } else {
            queuedIce.push(cand);
          }
        });
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        const created = await callApi.start({
          sdp_offer: offer.sdp,
          ...(targetStudentId ? { target_student_id: targetStudentId } : {}),
        });
        callIdRef.current = created.id;
        for (const c of queuedIce) {
          callApi.sendIce(created.id, c).catch(() => {});
        }
        setActiveCall({
          id: created.id,
          peerName: created.peer_name || peerName,
          peerAvatar: created.peer_avatar || peerAvatar,
          direction: 'outgoing',
          state: 'ringing',
        });
        watchCall(created.id, true);
        // 45-second unanswered auto-timeout -> missed
        timeoutRef.current = setTimeout(() => {
          endCall('missed');
        }, 45000);
      } catch (err) {
        cleanupMedia();
        toast.error(err?.message || 'Microphone access denied or call failed.');
      }
    },
    [activeCall, cleanupMedia, createPeer, endCall, toast, watchCall]
  );

  const acceptIncomingCall = useCallback(async () => {
    const call = incomingCall;
    if (!call) return;
    setIncomingCall(null);
    try {
      const pc = await createPeer((cand) => {
        if (callIdRef.current) {
          callApi.sendIce(callIdRef.current, cand).catch(() => {});
        }
      });
      callIdRef.current = call.id;
      await pc.setRemoteDescription(new RTCSessionDescription({ type: 'offer', sdp: call.sdp_offer }));
      remoteSetRef.current = true;
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      await callApi.answer(call.id, answer.sdp);
      setActiveCall({
        id: call.id,
        peerName: call.caller_name,
        peerAvatar: call.caller_avatar,
        direction: 'incoming',
        state: 'connecting',
      });
      startCallTimer();
      await applyRemoteIce(call.remote_candidates || []);
      watchCall(call.id, false);
    } catch (err) {
      cleanupMedia();
      toast.error(err?.message || 'Could not answer call. Check microphone permissions.');
      callApi.end(call.id, 'declined', 0).catch(() => {});
    }
  }, [applyRemoteIce, cleanupMedia, createPeer, incomingCall, startCallTimer, toast, watchCall]);

  const declineIncomingCall = useCallback(async () => {
    const call = incomingCall;
    setIncomingCall(null);
    if (call?.id) {
      try {
        await callApi.end(call.id, 'declined', 0);
      } catch {
        // ignore
      }
    }
  }, [incomingCall]);

  const toggleMute = useCallback(() => {
    const tracks = localStreamRef.current?.getAudioTracks() || [];
    const next = !muted;
    tracks.forEach((t) => {
      t.enabled = !next;
    });
    setMuted(next);
  }, [muted]);

  // Global incoming call listener (polls every 3s while authenticated & idle)
  useEffect(() => {
    if (!isAuthenticated || activeCall) return undefined;
    const poll = async () => {
      try {
        const res = await callApi.pollActive();
        setIncomingCall(res?.incoming_call || null);
      } catch {
        // ignore
      }
    };
    poll();
    const id = setInterval(poll, 3000);
    return () => clearInterval(id);
  }, [isAuthenticated, activeCall]);

  return (
    <CallContext.Provider
      value={{
        activeCall,
        incomingCall,
        muted,
        minimized,
        elapsed,
        startCall,
        endCall,
        acceptIncomingCall,
        declineIncomingCall,
        toggleMute,
        setMinimized,
      }}
    >
      {children}
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />
      <AudioCallOverlay />
    </CallContext.Provider>
  );
}

export function useCall() {
  const ctx = useContext(CallContext);
  if (!ctx) throw new Error('useCall must be used inside CallProvider');
  return ctx;
}
