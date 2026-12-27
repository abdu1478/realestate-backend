const Redis = require("ioredis");
require("dotenv").config();

// Redis only speeds up repeat requests. The API must work without it, so a missing
// or dead cache fails fast here and the controllers fall back to MongoDB.
const noCache = { get: async () => null, set: async () => null };

const createClient = (url) => {
  const client = new Redis(url, {
    ...(url.startsWith("rediss://") || url.includes("upstash.io") ? { tls: {} } : {}),
    connectTimeout: 5000,
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    retryStrategy: (attempt) => Math.min(attempt * 2000, 60_000),
  });

  // The client emits an error on every reconnect attempt; log each outage once.
  let reported = false;
  client.on("ready", () => {
    reported = false;
    console.log("Redis connected");
  });
  client.on("error", (err) => {
    if (reported) return;
    reported = true;
    console.warn("Redis unavailable, serving without a cache:", err.message);
  });

  return client;
};

module.exports = process.env.REDIS_URL ? createClient(process.env.REDIS_URL) : noCache;
