import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

// Free public STUN servers — enough to discover a public IP/port for most
// home/office networks. There is NO TURN server configured here, so calls
// between peers stuck behind strict/symmetric NATs (common on some corporate
// or mobile-carrier networks) may fail to connect. For production use, add a
// TURN server (e.g. self-hosted coturn, or a paid service like Twilio/Xirsys)
// to the iceServers list below.
const ICE_SERVERS = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

const IDLE = { status: "idle", type: null, isCaller: false, peerUser: null, conversationId: null };

/**
 * Drives a single 1-to-1 WebRTC call over the existing socket.io connection.
 * The server only relays signaling messages (see backend/socket/socketHandler.js);
 * all media negotiation happens peer-to-peer.
 */
export function useCall(socket, currentUser, onlineUserIds) {
  const [call, setCall] = useState(IDLE);
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [muted, setMuted] = useState(false);
  const [videoOff, setVideoOff] = useState(false);

  const pcRef = useRef(null);
  const peerIdRef = useRef(null);
  const incomingOfferRef = useRef(null);
  const pendingCandidatesRef = useRef([]);

  const stopTracks = (stream) => stream?.getTracks().forEach((t) => t.stop());

  const cleanup = useCallback(() => {
    pcRef.current?.close();
    pcRef.current = null;
    peerIdRef.current = null;
    incomingOfferRef.current = null;
    pendingCandidatesRef.current = [];
    setLocalStream((s) => {
      stopTracks(s);
      return null;
    });
    setRemoteStream(null);
    setMuted(false);
    setVideoOff(false);
    setCall(IDLE);
  }, []);

  const createPeerConnection = useCallback(
    (toUserId) => {
      const pc = new RTCPeerConnection(ICE_SERVERS);
      pc.onicecandidate = (e) => {
        if (e.candidate) socket.emit("call:ice-candidate", { toUserId, candidate: e.candidate });
      };
      pc.ontrack = (e) => setRemoteStream(e.streams[0]);
      return pc;
    },
    [socket]
  );

  // ---- Outgoing call ----
  const startCall = useCallback(
    async (peerUser, conversationId, type) => {
      if (!socket) return;
      if (call.status !== "idle") {
        toast.error("You're already in a call");
        return;
      }
      if (!onlineUserIds.has(peerUser._id)) {
        toast.error(`${peerUser.name} is offline right now`);
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: type === "video" });
        setLocalStream(stream);
        peerIdRef.current = peerUser._id;

        const pc = createPeerConnection(peerUser._id);
        stream.getTracks().forEach((t) => pc.addTrack(t, stream));
        pcRef.current = pc;

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        socket.emit("call:invite", { toUserId: peerUser._id, conversationId, callType: type, offer });
        setCall({ status: "calling", type, isCaller: true, peerUser, conversationId });
      } catch (err) {
        toast.error("Couldn't access camera/microphone");
      }
    },
    [socket, call.status, onlineUserIds, createPeerConnection]
  );

  // ---- Incoming call: accept ----
  const acceptCall = useCallback(async () => {
    if (!socket || !incomingOfferRef.current || !peerIdRef.current) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: call.type === "video",
      });
      setLocalStream(stream);

      const pc = createPeerConnection(peerIdRef.current);
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      pcRef.current = pc;

      await pc.setRemoteDescription(new RTCSessionDescription(incomingOfferRef.current));
      for (const candidate of pendingCandidatesRef.current) {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      }
      pendingCandidatesRef.current = [];

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      socket.emit("call:accept", { toUserId: peerIdRef.current, answer });
      setCall((c) => ({ ...c, status: "connected" }));
    } catch (err) {
      toast.error("Couldn't access camera/microphone");
      socket.emit("call:reject", { toUserId: peerIdRef.current, reason: "device-error" });
      cleanup();
    }
  }, [socket, call.type, createPeerConnection, cleanup]);

  // ---- Reject / hang up ----
  const rejectCall = useCallback(() => {
    if (peerIdRef.current) socket?.emit("call:reject", { toUserId: peerIdRef.current, reason: "declined" });
    cleanup();
  }, [socket, cleanup]);

  const endCall = useCallback(() => {
    if (peerIdRef.current) socket?.emit("call:end", { toUserId: peerIdRef.current });
    cleanup();
  }, [socket, cleanup]);

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      localStream?.getAudioTracks().forEach((t) => (t.enabled = m));
      return !m;
    });
  }, [localStream]);

  const toggleVideo = useCallback(() => {
    setVideoOff((v) => {
      localStream?.getVideoTracks().forEach((t) => (t.enabled = v));
      return !v;
    });
  }, [localStream]);

  // ---- Socket listeners for the whole call lifecycle ----
  useEffect(() => {
    if (!socket) return;

    const onInvite = ({ fromUserId, fromUser, conversationId, callType, offer }) => {
      // Already busy -> auto-decline so the caller isn't left hanging.
      if (call.status !== "idle") {
        socket.emit("call:reject", { toUserId: fromUserId, reason: "busy" });
        return;
      }
      peerIdRef.current = fromUserId;
      incomingOfferRef.current = offer;
      setCall({
        status: "ringing",
        type: callType,
        isCaller: false,
        peerUser: fromUser || { _id: fromUserId, name: "Someone" },
        conversationId,
      });
    };

    const onAccept = async ({ fromUserId, answer }) => {
      if (peerIdRef.current !== fromUserId || !pcRef.current) return;
      try {
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(answer));
        for (const candidate of pendingCandidatesRef.current) {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        }
        pendingCandidatesRef.current = [];
        setCall((c) => ({ ...c, status: "connected" }));
      } catch (err) {
        toast.error("Call connection failed");
        endCall();
      }
    };

    const onReject = ({ fromUserId, reason }) => {
      if (peerIdRef.current !== fromUserId) return;
      toast(reason === "busy" ? "They're on another call" : "Call declined", { icon: "📵" });
      cleanup();
    };

    const onIceCandidate = ({ fromUserId, candidate }) => {
      if (peerIdRef.current !== fromUserId) return;
      if (pcRef.current?.remoteDescription) {
        pcRef.current.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
      } else {
        pendingCandidatesRef.current.push(candidate);
      }
    };

    const onEnd = ({ fromUserId }) => {
      if (peerIdRef.current !== fromUserId) return;
      toast("Call ended", { icon: "📴" });
      cleanup();
    };

    const onUnavailable = () => {
      toast.error("They're offline right now");
      cleanup();
    };

    // If the person we're mid-call with drops their connection entirely,
    // end the call locally instead of leaving a dead call screen up.
    const onUserOffline = ({ userId: offlineUserId }) => {
      if (peerIdRef.current === offlineUserId && call.status !== "idle") {
        toast("Call ended — they lost connection", { icon: "📴" });
        cleanup();
      }
    };

    socket.on("call:invite", onInvite);
    socket.on("call:accept", onAccept);
    socket.on("call:reject", onReject);
    socket.on("call:ice-candidate", onIceCandidate);
    socket.on("call:end", onEnd);
    socket.on("call:unavailable", onUnavailable);
    socket.on("user:offline", onUserOffline);

    return () => {
      socket.off("call:invite", onInvite);
      socket.off("call:accept", onAccept);
      socket.off("call:reject", onReject);
      socket.off("call:ice-candidate", onIceCandidate);
      socket.off("call:end", onEnd);
      socket.off("call:unavailable", onUnavailable);
      socket.off("user:offline", onUserOffline);
    };
  }, [socket, call.status, cleanup, endCall]);

  return {
    call,
    localStream,
    remoteStream,
    muted,
    videoOff,
    startCall,
    acceptCall,
    rejectCall,
    endCall,
    toggleMute,
    toggleVideo,
  };
}
