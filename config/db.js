const mongoose = require("mongoose");
require("dotenv").config();

const RETRY_MS = 15_000;

mongoose.set("strictQuery", true);
// Without a connection, fail straight away instead of holding requests open.
mongoose.set("bufferCommands", false);

const isConnected = () => mongoose.connection.readyState === 1;

// Mongoose reports one general message for every cause. What each server answered tells
// a paused cluster (no reply) from a blocked IP address (a TLS alert).
const causesOf = (err) => {
  const servers = [...(err.reason?.servers?.values() ?? [])].filter((s) => s.error);
  return servers.map((s) => `${s.address}: ${s.error.cause?.code ?? s.error.name} ${s.error.message}`);
};

// Keeps trying until MongoDB answers, so the API recovers on its own when a paused
// cluster is resumed. After the first connection, the driver reconnects by itself.
const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("MONGODB_URI is not set, so no data can be served.");
    return;
  }

  try {
    await mongoose.connect(uri, {
      maxPoolSize: 10,
      socketTimeoutMS: 60_000,
      serverSelectionTimeoutMS: 10_000,
    });
    console.log("MongoDB connected");
  } catch (err) {
    console.error(`MongoDB connection failed, retrying in ${RETRY_MS / 1000}s:`, err.message, causesOf(err));
    await mongoose.disconnect().catch(() => {});
    setTimeout(connectDB, RETRY_MS);
  }
};

module.exports = { connectDB, isConnected };
