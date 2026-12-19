import { Router } from "express";
import Order from "../models/Order.js";
import Reservation from "../models/Reservation.js";
import { dbState } from "../config/db.js";
import { requireAdmin } from "../middleware/admin.js";
import { memoryOrders } from "./orders.js";
import { memoryReservations } from "./reservations.js";

const router = Router();

// Dashboard numbers for the admin panel.
router.get("/stats", requireAdmin, async (req, res, next) => {
  try {
    const orders = dbState.connected ? await Order.find().lean() : memoryOrders;
    const reservations = dbState.connected ? await Reservation.find().lean() : memoryReservations;
    const today = new Date().toDateString();
    const todays = orders.filter(o => new Date(o.createdAt).toDateString() === today && o.status !== "cancelled");
    res.json({
      ordersToday: todays.length,
      revenueToday: todays.reduce((s, o) => s + (o.total || 0), 0),
      activeOrders: orders.filter(o => ["placed", "preparing", "ready"].includes(o.status)).length,
      pendingReservations: reservations.filter(r => r.status === "pending").length,
      totalOrders: orders.length,
      totalReservations: reservations.length,
    });
  } catch (err) { next(err); }
});

export default router;
