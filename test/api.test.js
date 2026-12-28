// API tests. No MongoDB or Supabase needed: the models are replaced.
const { test, before, after, beforeEach, mock } = require("node:test");
const assert = require("node:assert/strict");

process.env.SUPABASE_URL = "http://supabase.test";
process.env.SUPABASE_SERVICE_ROLE_KEY = "test-key";
process.env.MONGODB_URI = "mongodb://localhost:27017/test";

const app = require("../server");
const { Property, UserMessage } = require("../models/model");
const cache = require("../utils/cache");

let server;
let base;
before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());
beforeEach(() => {
  cache.clear();
  mock.restoreAll();
  mock.timers.reset();
});

// A query like Mongoose's: find().sort().skip().limit().lean()
function fakeQuery(result, calls = {}) {
  return {
    sort() { return this; },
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

test("listings outlive the database once they have been read", async () => {
  mock.method(console, "warn", () => {});
  mock.method(Property, "countDocuments", async () => 1);
  const find = mock.method(Property, "find", () => fakeQuery([{ location: "Bole" }]));
  await fetch(`${base}/api/properties`);

  mock.timers.enable({ apis: ["Date"], now: Date.now() + 5 * 60_000 });
  find.mock.mockImplementation(() => { throw new Error("database down"); });
  const res = await fetch(`${base}/api/properties`);
  assert.equal(res.status, 200);
  assert.deepEqual((await res.json()).data, [{ location: "Bole" }]);
  assert.equal(find.mock.callCount(), 2);
});

test("a page size below one falls back to the default", async () => {
  const calls = {};
  mock.method(Property, "find", () => fakeQuery([], calls));
  mock.method(Property, "countDocuments", async () => 0);
  await fetch(`${base}/api/properties?limit=-5`);
  assert.equal(calls.limit, 14);
});

const send = (body) =>
  fetch(`${base}/api/contact`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const message = { fullName: "Sara", email: "sara@example.com", phone: "0911", message: "Is it still free?" };

test("a message is stored, and the sender's IP address is not sent back", async () => {
  const saved = [];
  mock.method(UserMessage.prototype, "save", async function () { saved.push(this); });
  const res = await send({ ...message, propertyId: "sample-1" });
  assert.equal(res.status, 201);
  assert.deepEqual(await res.json(), { success: true, message: "Message submitted successfully" });
  assert.equal(saved.length, 1);
  assert.ok(saved[0].ipAddress);
  assert.equal(saved[0].propertyId, undefined);
});

test("an incomplete message is refused with a reason", async () => {
  const save = mock.method(UserMessage.prototype, "save", async () => {});
  const res = await send({ ...message, email: "sara" });
  assert.equal(res.status, 400);
  assert.match((await res.json()).message, /email address/);
  assert.equal(save.mock.callCount(), 0);
});

test("the live site's origin is allowed by CORS", async () => {
  const origin = "https://nova-properties-rho.vercel.app";
  const res = await fetch(`${base}/api/nothing-here`, { headers: { origin } });
  assert.equal(res.headers.get("access-control-allow-origin"), origin);

  const other = await fetch(`${base}/health`, { headers: { origin: "https://elsewhere.example" } });
  assert.equal(other.headers.get("access-control-allow-origin"), null);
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
