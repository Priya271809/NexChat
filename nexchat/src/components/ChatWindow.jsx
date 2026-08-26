import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Search, MoreVertical, X, Timer, Pin, PinOff, Check, Phone, Video, ShieldOff, ShieldCheck, Flag } from "lucide-react";
import toast from "react-hot-toast";
import MessageBubble from "./MessageBubble";
import MessageInput from "./MessageInput";
import TypingDots from "./TypingDots";
import ReportUserModal from "./ReportUserModal";
import { groupMessagesByDay, formatLastSeen } from "../utils/format";
import api from "../api/axios";

const getOtherParticipant = (convo, myId) => convo.participants.find((p) => p._id !== myId);

const DISAPPEARING_OPTIONS = [
  { label: "Off", seconds: 0 },
  { label: "24 hours", seconds: 86400 },
  { label: "7 days", seconds: 7 * 86400 },
  { label: "90 days", seconds: 90 * 86400 },
];

const ChatWindow = ({
  conversation,
  messages,
  currentUser,
  onlineUserIds,
  typingUsers,
  onSend,
  onReact,
  onEdit,
  onDelete,
  onTyping,
  onSetDisappearing,
  onTogglePin,
  onBack,
  onStartCall,
  onStartGroupCall,
  isMobile,
}) => {
  const [replyingTo, setReplyingTo] = useState(null);
  const [editingMessage, setEditingMessage] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [blockLoading, setBlockLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  useEffect(() => {
    setReplyingTo(null);
    setEditingMessage(null);
    setSearchOpen(false);
    setSearchQuery("");
    setSearchResults(null);
    setMenuOpen(false);
    setReportOpen(false);
  }, [conversation?._id]);

  useEffect(() => {
    if (conversation?.isGroup) return;
    const otherId = conversation && !conversation.isGroup
      ? conversation.participants.find((p) => p._id !== currentUser._id)?._id
      : null;
    if (!otherId) return;
    api
      .get("/users/blocked")
      .then((res) => setIsBlocked(res.data.some((u) => u._id === otherId)))
      .catch(() => {});
  }, [conversation?._id]);

  useEffect(() => {
    if (!searchOpen || !searchQuery.trim()) {
      setSearchResults(null);
      return;
    }
    const t = setTimeout(async () => {
      const res = await api.get(`/messages/search/${conversation._id}`, { params: { query: searchQuery } });
      setSearchResults(res.data);
    }, 300);
    return () => clearTimeout(t);
  }, [searchQuery, searchOpen, conversation?._id]);

  if (!conversation) {
    return (
      <div className="hidden md:flex flex-1 items-center justify-center bg-base-950/40 text-mist-500">
        <p>Select a conversation to start chatting</p>
      </div>
    );
  }

  const other = !conversation.isGroup ? getOtherParticipant(conversation, currentUser._id) : null;
  const isOnline = other && onlineUserIds.has(other._id);
  const isTyping = typingUsers?.has(conversation._id);
  const displayList = searchResults !== null ? searchResults : messages;
  const dayGroups = groupMessagesByDay(displayList);
  const isPinned = (conversation.pinnedBy || []).includes(currentUser._id);

  const handleSend = (payload) => {
    onSend({ ...payload, replyTo: replyingTo?._id || null });
    setReplyingTo(null);
  };

  const handleToggleBlock = async () => {
    if (!other) return;
    setBlockLoading(true);
    try {
      if (isBlocked) {
        await api.post(`/users/${other._id}/unblock`);
        setIsBlocked(false);
        toast.success(`Unblocked ${other.name}`);
      } else {
        await api.post(`/users/${other._id}/block`);
        setIsBlocked(true);
        toast.success(`Blocked ${other.name}`);
      }
      setMenuOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Something went wrong");
    } finally {
      setBlockLoading(false);
    }
  };

  const handleCall = (type) => {
    if (conversation.isGroup) {
      onStartGroupCall?.(conversation._id, type);
      return;
    }
    onStartCall?.(other, conversation._id, type);
  };

  return (
    <motion.div
      key={conversation._id}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className="flex-1 flex flex-col bg-base-950/40 min-w-0 relative"
    >
      <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10 glass-panel z-10">
        {isMobile && (
          <button onClick={onBack} className="text-mist-400 hover:text-mist-100 active:scale-90 transition-transform">
            <ArrowLeft className="w-5 h-5" />
          </button>
        )}
        <div className="relative flex-shrink-0">
          <img
            src={conversation.isGroup ? conversation.avatar : other?.avatar}
            alt=""
            className="w-10 h-10 rounded-full object-cover ring-2 ring-violet-500/30"
          />
          {isOnline && !conversation.isGroup && (
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-base-900" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-mist-100 truncate">
            {conversation.isGroup ? conversation.name : other?.name}
          </p>
          <p className="text-xs text-mist-500 truncate flex items-center gap-1">
            {conversation.disappearingSeconds > 0 && <Timer className="w-3 h-3 text-violet-400 flex-shrink-0" />}
            {conversation.isGroup ? (
              `${conversation.participants.length} members`
            ) : isTyping ? (
              <span className="text-violet-400 font-medium">typing...</span>
            ) : isOnline ? (
              <span className="text-emerald-400">online</span>
            ) : (
              `last seen ${formatLastSeen(other?.lastSeen)}`
            )}
          </p>
        </div>
        <button
          onClick={() => handleCall("voice")}
          className="w-9 h-9 rounded-full flex items-center justify-center text-mist-400 hover:bg-base-800 hover:text-violet-400 active:scale-90 transition-all"
          title="Voice call"
        >
          <Phone className="w-4.5 h-4.5" />
        </button>
        <button
          onClick={() => handleCall("video")}
          className="w-9 h-9 rounded-full flex items-center justify-center text-mist-400 hover:bg-base-800 hover:text-violet-400 active:scale-90 transition-all"
          title="Video call"
        >
          <Video className="w-4.5 h-4.5" />
        </button>
        <button
          onClick={() => setSearchOpen((s) => !s)}
          className="w-9 h-9 rounded-full flex items-center justify-center text-mist-400 hover:bg-base-800 hover:text-mist-100 active:scale-90 transition-all"
        >
          {searchOpen ? <X className="w-4.5 h-4.5" /> : <Search className="w-4.5 h-4.5" />}
        </button>
        <div className="relative">
          <button
            onClick={() => setMenuOpen((m) => !m)}
            className="w-9 h-9 rounded-full flex items-center justify-center text-mist-400 hover:bg-base-800 hover:text-mist-100 active:scale-90 transition-all"
          >
            <MoreVertical className="w-4.5 h-4.5" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-11 w-56 glass-panel border border-white/10 rounded-2xl shadow-xl overflow-hidden z-30 animate-pop-in">
              <button
                onClick={() => {
                  onTogglePin(conversation._id);
                  setMenuOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-4 py-3 text-sm text-mist-100 hover:bg-white/5 text-left"
              >
                {isPinned ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />}
                {isPinned ? "Unpin chat" : "Pin chat"}
              </button>
              <div className="px-4 pt-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wide text-mist-500">
                Disappearing messages
              </div>
              {DISAPPEARING_OPTIONS.map((opt) => {
                const active = (conversation.disappearingSeconds || 0) === opt.seconds;
                return (
                  <button
                    key={opt.seconds}
                    onClick={() => {
                      onSetDisappearing(conversation._id, opt.seconds);
                      setMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-4 py-2.5 text-sm text-mist-100 hover:bg-white/5 text-left"
                  >
                    {opt.label}
                    {active && <Check className="w-4 h-4 text-violet-400" />}
                  </button>
                );
              })}
              {!conversation.isGroup && other && (
                <>
                  <div className="h-px bg-white/10 my-1" />
                  <button
                    onClick={handleToggleBlock}
                    disabled={blockLoading}
                    className="w-full flex items-center gap-2.5 px-4 py-3 text-sm text-mist-100 hover:bg-white/5 text-left disabled:opacity-60"
                  >
                    {isBlocked ? <ShieldCheck className="w-4 h-4" /> : <ShieldOff className="w-4 h-4" />}
                    {isBlocked ? `Unblock ${other.name}` : `Block ${other.name}`}
                  </button>
                  <button
                    onClick={() => {
                      setReportOpen(true);
                      setMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-3 text-sm text-coral-400 hover:bg-white/5 text-left"
                  >
                    <Flag className="w-4 h-4" />
                    Report {other.name}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {searchOpen && (
        <div className="px-4 py-2 border-b border-white/10 glass-panel">
          <input
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search in this conversation"
            className="w-full bg-base-800 rounded-xl px-3.5 py-2 text-sm text-mist-100 placeholder:text-mist-500 focus:outline-none"
          />
        </div>
      )}

      <div className="flex-1 overflow-y-auto py-3 no-scrollbar">
        {dayGroups.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-mist-500 gap-2">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-violet-500/20 to-coral-500/20 flex items-center justify-center text-2xl">
              💬
            </div>
            <p className="text-sm">{searchResults !== null ? "No messages found" : "No messages yet — say hi 👋"}</p>
          </div>
        )}
        {dayGroups.map((group) => (
          <div key={group.day}>
            <div className="flex justify-center my-3">
              <span className="text-[11px] text-mist-500 bg-base-800/80 backdrop-blur-sm px-3 py-1 rounded-full border border-white/5">
                {group.label}
              </span>
            </div>
            {group.messages.map((msg, idx) => {
              const prev = group.messages[idx - 1];
              const showSender = !prev || prev.sender?._id !== msg.sender?._id;
              return (
                <MessageBubble
                  key={msg._id}
                  message={msg}
                  isOwn={msg.sender?._id === currentUser._id}
                  showSender={showSender}
                  isGroup={conversation.isGroup}
                  onReply={setReplyingTo}
                  onEdit={setEditingMessage}
                  onDelete={onDelete}
                  onReact={onReact}
                />
              );
            })}
          </div>
        ))}
        {isTyping && (
          <div className="px-4 py-1">
            <TypingDots />
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {isBlocked ? (
        <div className="px-4 py-4 border-t border-white/10 text-center text-sm text-mist-500">
          You've blocked {other?.name}. Unblock them to send messages.
        </div>
      ) : (
        <MessageInput
          onSend={handleSend}
          replyingTo={replyingTo}
          onCancelReply={() => setReplyingTo(null)}
          editingMessage={editingMessage}
          onCancelEdit={() => setEditingMessage(null)}
          onSubmitEdit={(id, text) => {
            onEdit(id, text);
            setEditingMessage(null);
          }}
          onTyping={(isTyping) => onTyping(conversation._id, isTyping)}
        />
      )}

      {!conversation.isGroup && other && (
        <ReportUserModal open={reportOpen} onClose={() => setReportOpen(false)} targetUser={other} />
      )}
    </motion.div>
  );
};

export default ChatWindow;
