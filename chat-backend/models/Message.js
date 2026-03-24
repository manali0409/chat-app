import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    // ✅ TEXT OPTIONAL
    text: {
      type: String,
      default: ""
    },

    // ✅ ADD THIS (VERY IMPORTANT)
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

export default mongoose.model("Message", messageSchema);