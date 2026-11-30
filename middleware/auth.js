import jwt from "jsonwebtoken";

export const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const [scheme, token] = authHeader?.split(" ") || [];

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ error: "Access denied. Valid bearer token required." });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
};

export const isAdmin = (req, res, next) => {
  if (req.user?.type === "admin") return next();
  res.status(403).json({ error: "Access denied. Admin only." });
};

export const isSelfOrAdmin = (req, res, next) => {
  const requestedEmail = decodeURIComponent(req.params.email || "").trim().toLowerCase();
  if (req.user?.type === "admin" || req.user?.email?.toLowerCase() === requestedEmail) {
    return next();
  }
  res.status(403).json({ error: "Access denied." });
};
