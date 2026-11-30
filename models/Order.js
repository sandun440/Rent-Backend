import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({
  userEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
  name: { type: String, required: true },
  phone: { type: String, default: "" },
  bicyclenumber: { type: String, required: true, index: true },
  rentalType: {
    type: String,
    enum: ["hourly", "daily", "weekly"],
    required: true
  },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
  totalCost: { type: Number, required: true, min: 0 },
  status: {
    type: String,
    enum: ["pending", "active", "completed", "cancelled"],
    default: "pending"
  },
  createdAt: { type: Date, default: Date.now, index: true },
});

orderSchema.index({ bicyclenumber: 1, status: 1, startTime: 1, endTime: 1 });

export default mongoose.model("Order", orderSchema);
