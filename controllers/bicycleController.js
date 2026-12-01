import Bicycle from "../models/Bicycle.js";
import Order from "../models/Order.js";

export const getAllBicycles = async (req, res) => {
  try {
    const vehicles = await Bicycle.find().lean();
    const now = new Date();

    const vehiclesWithStatus = await Promise.all(
      vehicles.map(async (vehicle) => {
        const activeBooking = await Order.exists({
          bicyclenumber: vehicle.bicyclenumber,
          status: { $in: ["pending", "active"] },
          endTime: { $gte: now },
        });

        return {
          ...vehicle,
          isBooked: Boolean(activeBooking),
        };
      })
    );

    res.json(vehiclesWithStatus);
  } catch {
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
