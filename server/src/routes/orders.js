import { Router } from "express";
import Order from "../models/Order.js";
import { houseMenu } from "../data/menuItems.js";
import { dbState } from "../config/db.js";
import { requireAdmin } from "../middleware/admin.js";

const router = Router();
const memory = [];
const priceOf = slug => houseMenu.find(i => i.slug === slug);

// POST /api/orders  { customerName, phone, tableNumber?, items: [{ slug, quantity }] }
// tableNumber is set automatically when a guest orders via their table QR code (?table=5).
// Prices are always taken from the server menu, never trusted from the client.
router.post("/", async (req, res, next) => {
  try {
    const { customerName = "Guest", phone = "", items = [], tableNumber = null } = req.body || {};
    if (!Array.isArray(items) || !items.length) {
      return res.status(400).json({ error: "items must be a non-empty array of { slug, quantity }." });
    }
    const lines = [];
    for (const line of items) {
      const dish = priceOf(line.slug);
      const quantity = Number(line.quantity);
      if (!dish || !(quantity >= 1 && quantity <= 50)) {
        return res.status(400).json({ error: `Invalid item: ${line.slug}` });
      }
      lines.push({ slug: dish.slug, name: dish.name, price: dish.price, quantity });
    }
    const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0);
    const gst = Math.round(subtotal * 0.05);
    const table = tableNumber === null || tableNumber === "" ? null : Number(tableNumber);
    if (table !== null && !(Number.isInteger(table) && table >= 1 && table <= 200)) {
      return res.status(400).json({ error: "tableNumber must be a whole number between 1 and 200." });
    }
    const payload = { customerName, phone, items: lines, subtotal, gst, total: subtotal + gst,
      tableNumber: table, orderType: table ? "dine-in" : "takeaway" };
    let saved;
    if (dbState.connected) saved = await Order.create(payload);
    else { saved = { ...payload, _id: `mem-${Date.now()}`, status: "placed", createdAt: new Date() }; memory.unshift(saved); }
    res.status(201).json({ message: "Order placed", order: saved });
  } catch (err) { next(err); }
});

router.get("/", requireAdmin, async (req, res, next) => {
  try {
    const orders = dbState.connected
      ? await Order.find().sort({ createdAt: -1 }).limit(200).lean()
      : memory;
    res.json({ orders });
  } catch (err) { next(err); }
});


// Public order tracking by id (used by the guest's confirmation screen)
router.get("/:id", async (req, res, next) => {
  try {
    const order = dbState.connected
      ? await Order.findById(req.params.id).lean().catch(() => null)
      : memory.find(o => o._id === req.params.id);
    if (!order) return res.status(404).json({ error: "Order not found" });
    res.json({ order });
  } catch (err) { next(err); }
});

// Admin/kitchen: move an order through its lifecycle
router.patch("/:id/status", requireAdmin, async (req, res, next) => {
  try {
    const { status } = req.body || {};
    const valid = ["placed", "preparing", "ready", "completed", "cancelled"];
    if (!valid.includes(status)) return res.status(400).json({ error: `status must be one of ${valid.join(", ")}` });
    if (dbState.connected) {
      const order = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true }).lean();
      if (!order) return res.status(404).json({ error: "Order not found" });
      return res.json({ order });
    }
    const order = memory.find(o => o._id === req.params.id);
    if (!order) return res.status(404).json({ error: "Order not found" });
    order.status = status;
    res.json({ order });
  } catch (err) { next(err); }
});

export const memoryOrders = memory;
export default router;
