import User from "../models/User.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

// Get all users (exclude blocked ones)
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({ isBlocked: false }).select("-password");
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Create a new user (registration)
export const createUser = async (req, res) => {
  try {
    const { name, email, phone, password, type } = req.body;
    const existingUser = await User.findOne({ email });
    if (existingUser)
      return res.status(400).json({ error: "Email already registered" });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = new User({
      name,
      email,
      phone: phone || "",
      password: hashedPassword,
      type,
    });
    await user.save();
    res
      .status(201)
      .json({ message: "User registered successfully", user: { name, email, phone: user.phone, type: user.type } });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// Get a single user by email
export const getUserById = async (req, res) => {
  try {
    const user = await User.findOne({
      email: req.params.email,
      isBlocked: false,
    });
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({ name: user.name, email: user.email, phone: user.phone || "", type: user.type });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Update a user by email
export const updateUser = async (req, res) => {
  try {
    const { name, phone, password } = req.body;
    const updateData = {};
    if (name) updateData.name = name;
    if (phone !== undefined) updateData.phone = phone;
    if (password) {
      const salt = await bcrypt.genSalt(10);
      updateData.password = await bcrypt.hash(password, salt);
    }

    const user = await User.findOneAndUpdate(
      { email: req.params.email, isBlocked: false },
      { $set: updateData },
      { new: true, runValidators: true }
    );
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({
      message: "User updated successfully",
      user: { name: user.name, email: user.email, phone: user.phone || "", type: user.type },
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// Login user
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email, isBlocked: false });
    if (!user)
      return res.status(400).json({ error: "Invalid email or password" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(400).json({ error: "Invalid email or password" });

    const token = jwt.sign(
      { id: user._id, email: user.email, type: user.type },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      message: "Login successful",
      token,
      user: { name: user.name, email: user.email, phone: user.phone || "", type: user.type },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
