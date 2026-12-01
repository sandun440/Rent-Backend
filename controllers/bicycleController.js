import mongoose from "mongoose";
import Bicycle from "../models/Bicycle.js";
import Order from "../models/Order.js";

export const getAllBicycles = async (req, res) => {
  try {
    const vehicles = await Bicycle.find().lean();
    const now = new Date();
    const bookings = await Order.find({
      status: mongoose.trusted({ $in: ["pending", "active"] }),
      endTime: mongoose.trusted({ $gte: now }),
    })
      .select("bicyclenumber")
      .lean();

    const bookedNumbers = new Set(bookings.map((booking) => booking.bicyclenumber));

    res.json(
      vehicles.map((vehicle) => ({
        ...vehicle,
        isBooked: bookedNumbers.has(vehicle.bicyclenumber),
      }))
    );
  } catch (err) {
    console.error("Error fetching vehicles:", err);
    res.status(500).json({ error: "Failed to fetch vehicles" });
  }
};

export const createBicycle = async (req, res) => {
  try {
    const bicycle = await Bicycle.create(req.body);
    res.status(201).json(bicycle);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

export const getBicycleById = async (req, res) => {
  try {
    const bicycle = await Bicycle.findOne({ bicyclenumber: req.params.bicyclenumber });
    if (!bicycle) return res.status(404).json({ error: "Bicycle not found" });
    res.json(bicycle);
  } catch {
    res.status(500).json({ error: "Failed to fetch vehicle" });
  }
};

export const updateBicycle = async (req, res) => {
  try {
    const bicycle = await Bicycle.findOneAndUpdate(
      { bicyclenumber: req.params.bicyclenumber },
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!bicycle) return res.status(404).json({ error: "Bicycle not found" });
    res.json(bicycle);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

export const deleteBicycle = async (req, res) => {
  try {
    const bicycle = await Bicycle.findOneAndDelete({ bicyclenumber: req.params.bicyclenumber });
    if (!bicycle) return res.status(404).json({ error: "Bicycle not found" });
    res.json({ message: "Bicycle deleted" });
  } catch {
    res.status(500).json({ error: "Failed to delete vehicle" });
  }
};
