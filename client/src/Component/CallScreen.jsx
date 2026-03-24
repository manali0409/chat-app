import React, { useEffect } from "react";
import { MdMic, MdMicOff, MdVideocam, MdVideocamOff, MdCallEnd } from "react-icons/md";

const CallScreen = ({
  localVideoRef,
  remoteVideoRef,
  stream,
  endCall,
  isMicOn,
  setIsMicOn,
  isCameraOn,
  setIsCameraOn
}) => {

  useEffect(() => {
    if (localVideoRef.current && stream) {
      localVideoRef.current.srcObject = stream;
    }
  }, [stream]);

  // 🎤 MIC TOGGLE
  const toggleMic = () => {
    if (stream) {
      stream.getAudioTracks().forEach(track => {
        track.enabled = !track.enabled;
      });
      setIsMicOn(prev => !prev);
    }
  };

  // 📷 CAMERA TOGGLE
  const toggleCamera = () => {
    if (stream) {
      stream.getVideoTracks().forEach(track => {
        track.enabled = !track.enabled;
      });
      setIsCameraOn(prev => !prev);
    }
  };

  return (
    <div className="call-screen">

      {/* REMOTE VIDEO */}
      <video
        ref={remoteVideoRef}
        autoPlay
        playsInline
        className="remote-video"
      />

      {/* LOCAL VIDEO */}
      <video
        ref={localVideoRef}
        autoPlay
        muted
        playsInline
        className="local-video"
      />

      {/* CONTROLS (WHATSAPP STYLE) */}
      <div className="call-controls">

        {/* MIC */}
        <button className="control-btn" onClick={toggleMic}>
          {isMicOn ? <MdMic size={24} /> : <MdMicOff size={24} />}
        </button>

        {/* END CALL */}
        <button className="end-call-btn" onClick={endCall}>
          <MdCallEnd size={28} />
        </button>

        {/* CAMERA */}
        <button className="control-btn" onClick={toggleCamera}>
          {isCameraOn ? <MdVideocam size={24} /> : <MdVideocamOff size={24} />}
        </button>

      </div>

    </div>
  );
};

export default CallScreen;