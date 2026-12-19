import { Router } from "express";
import { requireAdmin } from "../middleware/admin.js";
import MenuItem from "../models/MenuItem.js";
import { houseMenu } from "../data/menuItems.js";
import { dbState } from "../config/db.js";

const router = Router();

// GET /api/menu?category=Mains&veg=true&search=paneer
router.get("/", async (req, res, next) => {
  try {
    const { category, veg, search } = req.query;
    let items;
    if (dbState.connected) {
      const filter = { available: true };
      if (category && category !== "All") filter.category = category;
      if (veg === "true") filter.veg = true;
      items = await MenuItem.find(filter).lean();
      if (!items.length) items = houseMenu; // DB connected but not seeded yet
    } else {
      items = houseMenu;
    }
    if (category && category !== "All") items = items.filter(i => i.category === category);
    if (veg === "true") items = items.filter(i => i.veg);
    if (search) {
      const q = String(search).toLowerCase();
      items = items.filter(i => (i.name + " " + i.description).toLowerCase().includes(q));
    }
    res.json({ items: items.map(i => ({ ...i, id: i.slug })) });
  } catch (err) { next(err); }
});


const slugify = name => name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Admin: add a dish
router.post("/", requireAdmin, async (req, res, next) => {
  try {
    const { name, category, price, veg = true, signature = false, description = "" } = req.body || {};
    if (!name?.trim() || !category?.trim() || !(Number(price) >= 0)) {
      return res.status(400).json({ error: "name, category and a valid price are required." });
    }
    const dish = { slug: slugify(name), name: name.trim(), category: category.trim(),
      price: Number(price), veg: Boolean(veg), signature: Boolean(signature), description, available: true };
    if (dbState.connected) await MenuItem.updateOne({ slug: dish.slug }, { $set: dish }, { upsert: true });
    else {
      const i = houseMenu.findIndex(d => d.slug === dish.slug);
      if (i >= 0) houseMenu[i] = dish; else houseMenu.push(dish);
    }
    res.status(201).json({ item: { ...dish, id: dish.slug } });
  } catch (err) { next(err); }
});

// Admin: update a dish (price, availability, description, ...)
router.patch("/:slug", requireAdmin, async (req, res, next) => {
  try {
    const allowed = ["name", "category", "price", "veg", "signature", "description", "available"];
    const patch = Object.fromEntries(Object.entries(req.body || {}).filter(([k]) => allowed.includes(k)));
    if (patch.price !== undefined) patch.price = Number(patch.price);
    if (dbState.connected) {
      const updated = await MenuItem.findOneAndUpdate({ slug: req.params.slug }, patch, { new: true }).lean();
      if (!updated) return res.status(404).json({ error: "Dish not found" });
      return res.json({ item: { ...updated, id: updated.slug } });
    }
    const dish = houseMenu.find(d => d.slug === req.params.slug);
    if (!dish) return res.status(404).json({ error: "Dish not found" });
    Object.assign(dish, patch);
    res.json({ item: { ...dish, id: dish.slug } });
  } catch (err) { next(err); }
});

// Admin: remove a dish
router.delete("/:slug", requireAdmin, async (req, res, next) => {
  try {
    if (dbState.connected) await MenuItem.deleteOne({ slug: req.params.slug });
    else {
      const i = houseMenu.findIndex(d => d.slug === req.params.slug);
      if (i >= 0) houseMenu.splice(i, 1);
    }
    res.json({ ok: true });
  } catch (err) { next(err); }
});

export default router;
