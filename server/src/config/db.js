import mongoose from "mongoose";

export const dbState = { connected: false };

export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.warn("[db] MONGODB_URI not set — using built-in house menu and in-memory storage.");
    return false;
  }
  try {
    await mongoose.connect(uri);
    dbState.connected = true;
    console.log("[db] Connected to MongoDB");
    return true;
  } catch (err) {
    console.error("[db] MongoDB connection failed, falling back to the house menu:", err.message);
    return false;
  }
}
