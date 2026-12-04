import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({
  userEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
  name: { type: String, required: true },
  phone: { type: String, default: "" },
  bookingKind: {
    type: String,
    enum: ["vehicle", "package"],
    default: "vehicle",
  },
  bicyclenumber: { type: String, required: true, index: true },
  packageId: { type: String, default: "" },
  packageName: { type: String, default: "" },
  peopleCount: { type: Number, default: 1, min: 1 },
  timeSlot: { type: String, default: "" },
  notes: { type: String, default: "" },
  rentalType: {
    type: String,
    enum: ["hourly", "daily", "weekly", "dam_ride", "half_day", "full_day"],
    required: true,
  },
  paymentMethod: {
    type: String,
    enum: ["cash", "card"],
    default: "cash",
  },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
  totalCost: { type: Number, required: true, min: 0 },
  status: {
    type: String,
    enum: ["pending", "active", "completed", "cancelled"],
    default: "pending",
  },
  createdAt: { type: Date, default: Date.now, index: true },
});

orderSchema.index({ bicyclenumber: 1, status: 1, startTime: 1, endTime: 1 });

export default mongoose.model("Order", orderSchema);
