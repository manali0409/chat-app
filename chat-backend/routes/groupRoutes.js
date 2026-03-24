import express from "express";
import Group from "../models/Group.js";

const router = express.Router();

// Create group
router.post("/create", async (req, res) => {
  const { name, members } = req.body;

  const group = new Group({ name, members });
  await group.save();

  res.json(group);
});

// Get groups for user
router.get("/my-groups/:userId", async (req, res) => {
  const groups = await Group.find({
    members: req.params.userId,
  });

  res.json(groups);
});

export default router;