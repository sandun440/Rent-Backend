import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";
import bicycleRoutes from "./routes/bicycle.js";
import userRoutes from "./routes/users.js";
import orderRoutes from "./routes/orders.js";
import { verifyToken, isAdmin } from "./middleware/auth.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
app.set("trust proxy", 1);
const PORT = process.env.PORT || 5000;
const frontendOrigin = process.env.FRONTEND_URL || "https://rentserviceudawalawa.vercel.app";

app.use(cors({ origin: frontendOrigin }));
app.use(express.json({ limit: "7mb" }));
app.use(express.urlencoded({ limit: "1mb", extended: true }));

const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
app.use("/uploads", express.static(uploadsDir));

app.get("/health", (req, res) => res.json({ status: "ok" }));

app.use("/api", bicycleRoutes);
app.use("/api", userRoutes);
app.use("/api", orderRoutes);

app.post("/api/upload", verifyToken, isAdmin, (req, res) => {
  try {
    const { image } = req.body;
    const matches = image?.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (!matches) return res.status(400).json({ error: "Only JPEG, PNG or WebP images are supported" });

    const buffer = Buffer.from(matches[2], "base64");
    if (buffer.length > 5 * 1024 * 1024) {
      return res.status(413).json({ error: "Image must be 5MB or smaller" });
    }

    const extension = matches[1].split("/")[1].replace("jpeg", "jpg");
    const filename = `bike_${Date.now()}_${crypto.randomUUID()}.${extension}`;
    fs.writeFileSync(path.join(uploadsDir, filename), buffer);
    res.json({ url: `${req.protocol}://${req.get("host")}/uploads/${filename}` });
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({ error: "Upload failed" });
  }
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err);
    process.exit(1);
  });
