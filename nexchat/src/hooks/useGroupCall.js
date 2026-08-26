import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

// Same free STUN-only config as the 1-to-1 call hook — see useCall.js for
// the TURN-server caveat, it applies here too (and matters more here, since
// every participant needs a clean path to every other participant).
const ICE_SERVERS = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

const IDLE = { status: "idle", type: null, conversationId: null };

/**
 * Full-mesh group calling: every participant opens a direct RTCPeerConnection
 * to every other participant. This is simple and needs no media server, but
 * it doesn't scale — bandwidth/CPU cost grows with the number of people, so
 * it's realistically good for small groups (~5-6 people), not large ones.
 * For bigger rooms you'd want an SFU (e.g. mediasoup, LiveKit) instead.
 */
export function useGroupCall(socket, currentUser) {
  const [call, setCall] = useState(IDLE);
  const [localStream, setLocalStream] = useState(null);
  const [peers, setPeers] = useState({}); // peerId -> { user: {_id,name,avatar}, stream: MediaStream|null }
  const [incomingCall, setIncomingCall] = useState(null); // { conversationId, callType, fromUser }
  const [muted, setMuted] = useState(false);
  const [videoOff, setVideoOff] = useState(false);

  const pcsRef = useRef(new Map()); // peerId -> RTCPeerConnection
  const pendingCandidatesRef = useRef(new Map()); // peerId -> candidate[]
  const conversationIdRef = useRef(null);
  const localStreamRef = useRef(null);

  const closePeer = useCallback((peerId) => {
    pcsRef.current.get(peerId)?.close();
    pcsRef.current.delete(peerId);
    pendingCandidatesRef.current.delete(peerId);
    setPeers((prev) => {
      const next = { ...prev };
      delete next[peerId];
      return next;
    });
  }, []);

  const cleanup = useCallback(() => {
    pcsRef.current.forEach((pc) => pc.close());
    pcsRef.current.clear();
    pendingCandidatesRef.current.clear();
    conversationIdRef.current = null;
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    setLocalStream(null);
    setPeers({});
    setMuted(false);
    setVideoOff(false);
    setCall(IDLE);
  }, []);

  const getOrCreatePeer = useCallback(
    (peerId, conversationId) => {
      let pc = pcsRef.current.get(peerId);
      if (pc) return pc;

      pc = new RTCPeerConnection(ICE_SERVERS);
      localStreamRef.current?.getTracks().forEach((t) => pc.addTrack(t, localStreamRef.current));

      pc.onicecandidate = (e) => {
        if (e.candidate) {
          socket.emit("call:group-ice-candidate", { conversationId, toUserId: peerId, candidate: e.candidate });
        }
      };
      pc.ontrack = (e) => {
        setPeers((prev) => ({
          ...prev,
          [peerId]: { user: prev[peerId]?.user, stream: e.streams[0] },
        }));
      };
      pcsRef.current.set(peerId, pc);
      return pc;
    },
    [socket]
  );

  const offerTo = useCallback(
    async (peerId, conversationId) => {
      const pc = getOrCreatePeer(peerId, conversationId);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit("call:group-offer", { conversationId, toUserId: peerId, offer });
    },
    [socket, getOrCreatePeer]
  );

  const connectToExisting = useCallback(
    (participants, conversationId) => {
      setPeers((prev) => {
        const next = { ...prev };
        participants.forEach((p) => {
          next[p._id] = { user: p, stream: null };
        });
        return next;
      });
      participants.forEach((p) => offerTo(p._id, conversationId));
    },
    [offerTo]
  );

  const grabLocalMedia = useCallback(async (type) => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: type === "video" });
    localStreamRef.current = stream;
    setLocalStream(stream);
    return stream;
  }, []);

  // ---- Start (or join an already-running) group call ----
  const startGroupCall = useCallback(
    async (conversationId, callType) => {
      if (!socket) return;
      if (call.status !== "idle") {
        toast.error("You're already in a call");
        return;
      }
      try {
        await grabLocalMedia(callType);
        conversationIdRef.current = conversationId;
        setCall({ status: "connected", type: callType, conversationId });

        socket.emit("call:group-start", { conversationId, callType }, (res) => {
          if (res?.error) {
            toast.error(res.error);
            cleanup();
            return;
          }
          if (res.participants?.length) connectToExisting(res.participants, conversationId);
        });
      } catch (err) {
        toast.error("Couldn't access camera/microphone");
        cleanup();
      }
    },
    [socket, call.status, grabLocalMedia, connectToExisting, cleanup]
  );

  // ---- Accept an incoming group-call ring ----
  const acceptGroupCall = useCallback(async () => {
    if (!socket || !incomingCall) return;
    const { conversationId, callType } = incomingCall;
    try {
      await grabLocalMedia(callType);
      conversationIdRef.current = conversationId;
      setCall({ status: "connected", type: callType, conversationId });
      setIncomingCall(null);

      socket.emit("call:group-join", { conversationId }, (res) => {
        if (res?.error) {
          toast.error(res.error);
          cleanup();
          return;
        }
        if (res.participants?.length) connectToExisting(res.participants, conversationId);
      });
    } catch (err) {
      toast.error("Couldn't access camera/microphone");
      setIncomingCall(null);
    }
  }, [socket, incomingCall, grabLocalMedia, connectToExisting, cleanup]);

  const declineGroupCall = useCallback(() => setIncomingCall(null), []);

  const leaveGroupCall = useCallback(() => {
    if (conversationIdRef.current) socket?.emit("call:group-leave", { conversationId: conversationIdRef.current });
    cleanup();
  }, [socket, cleanup]);

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      localStreamRef.current?.getAudioTracks().forEach((t) => (t.enabled = m));
      return !m;
    });
  }, []);

  const toggleVideo = useCallback(() => {
    setVideoOff((v) => {
      localStreamRef.current?.getVideoTracks().forEach((t) => (t.enabled = v));
      return !v;
    });
  }, []);

  // ---- Socket listeners ----
  useEffect(() => {
    if (!socket) return;

    const onRing = ({ conversationId, callType, fromUser }) => {
      if (call.status !== "idle") return; // already busy — silently ignore
      setIncomingCall({ conversationId, callType, fromUser });
    };

    const onPeerJoined = ({ conversationId, peerId, peerUser }) => {
      if (conversationIdRef.current !== conversationId) return;
      setPeers((prev) => ({ ...prev, [peerId]: { user: peerUser, stream: prev[peerId]?.stream || null } }));
    };

    const onOffer = async ({ conversationId, fromUserId, offer }) => {
      if (conversationIdRef.current !== conversationId) return;
      const pc = getOrCreatePeer(fromUserId, conversationId);
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const queued = pendingCandidatesRef.current.get(fromUserId) || [];
      for (const c of queued) await pc.addIceCandidate(new RTCIceCandidate(c));
      pendingCandidatesRef.current.delete(fromUserId);

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit("call:group-answer", { conversationId, toUserId: fromUserId, answer });
    };

    const onAnswer = async ({ conversationId, fromUserId, answer }) => {
      if (conversationIdRef.current !== conversationId) return;
      const pc = pcsRef.current.get(fromUserId);
      if (!pc) return;
      await pc.setRemoteDescription(new RTCSessionDescription(answer));
      const queued = pendingCandidatesRef.current.get(fromUserId) || [];
      for (const c of queued) await pc.addIceCandidate(new RTCIceCandidate(c));
      pendingCandidatesRef.current.delete(fromUserId);
    };

    const onIceCandidate = ({ conversationId, fromUserId, candidate }) => {
      if (conversationIdRef.current !== conversationId) return;
      const pc = pcsRef.current.get(fromUserId);
      if (pc?.remoteDescription) {
        pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
      } else {
        const list = pendingCandidatesRef.current.get(fromUserId) || [];
        list.push(candidate);
        pendingCandidatesRef.current.set(fromUserId, list);
      }
    };

    const onPeerLeft = ({ conversationId, peerId }) => {
      if (conversationIdRef.current !== conversationId) return;
      closePeer(peerId);
    };

    socket.on("call:group-ring", onRing);
    socket.on("call:group-peer-joined", onPeerJoined);
    socket.on("call:group-offer", onOffer);
    socket.on("call:group-answer", onAnswer);
    socket.on("call:group-ice-candidate", onIceCandidate);
    socket.on("call:group-peer-left", onPeerLeft);

    return () => {
      socket.off("call:group-ring", onRing);
      socket.off("call:group-peer-joined", onPeerJoined);
      socket.off("call:group-offer", onOffer);
      socket.off("call:group-answer", onAnswer);
      socket.off("call:group-ice-candidate", onIceCandidate);
      socket.off("call:group-peer-left", onPeerLeft);
    };
  }, [socket, call.status, getOrCreatePeer, closePeer]);

  return {
    call,
    localStream,
    peers,
    incomingCall,
    muted,
    videoOff,
    startGroupCall,
    acceptGroupCall,
    declineGroupCall,
    leaveGroupCall,
    toggleMute,
    toggleVideo,
  };
}
