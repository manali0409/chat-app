import mongoose from "mongoose";
const groupMessageSchema = new mongoose.Schema(
  {
    groupId: { type: mongoose.Schema.Types.ObjectId, ref: "Group" },
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

    text: {
      type: String,
      default: ""
    },

    // ✅ ADD THIS
    file: {
      type: String,
      default: ""
    },

    // ✅ ADD THIS
    type: {
      type: String,
      enum: ["text", "image", "video", "audio"],
      default: "text"
    }

  },
  { timestamps: true }
);

export default mongoose.model("GroupMessage", groupMessageSchema);