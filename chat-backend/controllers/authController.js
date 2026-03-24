import User from "../models/User.js";

/* ===========================
   REGISTER
=========================== */
export const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    await User.create({ name, email, password });

    res.status(201).json({ message: "Signup Successful" });

  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

/* ===========================
   LOGIN
=========================== */
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (!user || user.password !== password) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    res.status(200).json({
      message: "Login Successful",
      user
    });

  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

