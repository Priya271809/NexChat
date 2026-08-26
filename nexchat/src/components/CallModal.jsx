import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Phone, PhoneOff, Video, VideoOff, Mic, MicOff } from "lucide-react";

const CallModal = ({ call, localStream, remoteStream, muted, videoOff, onAccept, onReject, onEnd, onToggleMute, onToggleVideo }) => {
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const remoteAudioRef = useRef(null);

  useEffect(() => {
    if (localVideoRef.current) localVideoRef.current.srcObject = localStream || null;
  }, [localStream]);

  useEffect(() => {
    if (call.type === "video" && remoteVideoRef.current) remoteVideoRef.current.srcObject = remoteStream || null;
    if (call.type === "audio" && remoteAudioRef.current) remoteAudioRef.current.srcObject = remoteStream || null;
  }, [remoteStream, call.type]);

  if (call.status === "idle") return null;

  const isVideo = call.type === "video";
  const isRinging = call.status === "ringing"; // incoming, not yet answered
  const isCalling = call.status === "calling"; // outgoing, waiting for answer
  const isConnected = call.status === "connected";

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] bg-base-950/95 backdrop-blur-xl flex flex-col items-center justify-between py-10 px-6"
      >
        {/* Hidden audio element carries remote audio even in video calls muted-video edge cases */}
        {isVideo && <audio ref={remoteAudioRef} autoPlay hidden />}

        {isVideo && isConnected ? (
          <div className="absolute inset-0">
            <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
            <motion.video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute bottom-28 right-5 w-28 h-40 sm:w-36 sm:h-48 rounded-2xl object-cover border-2 border-white/20 shadow-2xl"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/40 pointer-events-none" />
          </div>
        ) : null}

        {/* Top: peer info */}
        <div className="relative z-10 flex flex-col items-center gap-3 mt-6">
          <motion.div
            animate={isRinging || isCalling ? { scale: [1, 1.06, 1] } : { scale: 1 }}
            transition={{ repeat: isRinging || isCalling ? Infinity : 0, duration: 1.4 }}
            className="relative"
          >
            <span className="absolute -inset-2 rounded-full bg-gradient-to-br from-violet-500/40 to-coral-500/40 blur-xl" />
            <img
              src={call.peerUser?.avatar}
              alt=""
              className="relative w-28 h-28 rounded-full object-cover ring-4 ring-white/10"
            />
          </motion.div>
          <p className="text-xl font-display font-semibold text-mist-100">{call.peerUser?.name}</p>
          <p className="text-sm text-mist-400">
            {isRinging && `Incoming ${isVideo ? "video" : "voice"} call...`}
            {isCalling && "Calling..."}
            {isConnected && (isVideo ? "Video call" : "Voice call")}
          </p>
        </div>

        {/* Middle spacer for video mode */}
        <div className="flex-1" />

        {/* Bottom: controls */}
        <div className="relative z-10 flex items-center gap-5">
          {isRinging && (
            <>
              <button
                onClick={onReject}
                className="w-16 h-16 rounded-full bg-red-500 flex items-center justify-center text-white shadow-xl active:scale-90 transition-transform"
                title="Decline"
              >
                <PhoneOff className="w-6 h-6" />
              </button>
              <button
                onClick={onAccept}
                className="w-16 h-16 rounded-full bg-emerald-500 flex items-center justify-center text-white shadow-xl active:scale-90 transition-transform animate-pulse"
                title="Accept"
              >
                <Phone className="w-6 h-6" />
              </button>
            </>
          )}

          {(isCalling || isConnected) && (
            <>
              <button
                onClick={onToggleMute}
                className={`w-14 h-14 rounded-full flex items-center justify-center text-white shadow-lg active:scale-90 transition-transform ${
                  muted ? "bg-white/20" : "bg-white/10"
                }`}
                title={muted ? "Unmute" : "Mute"}
              >
                {muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              <button
                onClick={onEnd}
                className="w-16 h-16 rounded-full bg-red-500 flex items-center justify-center text-white shadow-xl active:scale-90 transition-transform"
                title="End call"
              >
                <PhoneOff className="w-6 h-6" />
              </button>

              {isVideo && (
                <button
                  onClick={onToggleVideo}
                  className={`w-14 h-14 rounded-full flex items-center justify-center text-white shadow-lg active:scale-90 transition-transform ${
                    videoOff ? "bg-white/20" : "bg-white/10"
                  }`}
                  title={videoOff ? "Turn camera on" : "Turn camera off"}
                >
                  {videoOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
                </button>
              )}
            </>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default CallModal;
