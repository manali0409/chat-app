import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import mongoose from "mongoose";
import multer from "multer";
import path from "path";
import fs from "fs";

import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import groupRoutes from "./routes/groupRoutes.js";
import groupMessageRoutes from "./routes/groupMessageRoutes.js";

import Message from "./models/Message.js";
import GroupMessage from "./models/GroupMessage.js";

const app = express();
const server = http.createServer(app);

const uploadPath = path.join(process.cwd(), "uploads");

if (!fs.existsSync(uploadPath)) {
  fs.mkdirSync(uploadPath);
}


const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
    credentials: true
  },
  transports: ["websocket", "polling"]
});


mongoose
  .connect("mongodb://127.0.0.1:27017/chatapp")
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log(err));

app.use(cors({
  origin: "http://localhost:5173",
  credentials: true
}));
app.use(express.json());


app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/groups", groupRoutes);
app.use("/api/group-messages", groupMessageRoutes);


const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  }
});

const upload = multer({ storage });

app.post("/api/messages/upload", upload.single("file"), (req, res) => {
  res.json({
    url: "http://localhost:5000/uploads/" + req.file.filename
  });
});

app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));


const onlineUsers = new Map();


io.on("connection", (socket) => {

  console.log("User Connected:", socket.id);


  socket.on("user-online", (userId) => {

    console.log("User online:", userId);

    onlineUsers.set(userId, socket.id);
    socket.userId = userId;

  });
  socket.on("send-message", async (data) => {
    try {
      const message = new Message({
        sender: data.senderId,
        receiver: data.receiverId,
        text: data.text || "",
        file: data.file || "",
        type: data.type || "text",
      });
      console.log("Saving message:", data);

      const savedMessage = await message.save();

      const formattedMessage = {
        senderId: savedMessage.sender,
        receiverId: savedMessage.receiver,
        text: savedMessage.text,
        file: savedMessage.file,
        type: savedMessage.type,
        createdAt: savedMessage.createdAt,
      };

      const receiverSocket = onlineUsers.get(data.receiverId);

      
      if (receiverSocket) {
        io.to(receiverSocket).emit("receive-message", formattedMessage);
      }


      socket.emit("receive-message", formattedMessage);

    } catch (error) {
      console.log("Message error:", error);
    }
  });


  socket.on("join-group", (groupId) => {
    socket.join(groupId);
  });


  socket.on("send-group-message", async ({ groupId, senderId, text, file, type }) => {

    try {

      const message = new GroupMessage({
        groupId,
        senderId,
        text: text || "",
        file: file || "",
        type: type || "text"
      });

      await message.save();

      const populatedMessage = await GroupMessage.findById(message._id)
        .populate("senderId", "name")
        .lean();

      io.to(groupId).emit("receive-group-message", populatedMessage);

    } catch (error) {
      console.log("Group message error:", error);
    }

  });


  socket.on("callUser", ({ userToCall, signalData, from, name }) => {

    const receiverSocket = onlineUsers.get(userToCall);

    console.log("📞 Calling:", userToCall);
    console.log("Receiver socket:", receiverSocket);

    if (receiverSocket) {
      io.to(receiverSocket).emit("callUser", {
        signalData,
        from,
        name
      });
    } else {
      console.log("❌ User not online");
    }

  });

  socket.on("answerCall", ({ signal, to }) => {

    const callerSocket = onlineUsers.get(to);

    console.log("Answering call to:", to);

    if (callerSocket) {
      io.to(callerSocket).emit("callAccepted", signal);
    }

  });


  socket.on("endCall", ({ to }) => {

    const userSocket = onlineUsers.get(to);

    console.log("Ending call for:", to);

    if (userSocket) {
      io.to(userSocket).emit("endCall");
    }

  });

  socket.on("rejectCall", ({ to }) => {

    console.log("❌ Call rejected for user:", to);

    const receiverSocket = onlineUsers.get(to);

    console.log("Receiver socket:", receiverSocket);

    if (receiverSocket) {
      io.to(receiverSocket).emit("callRejected");
    } else {
      console.log("❌ User not online");
    }

  });


  socket.on("disconnect", () => {

    if (socket.userId) {
      onlineUsers.delete(socket.userId);
    }

    console.log("User Disconnected:", socket.id);

  });

});


server.listen(5000, () => {
  console.log("Server running on port 5000");
});