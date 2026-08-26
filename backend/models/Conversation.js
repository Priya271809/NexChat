const mongoose = require("mongoose");

const conversationSchema = new mongoose.Schema(
  {
    isGroup: { type: Boolean, default: false },
    name: { type: String, trim: true }, // group name (only for groups)
    avatar: { type: String }, // group icon
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }],
    admins: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }], // group admins
    lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: "Message" },

    // Disappearing messages: duration in seconds new messages should live for. 0 = off.
    disappearingSeconds: { type: Number, default: 0 },

    // Users who have pinned this conversation to the top of their sidebar.
    pinnedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Conversation", conversationSchema);
