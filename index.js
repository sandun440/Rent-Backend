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
app.disable("x-powered-by");
app.set("trust proxy", 1);
mongoose.set("sanitizeFilter", true);

const PORT = process.env.PORT || 5000;
const defaultOrigins = [
  "https://rentserviceudawalawa.lk",
  "https://www.rentserviceudawalawa.lk",
  "https://rentserviceudawalawa.vercel.app",
];
const envOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const allowedOrigins = new Set([
  ...defaultOrigins,
  ...envOrigins,
  ...(process.env.NODE_ENV !== "production" ? ["http://localhost:5173", "http://localhost:3000"] : []),
]);
const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret) {
  throw new Error("JWT_SECRET must be configured");
}
if (jwtSecret.length < 32) {
  console.warn("JWT_SECRET should be rotated to a random value with at least 32 characters");
}

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.has(origin)) {
      return callback(null, true);
    }
    return callback(new Error("Not allowed by CORS"));
  },
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  optionsSuccessStatus: 204,
}));

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  if (req.secure) {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  next();
});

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

    const isJpeg = buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    const isPng = buffer.length > 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const isWebp = buffer.length > 12 && buffer.subarray(0, 4).toString() === "RIFF" && buffer.subarray(8, 12).toString() === "WEBP";
    if ((matches[1] === "image/jpeg" && !isJpeg) || (matches[1] === "image/png" && !isPng) || (matches[1] === "image/webp" && !isWebp)) {
      return res.status(400).json({ error: "Image content does not match its file type" });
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
