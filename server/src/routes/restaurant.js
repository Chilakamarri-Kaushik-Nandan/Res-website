import { Router } from "express";
import { restaurant, openStatus } from "../data/restaurant.js";
import { houseMenu } from "../data/menuItems.js";

const router = Router();

// Public restaurant profile + live open/closed status + today's specials.
// Specials rotate deterministically by day so the homepage changes daily.
router.get("/", (req, res) => {
  const signatures = houseMenu.filter(i => i.signature && i.available !== false);
  const day = Math.floor(Date.now() / 86400000);
  const specials = signatures.length
    ? [0, 1, 2].map(k => signatures[(day + k) % signatures.length])
    : [];
  res.json({ restaurant, status: openStatus(), specials });
});

export default router;
