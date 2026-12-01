import Order from "../models/Order.js";
import Bicycle from "../models/Bicycle.js";
import User from "../models/User.js";

const calculateTotalCost = (start, end, rentalType, bicycle) => {
  const durationHours = (end - start) / (1000 * 60 * 60);
  const durationDays = (end - start) / (1000 * 60 * 60 * 24);
  const durationWeeks = (end - start) / (1000 * 60 * 60 * 24 * 7);

  switch (rentalType) {
    case "hourly":
      return Math.min(
        Math.max(1, Math.ceil(durationHours)) * bicycle.pricePerHour,
        Math.max(1, Math.ceil(durationDays)) * bicycle.pricePerDay
      );
    case "daily":
      return Math.min(
        Math.max(1, Math.ceil(durationDays)) * bicycle.pricePerDay,
        Math.max(1, Math.ceil(durationWeeks)) * bicycle.pricePerWeek
      );
    case "weekly":
      return Math.max(1, Math.ceil(durationWeeks)) * bicycle.pricePerWeek;
    default:
      throw new Error("Invalid rental type");
  }
};

const hasOrderAccess = (req, order) =>
  req.user?.type === "admin" || req.user?.email === order.userEmail;

export const getAllOrders = async (req, res) => {
  try {
    res.json(await Order.find().sort({ createdAt: -1 }));
  } catch {
    res.status(500).json({ error: "Failed to fetch orders" });
  }
};

export const getOrdersByEmail = async (req, res) => {
  try {
    const email = decodeURIComponent(req.params.email).trim().toLowerCase();
    if (req.user.type !== "admin" && req.user.email !== email) {
      return res.status(403).json({ error: "Access denied." });
    }
    res.json(await Order.find({ userEmail: email }).sort({ createdAt: -1 }));
  } catch {
    res.status(500).json({ error: "Failed to fetch orders" });
  }
};

export const createOrder = async (req, res) => {
  try {
    const { phone, bicyclenumber, startTime, endTime, rentalType } = req.body;
    const phoneNumber = typeof phone === "string" ? phone.trim() : "";
    if (!phoneNumber) {
      return res.status(400).json({ error: "Phone number is required to place an order" });
    }
    const userEmail = req.user.email;

    const user = await User.findOne({ email: userEmail, isBlocked: false });
    if (!user) return res.status(400).json({ error: "User not found or account blocked" });

    const bicycle = await Bicycle.findOne({ bicyclenumber });
    if (!bicycle) return res.status(404).json({ error: "Vehicle not found" });
    if (!bicycle.isAvailable) return res.status(400).json({ error: "Vehicle is currently unavailable" });

    const start = new Date(startTime);
    const end = new Date(endTime);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      return res.status(400).json({ error: "A valid end time after the start time is required" });
    }

    const overlappingOrder = await Order.findOne({
      bicyclenumber,
      status: { $in: ["pending", "active"] },
      startTime: { $lt: end },
      endTime: { $gt: start },
    });
    if (overlappingOrder) {
      return res.status(409).json({ error: "This vehicle is already reserved for the selected time window." });
    }

    if (!user.phone?.trim()) {
      user.phone = phoneNumber;
      await user.save();
    }

    const order = await Order.create({
      userEmail,
      name: user.name,
      phone: phoneNumber,
      bicyclenumber,
      rentalType,
      startTime: start,
      endTime: end,
      totalCost: calculateTotalCost(start, end, rentalType, bicycle),
      status: "active",
    });

    res.status(201).json(order);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

export const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: "Order not found" });
    if (!hasOrderAccess(req, order)) return res.status(403).json({ error: "Access denied." });
    res.json(order);
  } catch {
    res.status(404).json({ error: "Order not found" });
  }
};

export const updateOrder = async (req, res) => {
  try {
    const { endTime, status } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: "Order not found" });

    const updateData = {};
    if (status !== undefined) updateData.status = status;

    if (endTime !== undefined) {
      const start = new Date(order.startTime);
      const end = new Date(endTime);
      if (Number.isNaN(end.getTime()) || end <= start) {
        return res.status(400).json({ error: "End time must be after start time" });
      }

      const overlappingOrder = await Order.findOne({
        _id: { $ne: order._id },
        bicyclenumber: order.bicyclenumber,
        status: { $in: ["pending", "active"] },
        startTime: { $lt: end },
        endTime: { $gt: start },
      });
      if (overlappingOrder) {
        return res.status(409).json({ error: "Updated time window overlaps another reservation" });
      }

      const bicycle = await Bicycle.findOne({ bicyclenumber: order.bicyclenumber });
      if (!bicycle) return res.status(400).json({ error: "Vehicle not found" });
      updateData.endTime = end;
      updateData.totalCost = calculateTotalCost(start, end, order.rentalType, bicycle);
    }

    const updatedOrder = await Order.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      { new: true, runValidators: true }
    );
    res.json(updatedOrder);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

export const deleteOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: "Order not found" });
    await Order.findByIdAndUpdate(req.params.id, { status: "cancelled" });
    res.json({ message: "Order cancelled successfully" });
  } catch {
    res.status(500).json({ error: "Failed to cancel order" });
  }
};

export const getBicycleAvailability = async (req, res) => {
  try {
    const now = new Date();
    const orders = await Order.find({
      bicyclenumber: req.params.bicyclenumber,
      status: { $in: ["pending", "active"] },
      endTime: { $gte: now },
    }).select("startTime endTime status bicyclenumber");
    res.json(orders);
  } catch {
    res.status(500).json({ error: "Failed to fetch availability" });
  }
};
