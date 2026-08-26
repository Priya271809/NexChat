import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, MessageSquarePlus, Users, Moon, Sun, Pin } from "lucide-react";
import { formatTime } from "../utils/format";
import { useTheme } from "../context/ThemeContext";

const getOtherParticipant = (convo, myId) => convo.participants.find((p) => p._id !== myId);

const Sidebar = ({
  conversations,
  allUsers,
  activeId,
  onSelect,
  onSelectUser,
  onTogglePin,
  currentUser,
  onlineUserIds,
  onNewChat,
  onNewGroup,
  onOpenProfile,
}) => {
  const [query, setQuery] = useState("");
  const { dark, toggleTheme } = useTheme();

  const filteredChats = conversations
    .filter((c) => {
      const name = c.isGroup ? c.name : getOtherParticipant(c, currentUser._id)?.name || "";
      return name.toLowerCase().includes(query.toLowerCase());
    })
    .sort((a, b) => {
      const aPinned = (a.pinnedBy || []).includes(currentUser._id);
      const bPinned = (b.pinnedBy || []).includes(currentUser._id);
      if (aPinned === bPinned) return 0;
      return aPinned ? -1 : 1;
    });

  // Users who don't have a 1-1 conversation yet -> shown below so every
  // registered user is reachable straight from the sidebar.
  const chattedUserIds = new Set(
    conversations.filter((c) => !c.isGroup).map((c) => getOtherParticipant(c, currentUser._id)?._id)
  );
  const otherUsers = (allUsers || [])
    .filter((u) => !chattedUserIds.has(u._id))
    .filter((u) => u.name.toLowerCase().includes(query.toLowerCase()));

  const nothingToShow = filteredChats.length === 0 && otherUsers.length === 0;

  return (
    <div className="w-full md:w-[360px] flex-shrink-0 flex flex-col glass-panel border-r border-white/10 h-full">
      <div className="flex items-center justify-between px-4 py-4">
        <button onClick={onOpenProfile} className="flex items-center gap-2.5 group">
          <div className="relative">
            <span className="absolute -inset-0.5 rounded-full bg-gradient-to-br from-violet-400 to-coral-400 opacity-0 group-hover:opacity-100 blur-[3px] transition-opacity duration-300" />
            <img
              src={currentUser.avatar}
              alt=""
              className="relative w-9 h-9 rounded-full object-cover ring-2 ring-violet-500/40 group-hover:ring-violet-400 transition-all"
            />
          </div>
          <span className="font-display font-semibold text-mist-100 text-lg tracking-tight">
            Nex<span className="bg-gradient-to-r from-violet-400 to-coral-400 bg-clip-text text-transparent">Chat</span>
          </span>
        </button>
        <div className="flex items-center gap-1">
          <button
            onClick={toggleTheme}
            className="w-9 h-9 rounded-full flex items-center justify-center text-mist-400 hover:bg-base-800 hover:text-mist-100 active:scale-90 transition-all"
          >
            {dark ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
          </button>
          <button
            onClick={onNewGroup}
            className="w-9 h-9 rounded-full flex items-center justify-center text-mist-400 hover:bg-base-800 hover:text-mist-100 active:scale-90 transition-all"
            title="New group"
          >
            <Users className="w-4.5 h-4.5" />
          </button>
          <button
            onClick={onNewChat}
            className="w-9 h-9 rounded-full flex items-center justify-center text-white bg-gradient-to-br from-violet-500 to-violet-600 shadow-glow active:scale-90 transition-all"
            title="New chat"
          >
            <MessageSquarePlus className="w-4.5 h-4.5" />
          </button>
        </div>
      </div>

      <div className="px-4 pb-3">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-mist-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search people & chats"
            className="w-full bg-base-800 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-mist-100 placeholder:text-mist-500 border border-transparent focus:border-violet-500/50 focus:outline-none focus:bg-base-700/60 transition-all"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar">
        {nothingToShow && (
          <p className="text-center text-sm text-mist-500 mt-10 px-6">No people found.</p>
        )}

        {filteredChats.length > 0 && (
          <div className="px-4 pt-1 pb-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-mist-500">Chats</span>
          </div>
        )}
        <AnimatePresence initial={false}>
          {filteredChats.map((c, i) => {
            const other = !c.isGroup ? getOtherParticipant(c, currentUser._id) : null;
            const isOnline = other && onlineUserIds.has(other._id);
            const name = c.isGroup ? c.name : other?.name;
            const avatar = c.isGroup ? c.avatar : other?.avatar;
            const last = c.lastMessage;
            const isPinned = (c.pinnedBy || []).includes(currentUser._id);
            const isActive = activeId === c._id;
            const isUnread =
              last && last.sender?._id !== currentUser._id && !(last.seenBy || []).includes(currentUser._id);

            return (
              <motion.div
                key={c._id}
                layout
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22, delay: Math.min(i * 0.02, 0.15), ease: "easeOut" }}
                className="group relative"
              >
                {isActive && (
                  <motion.span
                    layoutId="active-chat-bar"
                    className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-violet-400 to-coral-400"
                    transition={{ type: "spring", stiffness: 500, damping: 40 }}
                  />
                )}
                <button
                  onClick={() => onSelect(c)}
                  className={`w-full flex items-center gap-3 pl-5 pr-4 py-3 transition-colors text-left ${
                    isActive ? "bg-white/[0.06]" : "hover:bg-white/[0.04]"
                  }`}
                >
                  <div className="relative flex-shrink-0">
                    <img
                      src={avatar}
                      alt=""
                      className={`w-12 h-12 rounded-full object-cover ring-2 transition-all ${
                        isActive ? "ring-violet-400" : "ring-transparent"
                      }`}
                    />
                    {isOnline && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-400 border-2 border-base-900 shadow-[0_0_6px_rgba(52,211,153,0.8)]" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p
                        className={`text-sm truncate flex items-center gap-1.5 ${
                          isUnread ? "font-semibold text-mist-100" : "font-medium text-mist-100"
                        }`}
                      >
                        {isPinned && <Pin className="w-3 h-3 text-violet-400 flex-shrink-0" />}
                        {name}
                      </p>
                      {last && (
                        <span
                          className={`text-[11px] flex-shrink-0 ml-2 ${
                            isUnread ? "text-violet-400 font-medium" : "text-mist-500"
                          }`}
                        >
                          {formatTime(last.createdAt)}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between mt-0.5">
                      <p className={`text-xs truncate ${isUnread ? "text-mist-300" : "text-mist-500"}`}>
                        {last
                          ? `${last.sender?._id === currentUser._id ? "You: " : ""}${
                              last.isDeleted ? "Message deleted" : last.text || "📎 Attachment"
                            }`
                          : "Say hi 👋"}
                      </p>
                      {isUnread && (
                        <span className="w-2 h-2 rounded-full bg-gradient-to-br from-violet-400 to-coral-400 flex-shrink-0 ml-2" />
                      )}
                    </div>
                  </div>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onTogglePin(c._id);
                  }}
                  title={isPinned ? "Unpin chat" : "Pin chat"}
                  className={`absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center bg-base-800 border border-white/10 text-mist-400 hover:text-violet-400 transition-opacity ${
                    isPinned ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                  }`}
                >
                  <Pin className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {otherUsers.length > 0 && (
          <div className="px-4 pt-3 pb-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-mist-500">
              People on NexChat
            </span>
          </div>
        )}
        {otherUsers.map((u) => {
          const isOnline = onlineUserIds.has(u._id);
          return (
            <button
              key={u._id}
              onClick={() => onSelectUser(u)}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/[0.04] transition-colors text-left"
            >
              <div className="relative flex-shrink-0">
                <img src={u.avatar} alt="" className="w-12 h-12 rounded-full object-cover" />
                {isOnline && (
                  <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-400 border-2 border-base-900" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-mist-100 truncate">{u.name}</p>
                <p className="text-xs text-mist-500 truncate mt-0.5">{u.bio || "Tap to start chatting"}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default Sidebar;
