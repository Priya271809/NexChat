const mongoose = require("mongoose");

const reactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    emoji: { type: String, required: true },
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    conversation: { type: mongoose.Schema.Types.ObjectId, ref: "Conversation", required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    text: { type: String, default: "" },

    // media: image, video, pdf, audio (incl. voice notes), gif
    media: {
      url: { type: String },
      type: { type: String, enum: ["image", "video", "pdf", "audio", "voice", "gif", null], default: null },
      name: { type: String }, // original filename (for pdf/audio)
      duration: { type: Number }, // for voice notes / audio (seconds)
    },

    replyTo: { type: mongoose.Schema.Types.ObjectId, ref: "Message", default: null },

    reactions: [reactionSchema],

    seenBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    deliveredTo: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

    isEdited: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false }, // delete for everyone

    // If set, MongoDB automatically deletes this document once the time passes
    // (used for disappearing messages).
    expiresAt: { type: Date, default: null },
  },
  { timestamps: true }
);

messageSchema.index({ conversation: 1, createdAt: 1 });
messageSchema.index({ text: "text" });
messageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("Message", messageSchema);
