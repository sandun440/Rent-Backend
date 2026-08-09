import mongoose from "mongoose";

const bicycleSchema = new mongoose.Schema({
  bicyclenumber: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  // vehicleCategory distinguishes bicycles from three-wheelers
  vehicleCategory: {
    type: String,
    enum: ["bicycle", "threewheeler"],
    default: "bicycle",
    required: true,
  },
  type: { 
    type: String, 
    // Bicycle types + Three Wheeler types combined
    enum: ["Mountain", "Road", "Hybrid", "Other", "Standard", "Tourist", "AC"],
    required: true,
  },
  pricePerHour: { type: Number, required: true },
  pricePerDay: { type: Number, required: true },
  pricePerWeek: { type: Number, required: true },
  isAvailable: { type: Boolean, default: true },
  image: { type: String },
  description: { type: String },
});

export default mongoose.model("Bicycle", bicycleSchema);
