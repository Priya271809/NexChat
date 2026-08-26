const express = require("express");
const User = require("../models/User");
const Report = require("../models/Report");
const { protect } = require("../middleware/auth");
const { upload, uploadBufferToCloudinary } = require("../config/cloudinary");

const router = express.Router();

// Applies each user's own privacy setting before sending them out over the wire.
// `viewerId` is excluded so a user always sees their own full info.
const applyPrivacy = (userDoc, viewerId) => {
  const u = userDoc.toObject ? userDoc.toObject() : { ...userDoc };
  if (String(u._id) === String(viewerId)) return u;

  if (u.privacy?.lastSeen === "nobody") delete u.lastSeen;
  if (u.privacy?.profilePhoto === "nobody") {
    u.avatar = "https://api.dicebear.com/7.x/initials/svg?seed=Hidden";
  }
  if (u.privacy?.about === "nobody") {
    u.bio = "";
  }
  return u;
};

// @route  GET /api/users?search=John  -- search users by name/username/email (excludes self + blocked)
router.get("/", protect, async (req, res) => {
  try {
    const search = req.query.search || "";
    const query = {
      _id: { $ne: req.user._id, $nin: req.user.blockedUsers || [] },
      blockedUsers: { $ne: req.user._id }, // don't show people who've blocked me
      $or: [
        { name: { $regex: search, $options: "i" } },
        { username: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ],
    };
    const users = await User.find(query)
      .select("name username email avatar bio status lastSeen privacy")
      .limit(100);

    res.json(users.map((u) => applyPrivacy(u, req.user._id)));
  } catch (err) {
    res.status(500).json({ message: "Search failed", error: err.message });
  }
});

// @route  GET /api/users/blocked -- list of users I've blocked
router.get("/blocked", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate("blockedUsers", "name username avatar");
    res.json(user.blockedUsers);
  } catch (err) {
    res.status(500).json({ message: "Could not fetch blocked users", error: err.message });
  }
});

// @route  GET /api/users/:id -- view another user's profile (privacy-filtered)
router.get("/:id", protect, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select(
      "name username email avatar bio status lastSeen privacy"
    );
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(applyPrivacy(user, req.user._id));
  } catch (err) {
    res.status(500).json({ message: "Could not fetch user", error: err.message });
  }
});

// @route  PUT /api/users/profile -- update name / username / bio
router.put("/profile", protect, async (req, res) => {
  try {
    const { name, username, bio } = req.body;

    if (username && username.toLowerCase() !== req.user.username) {
      if (!/^[a-zA-Z0-9_.]{3,20}$/.test(username)) {
        return res.status(400).json({ message: "Username must be 3-20 characters (letters, numbers, _ or .)" });
      }
      const taken = await User.findOne({ username: username.toLowerCase(), _id: { $ne: req.user._id } });
      if (taken) return res.status(400).json({ message: "Username already taken" });
      req.user.username = username.toLowerCase();
    }

    if (name) req.user.name = name;
    if (bio !== undefined) req.user.bio = bio;
    await req.user.save();
    res.json({ user: req.user });
  } catch (err) {
    res.status(500).json({ message: "Update failed", error: err.message });
  }
});

// @route  PUT /api/users/avatar -- change display picture
router.put("/avatar", protect, upload.single("avatar"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "No image uploaded" });
    const result = await uploadBufferToCloudinary(req.file);
    req.user.avatar = result.secure_url;
    await req.user.save();
    res.json({ user: req.user });
  } catch (err) {
    res.status(500).json({ message: "Avatar update failed", error: err.message });
  }
});

// @route  PUT /api/users/privacy -- update who can see lastSeen / profilePhoto / about
// body: { lastSeen?, profilePhoto?, about? } each "everyone" | "nobody"
router.put("/privacy", protect, async (req, res) => {
  try {
    const { lastSeen, profilePhoto, about } = req.body;
    const allowed = ["everyone", "nobody"];

    if (lastSeen && allowed.includes(lastSeen)) req.user.privacy.lastSeen = lastSeen;
    if (profilePhoto && allowed.includes(profilePhoto)) req.user.privacy.profilePhoto = profilePhoto;
    if (about && allowed.includes(about)) req.user.privacy.about = about;

    await req.user.save();
    res.json({ privacy: req.user.privacy });
  } catch (err) {
    res.status(500).json({ message: "Could not update privacy settings", error: err.message });
  }
});

// @route  POST /api/users/:id/block
router.post("/:id/block", protect, async (req, res) => {
  try {
    const targetId = req.params.id;
    if (targetId === String(req.user._id)) {
      return res.status(400).json({ message: "You can't block yourself" });
    }
    const target = await User.findById(targetId);
    if (!target) return res.status(404).json({ message: "User not found" });

    if (!req.user.blockedUsers.some((id) => String(id) === targetId)) {
      req.user.blockedUsers.push(targetId);
      await req.user.save();
    }
    res.json({ message: "User blocked", blockedUsers: req.user.blockedUsers });
  } catch (err) {
    res.status(500).json({ message: "Could not block user", error: err.message });
  }
});

// @route  POST /api/users/:id/unblock
router.post("/:id/unblock", protect, async (req, res) => {
  try {
    const targetId = req.params.id;
    req.user.blockedUsers = req.user.blockedUsers.filter((id) => String(id) !== targetId);
    await req.user.save();
    res.json({ message: "User unblocked", blockedUsers: req.user.blockedUsers });
  } catch (err) {
    res.status(500).json({ message: "Could not unblock user", error: err.message });
  }
});

// @route  POST /api/users/:id/report
// body: { reason }
router.post("/:id/report", protect, async (req, res) => {
  try {
    const targetId = req.params.id;
    const { reason } = req.body;
    if (!reason || !reason.trim()) {
      return res.status(400).json({ message: "Please describe the reason for the report" });
    }
    if (targetId === String(req.user._id)) {
      return res.status(400).json({ message: "You can't report yourself" });
    }
    const target = await User.findById(targetId);
    if (!target) return res.status(404).json({ message: "User not found" });

    await Report.create({ reporter: req.user._id, reportedUser: targetId, reason: reason.trim() });
    res.status(201).json({ message: "Report submitted. Our team will review it." });
  } catch (err) {
    res.status(500).json({ message: "Could not submit report", error: err.message });
  }
});

module.exports = router;
