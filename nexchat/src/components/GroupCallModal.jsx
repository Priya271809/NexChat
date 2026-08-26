import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Phone, PhoneOff, Video, VideoOff, Mic, MicOff, Users } from "lucide-react";

const Tile = ({ user, stream, isSelf, isVideo, videoOff }) => {
  const videoRef = useRef(null);
  const audioRef = useRef(null);

  useEffect(() => {
    if (isVideo && videoRef.current) videoRef.current.srcObject = stream || null;
    if (!isVideo && audioRef.current) audioRef.current.srcObject = stream || null;
  }, [stream, isVideo]);

  const showVideo = isVideo && stream && !(isSelf && videoOff);

  return (
    <div className="relative rounded-2xl overflow-hidden bg-base-800 aspect-square flex items-center justify-center">
      {isVideo && !isSelf && <audio ref={audioRef} autoPlay hidden={showVideo} />}
      {showVideo ? (
        <video ref={videoRef} autoPlay playsInline muted={isSelf} className="w-full h-full object-cover" />
      ) : (
        <img src={user?.avatar} alt="" className="w-16 h-16 rounded-full object-cover" />
      )}
      <span className="absolute bottom-1.5 left-2 text-[11px] text-white/90 bg-black/40 px-2 py-0.5 rounded-full backdrop-blur-sm">
        {isSelf ? "You" : user?.name || "Connecting..."}
      </span>
    </div>
  );
};

const GroupCallModal = ({
  call,
  localStream,
  peers,
  currentUser,
  muted,
  videoOff,
  onLeave,
  onToggleMute,
  onToggleVideo,
}) => {
  if (call.status === "idle") return null;
  const isVideo = call.type === "video";
  const peerEntries = Object.entries(peers);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] bg-base-950/97 backdrop-blur-xl flex flex-col py-6 px-4"
      >
        <div className="flex items-center justify-center gap-2 text-mist-300 text-sm mb-4">
          <Users className="w-4 h-4" />
          Group {isVideo ? "video" : "voice"} call · {peerEntries.length + 1} in call
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-3xl mx-auto">
            <Tile user={currentUser} stream={localStream} isSelf isVideo={isVideo} videoOff={videoOff} />
            {peerEntries.map(([peerId, p]) => (
              <Tile key={peerId} user={p.user} stream={p.stream} isVideo={isVideo} videoOff={false} />
            ))}
          </div>
        </div>

        <div className="flex items-center justify-center gap-5 pt-6">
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
            onClick={onLeave}
            className="w-16 h-16 rounded-full bg-red-500 flex items-center justify-center text-white shadow-xl active:scale-90 transition-transform"
            title="Leave call"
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
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export const GroupCallRingModal = ({ incomingCall, onAccept, onDecline }) => {
  if (!incomingCall) return null;
  const isVideo = incomingCall.callType === "video";

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] bg-base-950/95 backdrop-blur-xl flex flex-col items-center justify-between py-10 px-6"
      >
        <div className="flex-1" />
        <div className="flex flex-col items-center gap-3">
          <motion.div
            animate={{ scale: [1, 1.06, 1] }}
            transition={{ repeat: Infinity, duration: 1.4 }}
            className="relative"
          >
            <span className="absolute -inset-2 rounded-full bg-gradient-to-br from-violet-500/40 to-coral-500/40 blur-xl" />
            <img
              src={incomingCall.fromUser?.avatar}
              alt=""
              className="relative w-28 h-28 rounded-full object-cover ring-4 ring-white/10"
            />
          </motion.div>
          <p className="text-xl font-display font-semibold text-mist-100">{incomingCall.fromUser?.name}</p>
          <p className="text-sm text-mist-400">Incoming group {isVideo ? "video" : "voice"} call...</p>
        </div>
        <div className="flex-1" />
        <div className="flex items-center gap-5">
          <button
            onClick={onDecline}
            className="w-16 h-16 rounded-full bg-red-500 flex items-center justify-center text-white shadow-xl active:scale-90 transition-transform"
            title="Decline"
          >
            <PhoneOff className="w-6 h-6" />
          </button>
          <button
            onClick={onAccept}
            className="w-16 h-16 rounded-full bg-emerald-500 flex items-center justify-center text-white shadow-xl active:scale-90 transition-transform animate-pulse"
            title="Join"
          >
            <Phone className="w-6 h-6" />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default GroupCallModal;
