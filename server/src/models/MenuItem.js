import mongoose from "mongoose";
const schema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true },
  name: { type: String, required: true, trim: true },
  category: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  veg: { type: Boolean, default: true },
  signature: { type: Boolean, default: false },
  description: { type: String, default: "" },
  available: { type: Boolean, default: true },
}, { timestamps: true });
export default mongoose.models.MenuItem || mongoose.model("MenuItem", schema);
