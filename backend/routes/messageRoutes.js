const express = require("express");
const Message = require("../models/Message");
const Conversation = require("../models/Conversation");
const { protect } = require("../middleware/auth");
const { upload, uploadBufferToCloudinary } = require("../config/cloudinary");

const router = express.Router();

// @route  GET /api/messages/:conversationId -- full chat history
router.get("/:conversationId", protect, async (req, res) => {
  try {
    const messages = await Message.find({ conversation: req.params.conversationId })
      .populate("sender", "name avatar")
      .populate({ path: "replyTo", populate: { path: "sender", select: "name" } })
      .sort({ createdAt: 1 });
    res.json(messages);
  } catch (err) {
    res.status(500).json({ message: "Failed to load messages", error: err.message });
  }
});

// @route  GET /api/messages/search/:conversationId?query=hello -- search messages inside a chat
router.get("/search/:conversationId", protect, async (req, res) => {
  try {
    const { query } = req.query;
    if (!query) return res.json([]);

    const messages = await Message.find({
      conversation: req.params.conversationId,
      isDeleted: false,
      text: { $regex: query, $options: "i" },
    })
      .populate("sender", "name avatar")
      .sort({ createdAt: 1 });

    res.json(messages);
  } catch (err) {
    res.status(500).json({ message: "Search failed", error: err.message });
  }
});

// @route  POST /api/messages/upload -- upload image/video/pdf/audio/voice note, returns a Cloudinary URL
// The actual message is then sent over the socket connection using this URL.
router.post("/upload", protect, upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });

    let type = "pdf";
    if (req.file.mimetype.startsWith("image/")) type = "image";
    else if (req.file.mimetype.startsWith("video/")) type = "video";
    else if (req.file.mimetype.startsWith("audio/")) type = req.body.isVoiceNote === "true" ? "voice" : "audio";

    const result = await uploadBufferToCloudinary(req.file);

    res.json({
      url: result.secure_url,
      type,
      name: req.file.originalname,
    });
  } catch (err) {
    res.status(500).json({ message: "Upload failed", error: err.message });
  }
});

module.exports = router;
