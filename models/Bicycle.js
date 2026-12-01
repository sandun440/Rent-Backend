import mongoose from "mongoose";

const bicycleSchema = new mongoose.Schema({
  bicyclenumber: { type: String, required: true, unique: true, trim: true },
  name: { type: String, required: true, trim: true },
  vehicleCategory: {
    type: String,
    enum: ["bicycle", "threewheeler", "scooter"],
    default: "bicycle",
    required: true,
  },
  type: {
    type: String,
    enum: ["Mountain", "Road", "Hybrid", "Other", "Standard", "Tourist", "AC", "Electric", "Petrol"],
    required: true,
  },
  pricePerHour: { type: Number, required: true, min: 0 },
  pricePerDay: { type: Number, required: true, min: 0 },
  pricePerWeek: { type: Number, required: true, min: 0 },
  isAvailable: { type: Boolean, default: true },
  image: { type: String },
  description: { type: String },
});

export default mongoose.model("Bicycle", bicycleSchema);
