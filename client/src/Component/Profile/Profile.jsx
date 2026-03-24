import React from "react";
import { FaArrowLeft, FaCamera } from "react-icons/fa";
import "./Profile.css";

const Profile = () => {
  return (
    <div className="profile-page vh-100">

      {/* ===== Header ===== */}
      <div className="profile-header d-flex align-items-center">
        <FaArrowLeft className="me-3 cursor-pointer" />
        <h6 className="mb-0">Profile</h6>
      </div>

      {/* ===== Profile Image ===== */}
      <div className="profile-image-section text-center">
        <div className="profile-image-wrapper">
          <img
            src="https://i.pravatar.cc/150"
            alt="profile"
            className="profile-image"
          />
          <div className="camera-icon">
            <FaCamera />
          </div>
        </div>
      </div>

      {/* ===== Profile Details ===== */}
      <div className="profile-info">

        <div className="profile-field">
          <label>Your name</label>
          <p>Manali</p>
          <small>This is not your username or pin.</small>
        </div>

        <div className="profile-field">
          <label>About</label>
          <p>Available</p>
        </div>

        <div className="profile-field">
          <label>Phone</label>
          <p>+91 9XXXXXXXXX</p>
        </div>

      </div>

      {/* ===== Logout ===== */}
      <div className="text-center mt-4">
        <button className="btn btn-danger px-4">
          Logout
        </button>
      </div>

    </div>
  );
};

export default Profile;