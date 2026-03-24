import { Routes, Route, Navigate } from "react-router-dom";

import Login from "./Component/Login/Login";
import Home from "./Component/Home/Home";
import Profile from "./Component/Profile/Profile";
import Signup from "./Component/signup/Signup"

function App() {
  return (
    <Routes>

      <Route path="/login" element={<Login />} />
      <Route path="/home" element={<Home />} />
      <Route path="/profile" element={<Profile />} />
        <Route path="/" element={<Signup />} />
    </Routes>
  );
}

export default App;