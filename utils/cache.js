// Keeps recent answers in memory. When MongoDB stops answering, the last good
// answer is served instead of an error, so listings stay up through an outage.
const TTL_MS = 60_000;
const MAX_ENTRIES = 300;

const entries = new Map();

const cached = async (key, load) => {
  const hit = entries.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;

  try {
    const value = await load();
    // Forget what no longer exists, such as a listing that was taken down.
    entries.delete(key);
    if (value) entries.set(key, { value, at: Date.now() });
    if (entries.size > MAX_ENTRIES) entries.delete(entries.keys().next().value);
    return value;
  } catch (err) {
    if (!hit) throw err;
    console.warn(`Serving an older copy of ${key}:`, err.message);
    return hit.value;
  }
};

module.exports = { cached, clear: () => entries.clear() };
