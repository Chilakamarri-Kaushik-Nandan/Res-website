import "dotenv/config";
import mongoose from "mongoose";
import MenuItem from "./models/MenuItem.js";
import { houseMenu } from "./data/menuItems.js";

if (!process.env.MONGODB_URI) {
  console.error("Set MONGODB_URI in server/.env before seeding.");
  process.exit(1);
}
await mongoose.connect(process.env.MONGODB_URI);
for (const item of houseMenu) {
  await MenuItem.updateOne({ slug: item.slug }, { $set: item }, { upsert: true });
}
console.log(`Seeded ${houseMenu.length} menu items.`);
await mongoose.disconnect();
