const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    username: {
      type: String,
      unique: true,
      sparse: true, // allows multiple docs without a username during migration
      lowercase: true,
      trim: true,
      minlength: 3,
      maxlength: 20,
      match: /^[a-z0-9_.]+$/,
    },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: null },
    password: { type: String }, // not required for Google sign-in users
    googleId: { type: String },
    avatar: {
      type: String,
      default: "https://api.dicebear.com/7.x/initials/svg?seed=User",
    },
    bio: { type: String, default: "Hey there! I am using NexChat.", maxlength: 150 },
    status: {
      type: String,
      enum: ["online", "offline"],
      default: "offline",
    },
    lastSeen: { type: Date, default: Date.now },

    // ---- Email verification (OTP) ----
    isVerified: { type: Boolean, default: false },
    otpHash: { type: String, default: null },
    otpExpires: { type: Date, default: null },

    // ---- Block / report ----
    blockedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

    // ---- Privacy settings ----
    privacy: {
      lastSeen: { type: String, enum: ["everyone", "nobody"], default: "everyone" },
      profilePhoto: { type: String, enum: ["everyone", "nobody"], default: "everyone" },
      about: { type: String, enum: ["everyone", "nobody"], default: "everyone" },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
