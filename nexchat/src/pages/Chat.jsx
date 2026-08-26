import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { useCall } from "../hooks/useCall";
import { useGroupCall } from "../hooks/useGroupCall";
import api from "../api/axios";
import Sidebar from "../components/Sidebar";
import ChatWindow from "../components/ChatWindow";
import CallModal from "../components/CallModal";
import GroupCallModal, { GroupCallRingModal } from "../components/GroupCallModal";
import MeshBackground from "../components/MeshBackground";
import NewChatModal from "../components/NewChatModal";
import GroupCreateModal from "../components/GroupCreateModal";
import ProfileModal from "../components/ProfileModal";
import { requestNotificationPermission, showBrowserNotification, playNotificationSound } from "../utils/notifications";

const Chat = () => {
  const { user } = useAuth();
  const { socket, onlineUserIds } = useSocket();
  const {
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
  } = useCall(socket, user, onlineUserIds);
  const {
    call: groupCall,
    localStream: groupLocalStream,
    peers: groupPeers,
    incomingCall: incomingGroupCall,
    muted: groupMuted,
    videoOff: groupVideoOff,
    startGroupCall,
    acceptGroupCall,
    declineGroupCall,
    leaveGroupCall,
    toggleMute: toggleGroupMute,
    toggleVideo: toggleGroupVideo,
  } = useGroupCall(socket, user);

  const [conversations, setConversations] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [typingUsers, setTypingUsers] = useState(new Set());
  const [showNewChat, setShowNewChat] = useState(false);
  const [showNewGroup, setShowNewGroup] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [mobileShowChat, setMobileShowChat] = useState(false);

  const activeRef = useRef(active);
  activeRef.current = active;

  // ---- Initial load ----
  useEffect(() => {
    requestNotificationPermission();
    api.get("/conversations").then((res) => setConversations(res.data));
    api.get("/users").then((res) => setAllUsers(res.data));
  }, []);

  // ---- Load messages when active conversation changes ----
  useEffect(() => {
    if (!active) return;
    api.get(`/messages/${active._id}`).then((res) => setMessages(res.data));

    if (socket) {
      socket.emit("conversation:join", active._id);
      return () => socket.emit("conversation:leave", active._id);
    }
  }, [active, socket]);

  // ---- Mark visible messages as seen ----
  useEffect(() => {
    if (!active || !socket || messages.length === 0) return;
    const unseenIds = messages.filter((m) => !m.seenBy?.includes(user._id)).map((m) => m._id);
    if (unseenIds.length > 0) {
      socket.emit("message:seen", { conversationId: active._id, messageIds: unseenIds });
    }
  }, [active, messages, socket, user._id]);

  const upsertConversationOrder = useCallback((conversationId, lastMessage) => {
    setConversations((prev) => {
      const idx = prev.findIndex((c) => c._id === conversationId);
      if (idx === -1) return prev;
      const updated = { ...prev[idx], lastMessage };
      const rest = prev.filter((c) => c._id !== conversationId);
      return [updated, ...rest];
    });
  }, []);

  // ---- Socket listeners ----
  useEffect(() => {
    if (!socket) return;

    const onNewMessage = (message) => {
      if (activeRef.current?._id === message.conversation) {
        setMessages((prev) => [...prev, message]);
      }
      upsertConversationOrder(message.conversation, message);

      if (message.sender._id !== user._id) {
        playNotificationSound();
        showBrowserNotification(message.sender.name, message.text || "Sent an attachment", message.sender.avatar);
      }
    };

    const onTypingStart = ({ conversationId }) => {
      setTypingUsers((prev) => new Set(prev).add(conversationId));
    };
    const onTypingStop = ({ conversationId }) => {
      setTypingUsers((prev) => {
        const next = new Set(prev);
        next.delete(conversationId);
        return next;
      });
    };

    const onSeen = ({ messageIds, userId }) => {
      setMessages((prev) =>
        prev.map((m) => (messageIds.includes(m._id) ? { ...m, seenBy: [...new Set([...(m.seenBy || []), userId])] } : m))
      );
    };

    const onReact = ({ messageId, reactions }) => {
      setMessages((prev) => prev.map((m) => (m._id === messageId ? { ...m, reactions } : m)));
    };

    const onEdit = ({ messageId, text, isEdited }) => {
      setMessages((prev) => prev.map((m) => (m._id === messageId ? { ...m, text, isEdited } : m)));
    };

    const onDelete = ({ messageId }) => {
      setMessages((prev) => prev.map((m) => (m._id === messageId ? { ...m, isDeleted: true, text: "", media: null } : m)));
    };

    const onDisappearing = ({ conversationId, seconds }) => {
      setConversations((prev) => prev.map((c) => (c._id === conversationId ? { ...c, disappearingSeconds: seconds } : c)));
      setActive((prev) => (prev?._id === conversationId ? { ...prev, disappearingSeconds: seconds } : prev));
    };

    const onPinned = ({ conversationId, pinned }) => {
      setConversations((prev) =>
        prev.map((c) => {
          if (c._id !== conversationId) return c;
          const pinnedBy = pinned
            ? [...new Set([...(c.pinnedBy || []), user._id])]
            : (c.pinnedBy || []).filter((id) => id !== user._id);
          return { ...c, pinnedBy };
        })
      );
    };

    socket.on("message:new", onNewMessage);
    socket.on("typing:start", onTypingStart);
    socket.on("typing:stop", onTypingStop);
    socket.on("message:seen", onSeen);
    socket.on("message:react", onReact);
    socket.on("message:edit", onEdit);
    socket.on("message:delete", onDelete);
    socket.on("conversation:disappearing", onDisappearing);
    socket.on("conversation:pinned", onPinned);

    return () => {
      socket.off("message:new", onNewMessage);
      socket.off("typing:start", onTypingStart);
      socket.off("typing:stop", onTypingStop);
      socket.off("message:seen", onSeen);
      socket.off("message:react", onReact);
      socket.off("message:edit", onEdit);
      socket.off("message:delete", onDelete);
      socket.off("conversation:disappearing", onDisappearing);
      socket.off("conversation:pinned", onPinned);
    };
  }, [socket, user._id, upsertConversationOrder]);

  const openConversation = (convo) => {
    setActive(convo);
    setMobileShowChat(true);
  };

  const handleStartOneToOne = async (otherUser) => {
    try {
      const res = await api.post("/conversations/one-to-one", { userId: otherUser._id });
      setConversations((prev) => {
        const exists = prev.some((c) => c._id === res.data._id);
        return exists ? prev : [res.data, ...prev];
      });
      openConversation(res.data);
      setShowNewChat(false);
    } catch {
      toast.error("Could not start chat");
    }
  };

  const handleGroupCreated = (group) => {
    setConversations((prev) => [group, ...prev]);
    openConversation(group);
  };

  const handleSend = (payload) => {
    if (!socket || !active) return;
    socket.emit("message:send", { conversationId: active._id, ...payload }, (res) => {
      if (res?.error) toast.error(res.error);
    });
  };

  const handleReact = (message, emoji) => {
    socket?.emit("message:react", { messageId: message._id, emoji });
  };

  const handleEdit = (messageId, text) => {
    socket?.emit("message:edit", { messageId, text });
  };

  const handleDelete = (message) => {
    socket?.emit("message:delete", { messageId: message._id });
  };

  const handleTyping = (conversationId, isTyping) => {
    socket?.emit(isTyping ? "typing:start" : "typing:stop", { conversationId });
  };

  const handleSetDisappearing = (conversationId, seconds) => {
    socket?.emit("conversation:setDisappearing", { conversationId, seconds });
  };

  const handleTogglePin = (conversationId) => {
    socket?.emit("conversation:togglePin", { conversationId });
  };

  return (
    <div className="h-screen w-full relative bg-base-950 overflow-hidden">
      <MeshBackground />
      <div className="relative z-10 h-full w-full flex">
        <div className={`${mobileShowChat ? "hidden md:flex" : "flex"} w-full md:w-auto`}>
        <Sidebar
          conversations={conversations}
          allUsers={allUsers}
          activeId={active?._id}
          onSelect={openConversation}
          onSelectUser={handleStartOneToOne}
          onTogglePin={handleTogglePin}
          currentUser={user}
          onlineUserIds={onlineUserIds}
          onNewChat={() => setShowNewChat(true)}
          onNewGroup={() => setShowNewGroup(true)}
          onOpenProfile={() => setShowProfile(true)}
        />
      </div>

      <div className={`${mobileShowChat ? "flex" : "hidden md:flex"} flex-1 min-w-0`}>
        <ChatWindow
          conversation={active}
          messages={messages}
          currentUser={user}
          onlineUserIds={onlineUserIds}
          typingUsers={typingUsers}
          onSend={handleSend}
          onReact={handleReact}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onTyping={handleTyping}
          onSetDisappearing={handleSetDisappearing}
          onTogglePin={handleTogglePin}
          onBack={() => setMobileShowChat(false)}
          onStartCall={startCall}
          onStartGroupCall={startGroupCall}
          isMobile
        />
      </div>

      <NewChatModal open={showNewChat} onClose={() => setShowNewChat(false)} onSelectUser={handleStartOneToOne} />
      <GroupCreateModal open={showNewGroup} onClose={() => setShowNewGroup(false)} onCreated={handleGroupCreated} />
      <ProfileModal open={showProfile} onClose={() => setShowProfile(false)} />
      <CallModal
        call={call}
        localStream={localStream}
        remoteStream={remoteStream}
        muted={muted}
        videoOff={videoOff}
        onAccept={acceptCall}
        onReject={rejectCall}
        onEnd={endCall}
        onToggleMute={toggleMute}
        onToggleVideo={toggleVideo}
      />
      <GroupCallModal
        call={groupCall}
        localStream={groupLocalStream}
        peers={groupPeers}
        currentUser={user}
        muted={groupMuted}
        videoOff={groupVideoOff}
        onLeave={leaveGroupCall}
        onToggleMute={toggleGroupMute}
        onToggleVideo={toggleGroupVideo}
      />
      <GroupCallRingModal
        incomingCall={incomingGroupCall}
        onAccept={acceptGroupCall}
        onDecline={declineGroupCall}
      />
      </div>
    </div>
  );
};

export default Chat;
