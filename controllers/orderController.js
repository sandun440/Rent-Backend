import Order from "../models/Order.js";
import Bicycle from "../models/Bicycle.js";
import User from "../models/User.js";

// Get all orders
export const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find();
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get orders by user email
export const getOrdersByEmail = async (req, res) => {
  try {
    const orders = await Order.find({ userEmail: req.params.email });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Create a new order
export const createOrder = async (req, res) => {
  try {
    const { userEmail, name, phone, bicyclenumber, startTime, endTime, rentalType } = req.body;

    // Validate user exists
    const user = await User.findOne({ email: userEmail, isBlocked: false });
    if (!user) return res.status(400).json({ error: "User not found or account blocked" });

    // If user provided a phone number and didn't have one saved, update user profile automatically
    if (phone && (!user.phone || user.phone.trim() === "")) {
      user.phone = phone;
      await user.save();
    }

    // Check if bicycle exists
    const bicycle = await Bicycle.findOne({ bicyclenumber });
    if (!bicycle) {
      return res.status(404).json({ error: "Vehicle not found" });
    }

    const start = new Date(startTime);
    const end = endTime ? new Date(endTime) : null;

    if (end && end <= start) {
      return res.status(400).json({ error: "End time must be after start time" });
    }

    // Check for date-range overlap with existing active orders for this bicycle
    if (end) {
      const overlappingOrder = await Order.findOne({
        bicyclenumber,
        status: "active",
        $or: [
          {
            startTime: { $lt: end },
            endTime: { $gt: start }
          }
        ]
      });

      if (overlappingOrder) {
        return res.status(400).json({
          error: "This vehicle is already reserved for the selected date & time window."
        });
      }
    }

    // Calculate totalCost with Best-Rate Protection (Cap hourly to daily, daily to weekly)
    let totalCost = 0;
    if (end) {
      const durationHours = (end - start) / (1000 * 60 * 60);
      const durationDays = (end - start) / (1000 * 60 * 60 * 24);
      const durationWeeks = (end - start) / (1000 * 60 * 60 * 24 * 7);

      switch (rentalType) {
        case "hourly": {
          const rawHourly = Math.max(1, Math.ceil(durationHours)) * bicycle.pricePerHour;
          const maxDailyCap = Math.max(1, Math.ceil(durationDays)) * bicycle.pricePerDay;
          totalCost = Math.min(rawHourly, maxDailyCap);
          break;
        }
        case "daily": {
          const rawDaily = Math.max(1, Math.ceil(durationDays)) * bicycle.pricePerDay;
          const maxWeeklyCap = Math.max(1, Math.ceil(durationWeeks)) * bicycle.pricePerWeek;
          totalCost = Math.min(rawDaily, maxWeeklyCap);
          break;
        }
        case "weekly": {
          totalCost = Math.max(1, Math.ceil(durationWeeks)) * bicycle.pricePerWeek;
          break;
        }
        default:
          return res.status(400).json({ error: "Invalid rental type" });
      }
    }

    const order = new Order({
      userEmail,
      name: user.name || name,
      phone: phone || user.phone || "",
      bicyclenumber,
      rentalType,
      startTime: start,
      endTime: end,
      totalCost,
      status: "active",
    });

    await order.save();

    res.status(201).json(order);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// Get a single order by ID
export const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: "Order not found" });
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Update an order (end time, status, etc.)
export const updateOrder = async (req, res) => {
  try {
    const { endTime, status } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: "Order not found" });

    const updateData = {};
    if (endTime) updateData.endTime = new Date(endTime);
    if (status) updateData.status = status;

    // Recalculate totalCost if endTime is updated
    if (endTime) {
      const start = new Date(order.startTime);
      const end = new Date(endTime);
      if (end <= start) return res.status(400).json({ error: "End time must be after start time" });

      const bicycle = await Bicycle.findOne({ bicyclenumber: order.bicyclenumber });
      if (!bicycle) return res.status(400).json({ error: "Vehicle not found" });

      const durationHours = (end - start) / (1000 * 60 * 60);
      const durationDays = (end - start) / (1000 * 60 * 60 * 24);
      const durationWeeks = (end - start) / (1000 * 60 * 60 * 24 * 7);

      switch (order.rentalType) {
        case "hourly": {
          const rawHourly = Math.max(1, Math.ceil(durationHours)) * bicycle.pricePerHour;
          const maxDailyCap = Math.max(1, Math.ceil(durationDays)) * bicycle.pricePerDay;
          updateData.totalCost = Math.min(rawHourly, maxDailyCap);
          break;
        }
        case "daily": {
          const rawDaily = Math.max(1, Math.ceil(durationDays)) * bicycle.pricePerDay;
          const maxWeeklyCap = Math.max(1, Math.ceil(durationWeeks)) * bicycle.pricePerWeek;
          updateData.totalCost = Math.min(rawDaily, maxWeeklyCap);
          break;
        }
        case "weekly": {
          updateData.totalCost = Math.max(1, Math.ceil(durationWeeks)) * bicycle.pricePerWeek;
          break;
        }
      }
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

// Delete an order (cancel)
export const deleteOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: "Order not found" });

    await Order.findByIdAndDelete(req.params.id);
    res.json({ message: "Order cancelled successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get active/booked time ranges for a bicycle
export const getBicycleAvailability = async (req, res) => {
  try {
    const { bicyclenumber } = req.params;
    const now = new Date();
    const orders = await Order.find({
      bicyclenumber,
      status: "active",
      $or: [{ endTime: { $gte: now } }, { endTime: null }],
    }).select("startTime endTime status bicyclenumber");

    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
