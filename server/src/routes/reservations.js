import { Router } from "express";
import Reservation from "../models/Reservation.js";
import { dbState } from "../config/db.js";
import { requireAdmin } from "../middleware/admin.js";

const router = Router();
const memory = [];

router.post("/", async (req, res, next) => {
  try {
    const { name, phone, date, time, guests, notes = "" } = req.body || {};
    if (!name?.trim() || !phone?.trim() || !date || !time || !guests) {
      return res.status(400).json({ error: "name, phone, date, time and guests are required." });
    }
    const payload = { name: name.trim(), phone: phone.trim(), date, time, guests: Number(guests), notes };
    if (!(payload.guests >= 1 && payload.guests <= 50)) {
      return res.status(400).json({ error: "guests must be between 1 and 50." });
    }
    let saved;
    if (dbState.connected) saved = await Reservation.create(payload);
    else { saved = { ...payload, _id: `mem-${Date.now()}`, status: "pending", createdAt: new Date() }; memory.unshift(saved); }
    res.status(201).json({ message: "Reservation received", reservation: saved });
  } catch (err) { next(err); }
});

router.get("/", requireAdmin, async (req, res, next) => {
  try {
    const reservations = dbState.connected
      ? await Reservation.find().sort({ createdAt: -1 }).limit(200).lean()
      : memory;
    res.json({ reservations });
  } catch (err) { next(err); }
});


router.patch("/:id/status", requireAdmin, async (req, res, next) => {
  try {
    const { status } = req.body || {};
    if (!["pending", "confirmed", "cancelled"].includes(status)) {
      return res.status(400).json({ error: "status must be pending, confirmed or cancelled" });
    }
    if (dbState.connected) {
      const reservation = await Reservation.findByIdAndUpdate(req.params.id, { status }, { new: true }).lean();
      if (!reservation) return res.status(404).json({ error: "Reservation not found" });
      return res.json({ reservation });
    }
    const reservation = memory.find(r => r._id === req.params.id);
    if (!reservation) return res.status(404).json({ error: "Reservation not found" });
    reservation.status = status;
    res.json({ reservation });
  } catch (err) { next(err); }
});

export const memoryReservations = memory;
export default router;
