import { FaUserCircle, FaVideo, FaPaperPlane } from "react-icons/fa";
import React, { useEffect, useState, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { io } from "socket.io-client";
import "./Home.css";
import { MdVideocam } from "react-icons/md";
import Peer from "simple-peer/simplepeer.min.js";
import { FaImage, FaMicrophone } from "react-icons/fa";
import CallScreen from "../CallScreen";
import EmojiPicker from "emoji-picker-react";


const socket = io("http://localhost:5000", {
  transports: ["websocket", "polling"],
  withCredentials: true
});

const Home = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(
    location.state?.user || JSON.parse(localStorage.getItem("user"))
  );

  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [showRecorderUI, setShowRecorderUI] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [isCameraOn, setIsCameraOn] = useState(true);
  const [isMicOn, setIsMicOn] = useState(true);

  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const fileInputRef = useRef();

  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const [recordTime, setRecordTime] = useState(0);
  const timerRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const getUserName = (id) => {
  const userId = id?._id || id;
  const foundUser = users.find((u) => u._id === userId);

  if (userId === user._id) return "You";

  return foundUser ? foundUser.name : "Unknown";
};

 const handleEmojiClick = (emojiData) => {
  setNewMessage((prev) => prev + emojiData.emoji);
  setShowEmojiPicker(false);
};


  const handleFileUpload = (e) => {

    const file = e.target.files[0];
    if (!file) return;

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setShowPreview(true);
    setFileType("");

  };

  const sendImage = async () => {
    if (!selectedFile) return;

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      const res = await axios.post(
        "http://localhost:5000/api/messages/upload",
        formData
      );

      const fileUrl = res.data.url;

      let fileType = "image";
      if (selectedFile.type.startsWith("video")) fileType = "video";
      else if (selectedFile.type.startsWith("audio")) fileType = "audio";

      if (isGroupChat && selectedGroup) {
        socket.emit("send-group-message", {
          groupId: selectedGroup._id,
          senderId: user._id,
          file: fileUrl,
          type: fileType
        });
      } else if (selectedUser) {
        socket.emit("send-message", {
          senderId: user._id,
          receiverId: selectedUser._id,
          file: fileUrl,
          type: fileType
        });
      }

      setSelectedFile(null);
      setPreviewUrl("");
      setShowPreview(false);

    } catch (err) {
      console.log(err);
    }
  };


  const [callAccepted, setCallAccepted] = useState(false);
  const [callEnded, setCallEnded] = useState(false);
  const [stream, setStream] = useState(null);
  const [receivingCall, setReceivingCall] = useState(false);
  const [caller, setCaller] = useState("");
  const [callerName, setCallerName] = useState("");
  const [callerSignal, setCallerSignal] = useState(null);
  const [showCallScreen, setShowCallScreen] = useState(false);

  const myVideo = useRef(null);
  const userVideo = useRef(null);
  const connectionRef = useRef(null);




  const startCall = async (id) => {

    const currentStream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true // keep mic for video
    });

    setStream(currentStream);
    setCallAccepted(false);
    setReceivingCall(false);


    setShowCallScreen(true);

    if (myVideo.current) {
      myVideo.current.srcObject = currentStream;
    }

    const peer = new Peer({
      initiator: true,
      trickle: false,
      stream: currentStream
    });

    peer.on("signal", (data) => {

      console.log("Calling user:", id);   // 👈 ADD HERE

      socket.emit("callUser", {
        userToCall: id,
        signalData: data,
        from: user._id,
        name: user.name
      });

    });
    peer.on("stream", (remoteStream) => {

      if (userVideo.current) {
        userVideo.current.srcObject = remoteStream;
      }

    });



    connectionRef.current = peer;

  };
  const answerCall = async () => {

    const currentStream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true
    });

    setStream(currentStream);
    setShowCallScreen(true);

    if (myVideo.current) {
      myVideo.current.srcObject = currentStream;
    }

    setCallAccepted(true);

    const peer = new Peer({
      initiator: false,
      trickle: false,
      stream: currentStream
    });

    peer.on("signal", (data) => {

      socket.emit("answerCall", {
        signal: data,
        to: caller
      });

    });
    peer.on("stream", (remoteStream) => {

      if (userVideo.current) {
        userVideo.current.srcObject = remoteStream;
      }

    });

    peer.signal(callerSignal);

    connectionRef.current = peer;

  };
  const leaveCall = () => {

    setCallEnded(true);
    setShowCallScreen(false);
    setCallAccepted(false);
    setReceivingCall(false);

    // ✅ STOP ALL TRACKS PROPERLY
    if (stream) {
      stream.getTracks().forEach(track => {
        track.stop();
        track.enabled = false; // 🔥 IMPORTANT
      });
    }

    // ✅ REMOVE STREAM FROM VIDEO ELEMENTS
    if (myVideo.current) {
      myVideo.current.pause();
      myVideo.current.srcObject = null;
    }

    if (userVideo.current) {
      userVideo.current.pause();
      userVideo.current.srcObject = null;
    }

    // ✅ DESTROY PEER COMPLETELY (VERY IMPORTANT)
    if (connectionRef.current) {
      connectionRef.current.removeAllListeners(); // 🔥 ADD THIS
      connectionRef.current.destroy();
      connectionRef.current = null;
    }


    setTimeout(() => {
      setStream(null);
    }, 0);

    socket.emit("endCall", {
      to: selectedUser?._id || caller
    });

  };
  const downloadImage = async (url) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();

      const blobUrl = window.URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = "image.jpg";
      document.body.appendChild(a);
      a.click();

      a.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.log("Download error:", err);
    }
  };
  const startGroupCall = async () => {
    const currentStream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true
    });

    setStream(currentStream);

    if (myVideo.current) {
      myVideo.current.srcObject = currentStream;
    }

    socket.emit("group-call", {
      groupId: selectedGroup._id,
      caller: user._id,
      video: video
    });

  };


  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [isGroupChat, setIsGroupChat] = useState(false);

  const [showGroupModal, setShowGroupModal] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [selectedMembers, setSelectedMembers] = useState([]);

  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");

  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }



    axios
      .get(`http://localhost:5000/api/users/all-users?excludeEmail=${user.email}`)
      .then((res) => {
        setUsers(res.data);


        const lastUserId = localStorage.getItem("lastChatUser");

        if (lastUserId) {
          const lastUser = res.data.find(u => u._id === lastUserId);
          if (lastUser) {
            selectUser(lastUser);
            return;
          }
        }


        if (res.data.length > 0) {
          selectUser(res.data[0]);
        }
      })
      .catch((err) => console.error("Error fetching users:", err));



    axios
      .get(`http://localhost:5000/api/groups/my-groups/${user._id}`)
      .then((res) => setGroups(res.data))
      .catch((err) => console.log("Group fetch error:", err));

  }, [user]);

  useEffect(() => {

    const handleGroupMsg = (message) => {
      if (message.groupId === selectedGroup?._id) {
        setMessages((prev) => [...prev, message]);
      }
    };

    socket.on("receive-group-message", handleGroupMsg);

    return () => {
      socket.off("receive-group-message", handleGroupMsg);
    };

  }, [selectedGroup]);

  useEffect(() => {

    const handleReceiveMessage = (message) => {

      console.log("📩 Incoming:", message);

      // chat display
      if (
        selectedUser &&
        (
          (message.senderId === user._id && message.receiverId === selectedUser._id) ||
          (message.senderId === selectedUser._id && message.receiverId === user._id)
        )
      ) {
        setMessages((prev) => [...prev, message]);
      }

      const otherUserId =
        message.senderId === user._id
          ? message.receiverId
          : message.senderId;

      setUsers((prevUsers) => {

        let updatedUsers = prevUsers.map((u) => {

          if (u._id === otherUserId) {
            return {
              ...u,
              lastMessage: message.text || message.type || "media"
            };
          }

          return u;
        });



        updatedUsers.sort((a, b) => {
          if (a._id === otherUserId) return -1;
          if (b._id === otherUserId) return 1;
          return 0;
        });

        return [...updatedUsers];
      });

    };

    socket.on("receive-message", handleReceiveMessage);

    return () => {
      socket.off("receive-message", handleReceiveMessage);
    };

  }, [selectedUser]);

  useEffect(() => {
    socket.on("connect", () => {
      console.log("✅ Connected:", socket.id);
    });

    socket.on("connect_error", (err) => {
      console.log("❌ Connection Error:", err.message);
    });
  }, []);

  useEffect(() => {
    if (!user) return;
    socket.emit("user-online", user._id);

  }, [user]);

  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);



  useEffect(() => {

    const handleIncomingCall = ({ from, signalData, name }) => {
      setReceivingCall(true);
      setCaller(from);
      setCallerName(name);
      setCallerSignal(signalData);
    };

    const handleCallAccepted = (signal) => {
      setCallAccepted(true);
      connectionRef.current?.signal(signal);
    };

    const handleEndCall = () => {

      setReceivingCall(false);
      setCallAccepted(false);
      setShowCallScreen(false);

      if (stream) {
        stream.getTracks().forEach(track => {
          track.stop();
          track.enabled = false;
        });
      }

      if (myVideo.current) {
        myVideo.current.srcObject = null;
      }

      if (userVideo.current) {
        userVideo.current.srcObject = null;
      }

      if (connectionRef.current) {
        connectionRef.current.destroy();
        connectionRef.current = null;
      }

      setStream(null);
    };

    const handleCallRejected = () => {

      setCallAccepted(false);
      setShowCallScreen(false);
      setReceivingCall(false);

      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }

      if (myVideo.current) myVideo.current.srcObject = null;
      if (userVideo.current) userVideo.current.srcObject = null;

      if (connectionRef.current) {
        connectionRef.current.destroy();
        connectionRef.current = null;
      }

      setStream(null);
    };

    socket.on("callUser", handleIncomingCall);
    socket.on("callAccepted", handleCallAccepted);
    socket.on("endCall", handleEndCall);
    socket.on("callRejected", handleCallRejected);

    return () => {
      socket.off("callUser", handleIncomingCall);
      socket.off("callAccepted", handleCallAccepted);
      socket.off("endCall", handleEndCall);
      socket.off("callRejected", handleCallRejected);
    };

  }, [stream]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const selectUser = async (u) => {


    localStorage.setItem("lastChatUser", u._id);

    setSelectedUser(u);
    setSelectedGroup(null);
    setIsGroupChat(false);
    setMessages([]);

    try {
      const res = await axios.get(
        "http://localhost:5000/api/messages/chat-history",
        {
          params: {
            user1: user._id,
            user2: u._id,
          },
        }
      );

      const formatted = res.data.map((msg) => ({
        senderId: msg.sender,
        receiverId: msg.receiver,
        text: msg.text,
        file: msg.file,
        type: msg.type || "text",
        createdAt: msg.createdAt,
      }));

      setMessages(formatted);

    } catch (error) {
      console.error("Chat history error:", error);
    }
  };
  const selectGroup = async (group) => {
    setSelectedGroup(group);
    setSelectedUser(null);
    setIsGroupChat(true);
    setMessages([]);

    socket.emit("join-group", group._id);

    try {
      const res = await axios.get(
        `http://localhost:5000/api/group-messages/${group._id}`
      );
            setMessages(
          res.data.map((msg) => ({
            ...msg,
            senderId: msg.senderId || msg.sender,
            senderName: msg.senderName || msg.sender?.name || "User"
          }))
        );
    } catch (error) {
      console.error("Failed to fetch group messages", error);
    }
  };


  const createGroup = async () => {
    if (!groupName || selectedMembers.length === 0) {
      alert("Enter group name and select members");
      return;
    }

    try {
      const res = await axios.post(
        "http://localhost:5000/api/groups/create",
        {
          name: groupName,
          members: [user._id, ...selectedMembers],
        }
      );

      setGroups((prev) => [...prev, res.data]);
      setShowGroupModal(false);
      setGroupName("");
      setSelectedMembers([]);
    } catch (error) {
      console.log("Group create error:", error);
    }
  };

  const toggleMember = (id) => {
    setSelectedMembers((prev) =>
      prev.includes(id)
        ? prev.filter((m) => m !== id)
        : [...prev, id]
    );
  };

  const [fileType, setFileType] = useState("");

  const openFilePicker = (type) => {
    setFileType(type);
    fileInputRef.current.click();
    setShowAttachMenu(false);

  };

  const startRecording = async () => {
    try {
      if (isRecording) return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      const recorder = new MediaRecorder(stream);

      recorder.onstop = () => {
        stream.getTracks().forEach(track => track.stop()); // ✅ SAFETY FIX
      };

      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.start();

      setIsRecording(true);
      setShowRecorderUI(true);
      setRecordTime(0);

      timerRef.current = setInterval(() => {
        setRecordTime(prev => prev + 1);
      }, 1000);

    } catch (err) {
      console.log("Mic error:", err);
    }
  };

  const stopRecording = async () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder) return;

    clearInterval(timerRef.current);

    const stream = recorder.stream;

    recorder.stop();

    recorder.onstop = async () => {


      stream.getTracks().forEach(track => track.stop());

      const audioBlob = new Blob(audioChunksRef.current, {
        type: "audio/webm"
      });

      const formData = new FormData();
      formData.append("file", audioBlob, "voice.webm");

      const res = await axios.post(
        "http://localhost:5000/api/messages/upload",
        formData
      );

      const audioUrl = res.data.url;

      console.log("AUDIO URL:", audioUrl);

      socket.emit("send-message", {
        senderId: user._id,
        receiverId: selectedUser._id,
        file: audioUrl,
        type: "audio"
      });


    };

    setShowRecorderUI(false);
    setIsRecording(false);
  };

  const cancelRecording = () => {
    const recorder = mediaRecorderRef.current;

    if (recorder) {
      recorder.stream.getTracks().forEach(track => track.stop());
      recorder.stop();
    }

    clearInterval(timerRef.current);

    setShowRecorderUI(false);
    setIsRecording(false);
    audioChunksRef.current = [];
  };
  const sendMessage = () => {
    if (!newMessage.trim()) return;

    // ===== GROUP CHAT =====
    if (isGroupChat && selectedGroup) {
     socket.emit("send-group-message", {
        groupId: selectedGroup._id,
        senderId: user._id,
        senderName: user.name, // ✅ ADD THIS
        text: newMessage.trim(),
      });


      setNewMessage("");
      return;
    }

    if (!selectedUser) return;

    const messageData = {
      senderId: user._id,
      receiverId: selectedUser._id,
      text: newMessage.trim(),
    };

    socket.emit("send-message", messageData);


    setUsers((prevUsers) => {

      let updatedUsers = prevUsers.map((u) => {

        if (u._id === selectedUser._id) {
          return {
            ...u,
            lastMessage: newMessage
          };
        }

        return u;
      });



      updatedUsers.sort((a, b) => {
        if (a._id === selectedUser._id) return -1;
        if (b._id === selectedUser._id) return 1;
        return 0;
      });

      return [...updatedUsers];
    });

    setNewMessage("");
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  return (
    <div className="container-fluid vh-100">
      <div className="row h-100">

        {/* Sidebar */}
        <div className="col-md-3 p-0 border-end bg-light">
          <div className="p-3 fw-bold fs-5 border-bottom d-flex justify-content-between align-items-center">
            <div>
              Chats - {user?.name}
            </div>
            <div>
              <button
                className="btn btn-sm btn-success me-2"
                onClick={() => setShowGroupModal(true)}
              >
                + Group
              </button>
              <span className="text-danger small cursor-pointer" onClick={handleLogout}>
                Logout
              </span>
            </div>
          </div>

          
          {groups.length > 0 && (
            <>
              <div className="p-2 fw-bold">Groups</div>

              {groups.map((g) => (
                <div
                  key={g._id}
                  className={`chat-user d-flex align-items-center p-2 cursor-pointer ${selectedGroup?._id === g._id ? "bg-success text-white" : ""
                    }`}
                  onClick={() => selectGroup(g)}
                >
                 
                  <div className="group-icon me-2">
                    👥
                  </div>

                  
                  <div>
                    <div className="fw-semibold">{g.name}</div>

                    <div style={{ fontSize: "12px", color: "gray" }}>
                      Group chat
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}

          {/* Users */}
          {users.map((u) => (
            <div
              key={u._id}
              className={`chat-user d-flex align-items-center p-2 cursor-pointer ${selectedUser?._id === u._id ? "bg-primary text-white" : ""
                }`}
              onClick={() => selectUser(u)}
            >
              <FaUserCircle size={40} className="me-2 text-secondary" />
              <div><div>
                <div className="fw-semibold">{u.name}</div>

                <div style={{ fontSize: "12px", color: "gray" }}>
                  {u.lastMessage || "No messages yet"}
                </div>
              </div>
              </div>
            </div>
          ))}
        </div>


        <div className="col-md-9 d-flex flex-column p-0">
          {selectedUser || selectedGroup ? (
            <>
              <div className="chat-header p-3 border-bottom bg-white d-flex justify-content-between align-items-center">

                <h6 className="m-0">
                  {isGroupChat ? selectedGroup?.name : selectedUser?.name}
                </h6>

                <div className="d-flex align-items-center">



                  {selectedUser && !isGroupChat && (
                    <>


                      <button
                        className="btn btn-light"
                        onClick={() => startCall(selectedUser._id)}
                      >
                        <MdVideocam size={24} />
                      </button>
                    </>
                  )}

                  {isGroupChat && selectedGroup && (
                    <>


                      <button
                        className="btn btn-light"
                        onClick={() => startGroupCall(true)}
                      >
                        <MdVideocam size={24} />
                      </button>
                    </>
                  )}

                </div>

              </div>
              <div className="chat-body flex-grow-1 p-3">
                {messages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`message ${
                        (msg.senderId?._id || msg.senderId) === user._id
                          ? "sent"
                          : "received"
                      }`}
                  >
                    {isGroupChat && (
                      <div style={{ fontSize: "12px", fontWeight: "bold", color: "#555" }}>
                        {getUserName(msg.senderId)}
                      </div>
                    )}

                      {msg.text && <div>{msg.text}</div>}

                    {msg.type === "image" && msg.file && (
                      <img
                        key={msg.file + idx}
                        src={msg.file}
                        alt="img"
                        className="chat-image"
                        onClick={() => setPreviewImage(msg.file)}
                      />
                    )}


                    {msg.type === "video" && msg.file && (
                      <video key={msg.file + idx} controls style={{ maxWidth: "100%", borderRadius: "8px" }}>
                        <source src={msg.file} />
                      </video>
                    )}


                    {msg.type === "audio" && msg.file && (
                      <audio src={msg.file} controls preload="metadata" style={{ paddingRight: "50px" }} />

                    )}
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

             <div className="p-2 border-top bg-light d-flex align-items-center" style={{ gap: "8px" }}>

                <input
                  type="file"
                  accept={fileType === "image" ? "image/*" : "video/*"}
                  ref={fileInputRef}
                  style={{ display: "none" }}
                  onChange={handleFileUpload}
                />


                <div style={{ position: "relative" }}>

                  <button
                    className="btn btn-light me-2"
                    onClick={() => setShowAttachMenu(!showAttachMenu)}
                  >
                    ➕
                  </button>


                  {showAttachMenu && (
                    <div
                      style={{
                        position: "absolute",
                        bottom: "50px",
                        left: "0",
                        background: "#1f2c34",
                        borderRadius: "10px",
                        padding: "10px",
                        width: "200px",
                        color: "white",
                        boxShadow: "0 5px 15px rgba(0,0,0,0.3)"
                      }}
                    >

                      <div className="menu-item" onClick={() => openFilePicker("image")}>
                        📸 Photos
                      </div>

                      <div className="menu-item" onClick={() => openFilePicker("video")}>
                        🎥 Videos
                      </div>
                      <div className="menu-item" onClick={() => openFilePicker("audio")}>
                        🎤 Audio
                      </div> </div>
                  )}

                </div>
                   <div style={{ position: "relative", display: "flex", alignitem:"center",gap:"5px", flex: 1 , }}>

                      {/* 😊 Emoji Button */}
                      <button
                        className="btn btn-light"
                        onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                      >
                        😊
                      </button>

                      
                      <input
                        style={{
                          flex: 1,
                          borderRadius: "20px",
                          border: "1px solid #ccc",
                          padding: "8px 12px",
                          outline: "none"
                        }}
                        placeholder="Type a message"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)

                        }
                        onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                      />

                      {/* ✅ EMOJI PICKER */}
                      {showEmojiPicker && (
                        <div
                          style={{
                            position: "absolute",
                            bottom: "50px",
                            left: "0",
                            zIndex: 1000
                          }}
                        >
                          <EmojiPicker onEmojiClick={handleEmojiClick} />
                        </div>
                      )}

                    </div>
                                  <button
                      onClick={sendMessage}
                      style={{
                        background: "#008069",
                        border: "none",
                        borderRadius: "50%",
                        width: "40px",
                        height: "40px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "white"
                      }}
                    >
                      <FaPaperPlane />
                    </button>

                {/* 🎤 MIC OR RECORDING UI (NO DESIGN BREAK) */}
                {!showRecorderUI ? (

                  <button className="btn btn-light" onClick={startRecording}>
                    <FaMicrophone />
                  </button>

                ) : (

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      background: "#f1f1f1",
                      borderRadius: "20px",
                      padding: "5px 10px",
                      flex: 1,
                      marginLeft: "10px"
                    }}
                  >

                    <span
                      onClick={cancelRecording}
                      style={{ cursor: "pointer", marginRight: "10px" }}
                    >
                      🗑️
                    </span>

                    <span style={{ color: "red", marginRight: "8px" }}>●</span>

                    <span style={{ marginRight: "10px" }}>
                      {Math.floor(recordTime / 60)}:
                      {(recordTime % 60).toString().padStart(2, "0")}
                    </span>


                    <div style={{ flex: 1, height: "6px", background: "#ccc", borderRadius: "5px", marginRight: "10px" }} />

                    <button
                      onClick={stopRecording}
                      className="btn btn-success btn-sm"
                      style={{ borderRadius: "50%" }}
                    >
                      ➤
                    </button>

                  </div>

                )}

              </div>


              {callAccepted && (

                <div className="text-center mt-2">

                  <button className="btn btn-danger" onClick={leaveCall}>
                    End Call
                  </button>

                </div>

              )}
            </>

          ) : (
            <div className="d-flex justify-content-center align-items-center flex-grow-1">
              <h4 className="text-muted">
                Select a user or group to start chatting
              </h4>
            </div>
          )}
        </div>
      </div>


      {showGroupModal && (
        <div className="modal d-block" style={{ background: "rgba(0,0,0,0.5)" }}>
          <div className="modal-dialog">
            <div className="modal-content p-3">
              <h5>Create Group</h5>

              <input
                className="form-control mb-2"
                placeholder="Group Name"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
              />

              {users.map((u) => (
                <div key={u._id}>
                  <input
                    type="checkbox"
                    onChange={() => toggleMember(u._id)}
                  />{" "}
                  {u.name}
                </div>
              ))}

              <div className="mt-3 text-end">
                <button
                  className="btn btn-secondary me-2"
                  onClick={() => setShowGroupModal(false)}
                >
                  Cancel
                </button>
                <button className="btn btn-success" onClick={createGroup}>
                  Create
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showPreview && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            background: "rgba(0,0,0,0.9)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 999
          }}
        >

          <div
            style={{
              width: "80%",
              maxWidth: "900px",
              background: "white",
              borderRadius: "10px",
              padding: "15px"
            }}
          >

            {selectedFile?.type?.startsWith("video") ? (
              <video
                src={previewUrl}
                controls
                style={{
                  width: "100%",
                  maxHeight: "70vh",
                  borderRadius: "10px"
                }}
              />
            ) : (
              <img
                src={previewUrl}
                alt="preview"
                style={{
                  width: "100%",
                  maxHeight: "70vh",
                  objectFit: "contain",
                  borderRadius: "10px"
                }}
              />
            )}

            <div className="text-center mt-3">

              <button
                className="btn btn-secondary me-2"
                onClick={() => {
                  setShowPreview(false);
                  setSelectedFile(null);
                }}
              >
                Cancel
              </button>

              <button
                className="btn btn-success"
                onClick={sendImage}
              >
                Send
              </button>

            </div>

          </div>

        </div>
      )}



      {receivingCall && !callAccepted && (

        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            background: "black",
            color: "white",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 2000
          }}
        >

          <h2 style={{ marginBottom: "10px" }}>📞 Incoming Call</h2>
          <h3 style={{ marginBottom: "30px" }}>{callerName}</h3>

          <div style={{ display: "flex", gap: "50px" }}>

            <div style={{ textAlign: "center" }}>
              <button
                onClick={answerCall}
                style={{
                  backgroundColor: "#25D366",
                  border: "none",
                  borderRadius: "50%",
                  width: "80px",
                  height: "80px",
                  color: "white",
                  fontSize: "30px",
                  cursor: "pointer"
                }}
              >
                📞
              </button>
              <div style={{ marginTop: "10px" }}>Answer</div>
            </div>


            <div style={{ textAlign: "center" }}>
              <button
                onClick={() => {
                  setReceivingCall(false);

                  if (stream) {
                    stream.getTracks().forEach(track => track.stop());
                  }

                  if (myVideo.current) myVideo.current.srcObject = null;
                  if (userVideo.current) userVideo.current.srcObject = null;

                  setStream(null);

                  socket.emit("rejectCall", { to: caller });
                }}
                style={{
                  backgroundColor: "#ff3b30",
                  border: "none",
                  borderRadius: "50%",
                  width: "80px",
                  height: "80px",
                  color: "white",
                  fontSize: "30px",
                  cursor: "pointer"
                }}
              >
                ❌
              </button>
              <div style={{ marginTop: "10px" }}>Reject</div>
            </div>

          </div>

        </div>

      )}
      {showCallScreen && (
        <CallScreen
          localVideoRef={myVideo}
          remoteVideoRef={userVideo}
          stream={stream}
          endCall={leaveCall}
          isMicOn={isMicOn}
          setIsMicOn={setIsMicOn}
          isCameraOn={isCameraOn}
          setIsCameraOn={setIsCameraOn}
        />
      )}
      {previewImage && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            background: "rgba(0,0,0,0.95)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            flexDirection: "column",
            zIndex: 3000
          }}
        >


          <img
            src={previewImage}
            alt="full"
            style={{
              maxWidth: "90%",
              maxHeight: "80%",
              borderRadius: "10px"
            }}
          />


          <div style={{ marginTop: "20px" }}>


            <button
              className="btn btn-success me-2"
              onClick={() => downloadImage(previewImage)}
            >
              ⬇ Download
            </button>

            <button
              className="btn btn-danger"
              onClick={() => setPreviewImage(null)}
            >
              ✖ Close
            </button>

          </div>

        </div>
      )}

    </div>
  );
};

export default Home;