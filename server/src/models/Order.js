import mongoose from "mongoose";
const line = new mongoose.Schema({
  slug: String, name: String, price: Number, quantity: { type: Number, min: 1 },
}, { _id: false });
const schema = new mongoose.Schema({
  customerName: { type: String, default: "Guest" },
  tableNumber: { type: Number, default: null }, // set when ordered via a table QR code
  orderType: { type: String, enum: ["dine-in","takeaway"], default: "takeaway" },
  phone: { type: String, default: "" },
  items: [line],
  subtotal: Number, gst: Number, total: Number,
  status: { type: String, enum: ["placed","preparing","ready","completed","cancelled"], default: "placed" },
}, { timestamps: true });
export default mongoose.models.Order || mongoose.model("Order", schema);
