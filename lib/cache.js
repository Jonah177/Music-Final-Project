/*
A small in-memory cache for the server: Deezer and MusicBrainz answers, and
whole answer checks, so a class full of players guessing "HUMBLE." costs one
Deezer lookup instead of thirty (Deezer allows 50 requests per 5 seconds).

cached(store, key, compute) returns the stored value while it's fresh, and
shares one pending computation between callers asking at the same time.
Failures (thrown errors) are never stored, so they're retried next time.
It lives as long as the server process: a restart starts it empty.
*/
// `ttlFor(value)` (optional) picks a shorter lifetime for some values.
export function createStore({ ttlMs = 24 * 60 * 60 * 1000, maxEntries = 5000, ttlFor = null } = {}) {
  return { ttlMs, maxEntries, ttlFor, entries: new Map(), pending: new Map() };
}

export async function cached(store, key, compute) {
  const hit = store.entries.get(key);
  if (hit && hit.expires > Date.now()) return hit.value;
  if (hit) store.entries.delete(key);
  if (store.pending.has(key)) return store.pending.get(key);

  const promise = (async () => {
    try {
      const value = await compute();
      const ttl = store.ttlFor ? store.ttlFor(value) ?? store.ttlMs : store.ttlMs;
      store.entries.set(key, { value, expires: Date.now() + ttl });
      // Map keeps insertion order, so the first key is the oldest.
      while (store.entries.size > store.maxEntries) store.entries.delete(store.entries.keys().next().value);
      return value;
    } finally {
      store.pending.delete(key);
    }
  })();
  store.pending.set(key, promise);
  return promise;
}
