import express from "express";
import User from "../models/User.js";

const router = express.Router();

// Get all users except the logged-in user (by email passed as query param)
router.get("/all-users", async (req, res) => {
  try {
    const excludeEmail = req.query.excludeEmail;  // logged-in user's email

    if (!excludeEmail) {
      return res.status(400).json({ message: "excludeEmail query param required" });
    }

    const users = await User.find({ email: { $ne: excludeEmail } }).select("name email");

    res.status(200).json(users);

  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

export default router;