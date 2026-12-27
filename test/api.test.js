// API tests. No MongoDB, Redis or Supabase needed: the cache and models are replaced.
const { test, before, after, beforeEach, mock } = require("node:test");
const assert = require("node:assert/strict");

process.env.SUPABASE_URL = "http://supabase.test";
process.env.SUPABASE_SERVICE_ROLE_KEY = "test-key";
process.env.MONGODB_URI = "mongodb://localhost:27017/test";

// In-memory stand-in for Redis, put in place before the app loads the real client.
const store = new Map();
const cache = {
  get: async (key) => store.get(key) ?? null,
  set: async (key, value) => { store.set(key, value); },
};
const redisPath = require.resolve("../utils/redisClient");
require.cache[redisPath] = { id: redisPath, filename: redisPath, loaded: true, exports: cache };

const app = require("../server");
const { Property } = require("../models/model");

let server;
let base;
before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());
beforeEach(() => {
  store.clear();
  mock.restoreAll();
});

// A query like Mongoose's: find().skip().limit().lean()
function fakeQuery(result, calls = {}) {
  return {
    skip(n) { calls.skip = n; return this; },
    limit(n) { calls.limit = n; return this; },
    lean: async () => result,
  };
}

test("an unknown route is a 404", async () => {
  const res = await fetch(`${base}/api/nothing-here`);
  assert.equal(res.status, 404);
});

test("favourites need a sign-in token", async () => {
  for (const [method, path] of [
    ["GET", "/api/users/favourites"],
    ["POST", "/api/users/favourites"],
    ["DELETE", "/api/users/favourites/abc"],
  ]) {
    const res = await fetch(base + path, { method });
    assert.equal(res.status, 401, `${method} ${path}`);
  }
});

test("a badly formed property ID is refused", async () => {
  const find = mock.method(Property, "findById");
  const res = await fetch(`${base}/api/properties/not-an-id`);
  assert.equal(res.status, 400);
  assert.equal(find.mock.callCount(), 0);
});

test("listings are paginated, with at most 50 per page", async () => {
  const calls = {};
  mock.method(Property, "find", () => fakeQuery([{ location: "Bole" }], calls));
  mock.method(Property, "countDocuments", async () => 1);

  const res = await fetch(`${base}/api/properties?page=2&limit=500`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { data: [{ location: "Bole" }], total: 1, page: 2, limit: 50 });
  assert.deepEqual(calls, { skip: 50, limit: 50 });
});

test("a repeated request is served from the cache", async () => {
  const find = mock.method(Property, "find", () => fakeQuery([]));
  mock.method(Property, "countDocuments", async () => 0);

  await fetch(`${base}/api/properties`);
  const res = await fetch(`${base}/api/properties`);
  assert.equal(res.status, 200);
  assert.equal(find.mock.callCount(), 1);
});

test("listings still load when the cache is down", async () => {
  mock.method(cache, "get", async () => { throw new Error("cache down"); });
  mock.method(cache, "set", async () => { throw new Error("cache down"); });
  mock.method(Property, "find", () => fakeQuery([]));
  mock.method(Property, "countDocuments", async () => 0);

  const res = await fetch(`${base}/api/properties`);
  assert.equal(res.status, 200);
});

test("the live site's origin is allowed by CORS", async () => {
  const origin = "https://nova-properties-rho.vercel.app";
  const res = await fetch(`${base}/api/nothing-here`, { headers: { origin } });
  assert.equal(res.headers.get("access-control-allow-origin"), origin);
});

test("with no database, the API answers 503 and the health check says why", async () => {
  mock.method(console, "error", () => {});
  const res = await fetch(`${base}/api/properties`);
  assert.equal(res.status, 503);
  assert.match((await res.json()).message, /database is unavailable/i);

  const health = await fetch(`${base}/health`);
  assert.equal(health.status, 200);
  assert.equal((await health.json()).database, "unreachable");
});

test("demo listings match the schema and use photos that exist", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const { Agent } = require("../models/model");
  const { agents, properties } = require("../scripts/seed");

  for (const doc of properties) assert.ifError(new Property(doc).validateSync());
  for (const doc of agents) assert.ifError(new Agent(doc).validateSync());

  const urls = [...properties.flatMap((p) => p.images), ...agents.map((a) => a.image)];
  for (const url of urls) {
    assert.ok(fs.existsSync(path.join(__dirname, "../public", new URL(url).pathname)), url);
  }
});
