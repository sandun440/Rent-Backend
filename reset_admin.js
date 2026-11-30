import mongoose from "mongoose";
import dotenv from "dotenv";
import bcrypt from "bcrypt";
import User from "./models/User.js";

dotenv.config();

async function resetAdmin() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in .env before running this script");
  }
  if (password.length < 12) throw new Error("ADMIN_PASSWORD must be at least 12 characters");

  try {
    await mongoose.connect(process.env.MONGO_URI);
    const hashedPassword = await bcrypt.hash(password, 12);
    await User.findOneAndUpdate(
      { email: email.trim().toLowerCase() },
      { $set: { password: hashedPassword, type: "admin" } },
      { new: true, upsert: true, runValidators: true }
    );
    console.log("Admin account reset successfully");
  } finally {
    await mongoose.disconnect();
  }
}

resetAdmin().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
