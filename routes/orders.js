import express from "express";
import { getAllOrders, createOrder, getOrderById, updateOrder, deleteOrder, getOrdersByEmail } from "../controllers/orderController.js";
import { verifyToken, isAdmin } from "../middleware/auth.js";

const router = express.Router();

router.get("/orders", verifyToken, isAdmin, getAllOrders);
router.get("/orders/user/:email", verifyToken, getOrdersByEmail);
router.post("/orders", verifyToken, createOrder);
router.get("/orders/:id", verifyToken, getOrderById);
router.put("/orders/:id", verifyToken, isAdmin, updateOrder);
router.delete("/orders/:id", verifyToken, isAdmin, deleteOrder);

export default router;
