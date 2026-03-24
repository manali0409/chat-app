import express from "express";
import Message from "../models/Message.js";

const router = express.Router();

// ✅ GET CHAT HISTORY
router.get("/chat-history", async (req, res) => {
  const { user1, user2 } = req.query;

  try {
    const messages = await Message.find({
      $or: [
        { sender: user1, receiver: user2 },
        { sender: user2, receiver: user1 }
      ]
    }).sort({ createdAt: 1 });

    res.json(messages); // ✅ must include file + type
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;