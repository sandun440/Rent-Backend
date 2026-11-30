import express from "express";
import { getAllUsers, createUser, getUserById, updateUser, loginUser } from "../controllers/userController.js";
import { verifyToken, isAdmin, isSelfOrAdmin } from "../middleware/auth.js";

const router = express.Router();

router.get("/users", verifyToken, isAdmin, getAllUsers);
router.post("/users", createUser);
router.post("/login", loginUser);
router.get("/users/:email", verifyToken, isSelfOrAdmin, getUserById);
router.put("/users/:email", verifyToken, isSelfOrAdmin, updateUser);

export default router;
