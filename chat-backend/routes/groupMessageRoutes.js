import express from "express";
import GroupMessage from "../models/GroupMessage.js";

const router = express.Router();

// GET GROUP CHAT HISTORY
router.get("/:groupId", async (req, res) => {
  try {
    const messages = await GroupMessage.find({
      groupId: req.params.groupId,
    })
      .populate("senderId", "name")
      .sort({ createdAt: 1 })
      .lean();

    const formatted = messages.map((msg) => ({
      ...msg,
      file: msg.file || "",
      type: msg.type || "text",
    }));

    res.json(formatted);
  } catch (error) {
    console.error("Group message fetch error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;