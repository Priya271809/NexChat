const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Message = require("../models/Message");
const Conversation = require("../models/Conversation");

// userId -> Set of socket ids (a user can have multiple tabs/devices open)
const onlineUsers = new Map();

// conversationId -> { callType, members: Map<userId, { name, avatar }> }
// Tracks who's currently inside a group call so late joiners can be told
// who's already in there and everyone can mesh-connect to each other.
const activeGroupCalls = new Map();

const addOnlineUser = (userId, socketId) => {
  if (!onlineUsers.has(userId)) onlineUsers.set(userId, new Set());
  onlineUsers.get(userId).add(socketId);
};

const removeOnlineUser = (userId, socketId) => {
  if (!onlineUsers.has(userId)) return false;
  onlineUsers.get(userId).delete(socketId);
  if (onlineUsers.get(userId).size === 0) {
    onlineUsers.delete(userId);
    return true; // fully offline now
  }
  return false;
};

module.exports = function registerSocket(io) {
  // Authenticate every socket connection using the JWT the client already has
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error("Authentication error"));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      next();
    } catch (err) {
      next(new Error("Authentication error"));
    }
  });

  io.on("connection", async (socket) => {
    const userId = socket.userId;
    addOnlineUser(userId, socket.id);

    await User.findByIdAndUpdate(userId, { status: "online" });
    socket.broadcast.emit("user:online", { userId });

    // Join a personal room (used for notifications not tied to an open chat)
    socket.join(userId);

    // ---- Join / leave a conversation room ----
    socket.on("conversation:join", (conversationId) => {
      socket.join(conversationId);
    });

    socket.on("conversation:leave", (conversationId) => {
      socket.leave(conversationId);
    });

    // ---- Typing indicator ----
    socket.on("typing:start", ({ conversationId }) => {
      socket.to(conversationId).emit("typing:start", { conversationId, userId });
    });

    socket.on("typing:stop", ({ conversationId }) => {
      socket.to(conversationId).emit("typing:stop", { conversationId, userId });
    });

    // ---- Send message ----
    socket.on("message:send", async (data, callback) => {
      try {
        const { conversationId, text, media, replyTo } = data;

        const convo = await Conversation.findById(conversationId);
        if (!convo || !convo.participants.some((p) => p.toString() === userId)) {
          return callback?.({ error: "Not a participant of this conversation" });
        }

        if (!convo.isGroup) {
          const otherId = convo.participants.map((p) => p.toString()).find((id) => id !== userId);
          if (otherId) {
            const [me, other] = await Promise.all([
              User.findById(userId).select("blockedUsers"),
              User.findById(otherId).select("blockedUsers"),
            ]);
            const iBlockedThem = me?.blockedUsers.some((id) => id.toString() === otherId);
            const theyBlockedMe = other?.blockedUsers.some((id) => id.toString() === userId);
            if (iBlockedThem || theyBlockedMe) {
              return callback?.({ error: "You can't message this user" });
            }
          }
        }

        const message = await Message.create({
          conversation: conversationId,
          sender: userId,
          text: text || "",
          media: media || null,
          replyTo: replyTo || null,
          deliveredTo: [userId],
          seenBy: [userId],
          expiresAt: convo.disappearingSeconds > 0 ? new Date(Date.now() + convo.disappearingSeconds * 1000) : null,
        });

        convo.lastMessage = message._id;
        await convo.save();

        const populated = await message.populate([
          { path: "sender", select: "name avatar" },
          { path: "replyTo", populate: { path: "sender", select: "name" } },
        ]);

        io.to(conversationId).emit("message:new", populated);
        callback?.({ success: true, message: populated });
      } catch (err) {
        callback?.({ error: err.message });
      }
    });

    // ---- Seen status ----
    socket.on("message:seen", async ({ conversationId, messageIds }) => {
      try {
        await Message.updateMany(
          { _id: { $in: messageIds } },
          { $addToSet: { seenBy: userId, deliveredTo: userId } }
        );
        io.to(conversationId).emit("message:seen", { conversationId, messageIds, userId });
      } catch (err) {
        console.error("seen error", err.message);
      }
    });

    // ---- Reactions ----
    socket.on("message:react", async ({ messageId, emoji }) => {
      try {
        const message = await Message.findById(messageId);
        if (!message) return;

        const existingIndex = message.reactions.findIndex((r) => r.user.toString() === userId);
        if (existingIndex !== -1 && message.reactions[existingIndex].emoji === emoji) {
          // same emoji tapped again -> remove reaction (toggle off)
          message.reactions.splice(existingIndex, 1);
        } else if (existingIndex !== -1) {
          message.reactions[existingIndex].emoji = emoji;
        } else {
          message.reactions.push({ user: userId, emoji });
        }

        await message.save();
        io.to(message.conversation.toString()).emit("message:react", {
          messageId,
          reactions: message.reactions,
        });
      } catch (err) {
        console.error("react error", err.message);
      }
    });

    // ---- Edit message ----
    socket.on("message:edit", async ({ messageId, text }) => {
      try {
        const message = await Message.findById(messageId);
        if (!message || message.sender.toString() !== userId) return;

        message.text = text;
        message.isEdited = true;
        await message.save();

        io.to(message.conversation.toString()).emit("message:edit", {
          messageId,
          text,
          isEdited: true,
        });
      } catch (err) {
        console.error("edit error", err.message);
      }
    });

    // ---- Delete for everyone ----
    socket.on("message:delete", async ({ messageId }) => {
      try {
        const message = await Message.findById(messageId);
        if (!message || message.sender.toString() !== userId) return;

        message.isDeleted = true;
        message.text = "";
        message.media = null;
        await message.save();

        io.to(message.conversation.toString()).emit("message:delete", { messageId });
      } catch (err) {
        console.error("delete error", err.message);
      }
    });

    // ---- Disappearing messages ----
    socket.on("conversation:setDisappearing", async ({ conversationId, seconds }) => {
      try {
        const convo = await Conversation.findById(conversationId);
        if (!convo || !convo.participants.some((p) => p.toString() === userId)) return;

        convo.disappearingSeconds = seconds;
        await convo.save();

        io.to(conversationId).emit("conversation:disappearing", { conversationId, seconds });
      } catch (err) {
        console.error("disappearing toggle error", err.message);
      }
    });

    // ---- Pin / unpin a chat (personal to each user, doesn't affect others) ----
    socket.on("conversation:togglePin", async ({ conversationId }) => {
      try {
        const convo = await Conversation.findById(conversationId);
        if (!convo || !convo.participants.some((p) => p.toString() === userId)) return;

        const alreadyPinned = convo.pinnedBy.some((id) => id.toString() === userId);
        if (alreadyPinned) {
          convo.pinnedBy = convo.pinnedBy.filter((id) => id.toString() !== userId);
        } else {
          convo.pinnedBy.push(userId);
        }
        await convo.save();

        socket.emit("conversation:pinned", { conversationId, pinned: !alreadyPinned });
      } catch (err) {
        console.error("pin toggle error", err.message);
      }
    });

    // ---- WebRTC call signaling (1-to-1 voice/video calls) ----
    // We don't persist call state server-side; the server just relays
    // offer/answer/ICE candidates between the two users' personal rooms
    // (every socket already joins a room named after its own userId).
    socket.on("call:invite", async ({ toUserId, conversationId, callType, offer }) => {
      try {
        if (!onlineUsers.has(toUserId)) {
          return socket.emit("call:unavailable", { toUserId });
        }
        const caller = await User.findById(userId).select("name avatar");
        io.to(toUserId).emit("call:invite", {
          fromUserId: userId,
          fromUser: caller,
          conversationId,
          callType,
          offer,
        });
      } catch (err) {
        console.error("call:invite error", err.message);
      }
    });

    socket.on("call:accept", ({ toUserId, answer }) => {
      io.to(toUserId).emit("call:accept", { fromUserId: userId, answer });
    });

    socket.on("call:reject", ({ toUserId, reason }) => {
      io.to(toUserId).emit("call:reject", { fromUserId: userId, reason: reason || "declined" });
    });

    socket.on("call:ice-candidate", ({ toUserId, candidate }) => {
      if (!candidate) return;
      io.to(toUserId).emit("call:ice-candidate", { fromUserId: userId, candidate });
    });

    socket.on("call:end", ({ toUserId }) => {
      io.to(toUserId).emit("call:end", { fromUserId: userId });
    });

    // ---- Group calls (mesh: every participant connects directly to every
    // other participant; the server only relays signaling + roster info) ----
    // NOTE: mesh doesn't scale — each participant uploads/downloads a stream
    // per other participant, so this is fine for small groups (roughly up to
    // 5-6 people) but would need a proper SFU media server for larger ones.
    socket.on("call:group-start", async ({ conversationId, callType }, callback) => {
      try {
        const convo = await Conversation.findById(conversationId);
        if (!convo || !convo.isGroup || !convo.participants.some((p) => p.toString() === userId)) {
          return callback?.({ error: "Not a participant of this group" });
        }

        let call = activeGroupCalls.get(conversationId);
        const isNewCall = !call;
        if (!call) {
          call = { callType, members: new Map() };
          activeGroupCalls.set(conversationId, call);
        }

        // Peers already in the call — the joiner will send *them* the offer.
        const existingParticipants = Array.from(call.members.entries())
          .filter(([id]) => id !== userId)
          .map(([id, info]) => ({ _id: id, ...info }));

        const me = await User.findById(userId).select("name avatar");
        call.members.set(userId, { name: me.name, avatar: me.avatar });
        socket.join(`groupcall:${conversationId}`);

        if (isNewCall) {
          convo.participants
            .map((p) => p.toString())
            .filter((id) => id !== userId && onlineUsers.has(id))
            .forEach((id) =>
              io.to(id).emit("call:group-ring", { conversationId, callType: call.callType, fromUser: me })
            );
        } else {
          socket
            .to(`groupcall:${conversationId}`)
            .emit("call:group-peer-joined", { conversationId, peerId: userId, peerUser: me });
        }

        callback?.({ callType: call.callType, participants: existingParticipants });
      } catch (err) {
        callback?.({ error: err.message });
      }
    });

    socket.on("call:group-join", async ({ conversationId }, callback) => {
      try {
        const call = activeGroupCalls.get(conversationId);
        if (!call) return callback?.({ error: "This call has ended" });

        const existingParticipants = Array.from(call.members.entries())
          .filter(([id]) => id !== userId)
          .map(([id, info]) => ({ _id: id, ...info }));

        const me = await User.findById(userId).select("name avatar");
        call.members.set(userId, { name: me.name, avatar: me.avatar });
        socket.join(`groupcall:${conversationId}`);

        socket
          .to(`groupcall:${conversationId}`)
          .emit("call:group-peer-joined", { conversationId, peerId: userId, peerUser: me });

        callback?.({ callType: call.callType, participants: existingParticipants });
      } catch (err) {
        callback?.({ error: err.message });
      }
    });

    socket.on("call:group-offer", ({ conversationId, toUserId, offer }) => {
      io.to(toUserId).emit("call:group-offer", { conversationId, fromUserId: userId, offer });
    });

    socket.on("call:group-answer", ({ conversationId, toUserId, answer }) => {
      io.to(toUserId).emit("call:group-answer", { conversationId, fromUserId: userId, answer });
    });

    socket.on("call:group-ice-candidate", ({ conversationId, toUserId, candidate }) => {
      if (!candidate) return;
      io.to(toUserId).emit("call:group-ice-candidate", { conversationId, fromUserId: userId, candidate });
    });

    const leaveGroupCall = (conversationId) => {
      const call = activeGroupCalls.get(conversationId);
      if (!call || !call.members.has(userId)) return;
      call.members.delete(userId);
      socket.leave(`groupcall:${conversationId}`);
      socket.to(`groupcall:${conversationId}`).emit("call:group-peer-left", { conversationId, peerId: userId });
      if (call.members.size === 0) activeGroupCalls.delete(conversationId);
    };

    socket.on("call:group-leave", ({ conversationId }) => leaveGroupCall(conversationId));

    // ---- Disconnect ----
    socket.on("disconnect", async () => {
      const fullyOffline = removeOnlineUser(userId, socket.id);
      if (fullyOffline) {
        await User.findByIdAndUpdate(userId, { status: "offline", lastSeen: new Date() });
        socket.broadcast.emit("user:offline", { userId, lastSeen: new Date() });

        // Also drop them out of any group call they were in.
        for (const [conversationId, call] of activeGroupCalls) {
          if (call.members.has(userId)) {
            call.members.delete(userId);
            io.to(`groupcall:${conversationId}`).emit("call:group-peer-left", { conversationId, peerId: userId });
            if (call.members.size === 0) activeGroupCalls.delete(conversationId);
          }
        }
      }
    });
  });
};
