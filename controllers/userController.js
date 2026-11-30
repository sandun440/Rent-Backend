import User from "../models/User.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

// Get all users (exclude blocked users)
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({ isBlocked: false }).select("-password");
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch users" });
  }
};

// Public registration always creates a customer.
// Admin accounts must be provisioned separately by an administrator.
export const createUser = async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ error: "Name, email and password are required" });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ error: "Email already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: phone?.trim() || "",
      password: hashedPassword,
      type: "customer",
    });

    res.status(201).json({
      message: "User registered successfully",
      user: { name: user.name, email: user.email, phone: user.phone, type: user.type },
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// Get a single user by email. Route-level authorization ensures ownership/admin access.
export const getUserById = async (req, res) => {
  try {
    const user = await User.findOne({
      email: req.params.email.trim().toLowerCase(),
      isBlocked: false,
    }).select("-password");

    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({ name: user.name, email: user.email, phone: user.phone || "", type: user.type });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch user" });
  }
};

// Update only profile fields; type, email and blocked status cannot be changed here.
export const updateUser = async (req, res) => {
  try {
    const { name, phone, password } = req.body;
    const updateData = {};

    if (name !== undefined) {
      if (!name.trim()) return res.status(400).json({ error: "Name cannot be empty" });
      updateData.name = name.trim();
    }
    if (phone !== undefined) updateData.phone = phone.trim();
    if (password !== undefined) {
      if (password.length < 8) {
        return res.status(400).json({ error: "Password must be at least 8 characters" });
      }
      updateData.password = await bcrypt.hash(password, 12);
    }

    const user = await User.findOneAndUpdate(
      { email: req.params.email.trim().toLowerCase(), isBlocked: false },
      { $set: updateData },
      { new: true, runValidators: true }
    ).select("-password");

    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({
      message: "User updated successfully",
      user: { name: user.name, email: user.email, phone: user.phone || "", type: user.type },
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({
      email: email?.trim().toLowerCase(),
      isBlocked: false,
    });

    if (!user || !password || !(await bcrypt.compare(password, user.password))) {
      return res.status(400).json({ error: "Invalid email or password" });
    }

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
    res.status(500).json({ error: "Login failed" });
  }
};
