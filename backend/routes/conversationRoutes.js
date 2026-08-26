const express = require("express");
const Conversation = require("../models/Conversation");
const { protect } = require("../middleware/auth");
const { upload, uploadBufferToCloudinary } = require("../config/cloudinary");

const router = express.Router();

// @route  GET /api/conversations -- list all conversations for logged in user
router.get("/", protect, async (req, res) => {
  try {
    const conversations = await Conversation.find({ participants: req.user._id })
      .populate("participants", "name email avatar status lastSeen")
      .populate({
        path: "lastMessage",
        populate: { path: "sender", select: "name" },
      })
      .sort({ updatedAt: -1 });
    res.json(conversations);
  } catch (err) {
    res.status(500).json({ message: "Failed to load conversations", error: err.message });
  }
});

// @route  POST /api/conversations/one-to-one  body: { userId }
router.post("/one-to-one", protect, async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ message: "userId required" });

    let convo = await Conversation.findOne({
      isGroup: false,
      participants: { $all: [req.user._id, userId], $size: 2 },
    }).populate("participants", "name email avatar status lastSeen");

    if (!convo) {
      convo = await Conversation.create({
        isGroup: false,
        participants: [req.user._id, userId],
      });
      convo = await convo.populate("participants", "name email avatar status lastSeen");
    }

    res.json(convo);
  } catch (err) {
    res.status(500).json({ message: "Failed to start chat", error: err.message });
  }
});

// @route  POST /api/conversations/group  body: { name, participantIds: [] }
router.post("/group", protect, async (req, res) => {
  try {
    const { name, participantIds } = req.body;
    if (!name || !participantIds || participantIds.length < 2) {
      return res.status(400).json({ message: "Group needs a name and at least 2 other members" });
    }

    const convo = await Conversation.create({
      isGroup: true,
      name,
      participants: [req.user._id, ...participantIds],
      admins: [req.user._id],
      avatar: `https://api.dicebear.com/7.x/shapes/svg?seed=${encodeURIComponent(name)}`,
    });

    const populated = await convo.populate("participants", "name email avatar status lastSeen");
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: "Failed to create group", error: err.message });
  }
});

// @route  PUT /api/conversations/:id/icon -- update group icon
router.put("/:id/icon", protect, upload.single("icon"), async (req, res) => {
  try {
    const convo = await Conversation.findById(req.params.id);
    if (!convo || !convo.isGroup) return res.status(404).json({ message: "Group not found" });
    if (!req.file) return res.status(400).json({ message: "No image uploaded" });

    const result = await uploadBufferToCloudinary(req.file);
    convo.avatar = result.secure_url;
    await convo.save();
    res.json(convo);
  } catch (err) {
    res.status(500).json({ message: "Failed to update icon", error: err.message });
  }
});

module.exports = router;
