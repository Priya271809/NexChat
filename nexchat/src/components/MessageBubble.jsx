import { useState } from "react";
import { motion } from "framer-motion";
import { Reply, Pencil, Trash2, SmilePlus, FileText, Check, CheckCheck, Play, Pause } from "lucide-react";
import { formatTime } from "../utils/format";

const QUICK_EMOJIS = ["❤️", "😂", "👍", "😮", "😢", "🙏"];

const AudioPlayer = ({ src, isVoice }) => {
  const [playing, setPlaying] = useState(false);
  const [audio] = useState(() => new Audio(src));

  const toggle = () => {
    if (playing) audio.pause();
    else audio.play();
    setPlaying((p) => !p);
  };

  audio.onended = () => setPlaying(false);

  return (
    <div className="flex items-center gap-2.5 min-w-[180px] py-1">
      <button
        onClick={toggle}
        className="w-9 h-9 rounded-full bg-violet-500 flex items-center justify-center flex-shrink-0 text-white"
      >
        {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
      </button>
      <div className="flex-1 flex items-center gap-0.5 h-6">
        {Array.from({ length: 22 }).map((_, i) => (
          <span
            key={i}
            className={`w-0.5 rounded-full bg-current opacity-60 ${playing ? "voice-bar" : ""}`}
            style={{ height: `${6 + ((i * 37) % 16)}px`, animationDelay: `${i * 0.05}s` }}
          />
        ))}
      </div>
      {isVoice && <span className="text-[10px] opacity-60">voice</span>}
    </div>
  );
};

const MediaContent = ({ media }) => {
  if (!media?.url) return null;
  switch (media.type) {
    case "image":
    case "gif":
      return (
        <img
          src={media.url}
          alt="attachment"
          className="rounded-xl max-w-[240px] max-h-[280px] object-cover cursor-pointer"
          onClick={() => window.open(media.url, "_blank")}
        />
      );
    case "video":
      return <video src={media.url} controls className="rounded-xl max-w-[260px] max-h-[300px]" />;
    case "audio":
    case "voice":
      return <AudioPlayer src={media.url} isVoice={media.type === "voice"} />;
    case "pdf":
      return (
        <a
          href={media.url}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2.5 bg-black/10 rounded-xl px-3 py-2.5 hover:bg-black/20 transition-colors"
        >
          <FileText className="w-6 h-6 flex-shrink-0" />
          <span className="text-sm truncate max-w-[160px]">{media.name || "Document.pdf"}</span>
        </a>
      );
    default:
      return null;
  }
};

const MessageBubble = ({ message, isOwn, showSender, isGroup, onReply, onEdit, onDelete, onReact }) => {
  const [showActions, setShowActions] = useState(false);
  const [showEmojiRow, setShowEmojiRow] = useState(false);

  if (message.isDeleted) {
    return (
      <div className={`flex ${isOwn ? "justify-end" : "justify-start"} px-4 py-0.5`}>
        <div className="italic text-xs text-mist-500 bg-base-800/60 rounded-2xl px-4 py-2.5">
          This message was deleted
        </div>
      </div>
    );
  }

  const groupedReactions = (message.reactions || []).reduce((acc, r) => {
    acc[r.emoji] = (acc[r.emoji] || 0) + 1;
    return acc;
  }, {});

  const seenCount = (message.seenBy || []).length;
  const isSeenByOthers = seenCount > 1;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className={`flex ${isOwn ? "justify-end" : "justify-start"} px-4 py-0.5 group`}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => {
        setShowActions(false);
        setShowEmojiRow(false);
      }}
    >
      <div className={`flex items-end gap-2 max-w-[78%] ${isOwn ? "flex-row-reverse" : ""}`}>
        {showSender && !isOwn && isGroup && (
          <img src={message.sender?.avatar} alt="" className="w-6 h-6 rounded-full mb-1 flex-shrink-0" />
        )}

        <div className="relative">
          {/* hover action bar */}
          {showActions && (
            <div
              className={`absolute -top-9 ${isOwn ? "right-0" : "left-0"} flex items-center gap-0.5 bg-base-800 border border-base-600 rounded-full px-1.5 py-1 shadow-lg z-10 animate-pop-in`}
            >
              <button
                onClick={() => setShowEmojiRow((s) => !s)}
                className="p-1.5 rounded-full hover:bg-base-700 text-mist-300"
                title="React"
              >
                <SmilePlus className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onReply(message)}
                className="p-1.5 rounded-full hover:bg-base-700 text-mist-300"
                title="Reply"
              >
                <Reply className="w-3.5 h-3.5" />
              </button>
              {isOwn && message.text && (
                <button
                  onClick={() => onEdit(message)}
                  className="p-1.5 rounded-full hover:bg-base-700 text-mist-300"
                  title="Edit"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              )}
              {isOwn && (
                <button
                  onClick={() => onDelete(message)}
                  className="p-1.5 rounded-full hover:bg-base-700 text-coral-400"
                  title="Delete for everyone"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {showEmojiRow && (
            <div
              className={`absolute -top-9 ${isOwn ? "right-0" : "left-0"} flex items-center gap-1 bg-base-800 border border-base-600 rounded-full px-2 py-1.5 shadow-lg z-20 animate-pop-in`}
            >
              {QUICK_EMOJIS.map((e) => (
                <button
                  key={e}
                  onClick={() => {
                    onReact(message, e);
                    setShowEmojiRow(false);
                  }}
                  className="text-base hover:scale-125 transition-transform"
                >
                  {e}
                </button>
              ))}
            </div>
          )}

          {showSender && !isOwn && isGroup && (
            <p className="text-[11px] font-medium text-violet-400 mb-0.5 ml-1">{message.sender?.name}</p>
          )}

          <div
            className={`rounded-2xl px-3.5 py-2.5 transition-transform ${
              isOwn
                ? "bg-gradient-to-br from-violet-500 to-violet-600 text-white rounded-br-md shadow-md shadow-violet-500/20"
                : "bg-base-800 text-mist-100 rounded-bl-md shadow-sm shadow-black/20"
            }`}
          >
            {message.replyTo && (
              <div
                className={`text-xs rounded-lg px-2.5 py-1.5 mb-1.5 border-l-2 ${
                  isOwn ? "bg-white/10 border-white/40" : "bg-black/20 border-violet-400"
                }`}
              >
                <p className="font-medium opacity-80">{message.replyTo.sender?.name || "Message"}</p>
                <p className="opacity-60 truncate max-w-[200px]">
                  {message.replyTo.text || (message.replyTo.media ? "📎 Attachment" : "")}
                </p>
              </div>
            )}

            <MediaContent media={message.media} />

            {message.text && <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">{message.text}</p>}

            <div className={`flex items-center gap-1 mt-1 ${isOwn ? "justify-end" : "justify-start"}`}>
              {message.isEdited && <span className="text-[10px] opacity-60">edited</span>}
              <span className="text-[10px] opacity-60">{formatTime(message.createdAt)}</span>
              {isOwn &&
                (isSeenByOthers ? (
                  <CheckCheck className="w-3.5 h-3.5 text-sky-300" />
                ) : (
                  <Check className="w-3.5 h-3.5 opacity-60" />
                ))}
            </div>
          </div>

          {Object.keys(groupedReactions).length > 0 && (
            <div className={`flex gap-1 mt-1 ${isOwn ? "justify-end" : "justify-start"}`}>
              {Object.entries(groupedReactions).map(([emoji, count]) => (
                <span
                  key={emoji}
                  className="text-xs bg-base-800 border border-base-600 rounded-full px-1.5 py-0.5 flex items-center gap-0.5"
                >
                  {emoji} {count > 1 && <span className="text-[10px] text-mist-400">{count}</span>}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default MessageBubble;
