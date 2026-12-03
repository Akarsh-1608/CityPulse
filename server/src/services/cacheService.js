import { getRedisClient } from '../config/redis.js';

const memoryStore = new Map();
const inFlight = new Map();

// Periodic sweep for expired in-memory keys
const cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of memoryStore.entries()) {
    if (entry.expiresAt <= now) {
      memoryStore.delete(key);
    }
  }
}, 60 * 1000);
cleanupTimer.unref?.();

export const cacheService = {
  async get(key) {
    const redis = getRedisClient();
    if (redis) {
      try {
        const raw = await redis.get(key);
        return raw ? JSON.parse(raw) : null;
      } catch {
        // fall through to memory store
      }
    }
    const entry = memoryStore.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= Date.now()) {
      memoryStore.delete(key);
      return null;
    }
    return entry.value;
  },

  async set(key, value, ttlSeconds = 300) {
    const redis = getRedisClient();
    if (redis) {
      try {
        await redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
      } catch {
        // fall through to memory store
      }
    }
    memoryStore.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  },

  async del(key) {
    const redis = getRedisClient();
    if (redis) {
      try {
        await redis.del(key);
      } catch {
        // ignore
      }
    }
    memoryStore.delete(key);
  },

  async delByPrefix(prefix) {
    for (const key of memoryStore.keys()) {
      if (key.startsWith(prefix)) memoryStore.delete(key);
    }
    const redis = getRedisClient();
    if (redis) {
      try {
        const keys = await redis.keys(`${prefix}*`);
        if (keys.length > 0) await redis.del(...keys);
      } catch {
        // ignore
      }
    }
  },

  async getOrSet(key, ttlSeconds, fetcher) {
    const cached = await this.get(key);
    if (cached !== null) {
      return { value: cached, hit: true };
    }

    if (inFlight.has(key)) {
      const value = await inFlight.get(key);
      return { value, hit: true };
    }

    const promise = (async () => {
      try {
        const value = await fetcher();
        await this.set(key, value, ttlSeconds);
        return value;
      } finally {
        inFlight.delete(key);
      }
    })();

    inFlight.set(key, promise);
    const value = await promise;
    return { value, hit: false };
  },

  getStats() {
    return {
      backend: getRedisClient() ? 'redis+memory' : 'memory',
      memoryKeys: memoryStore.size,
      inFlightRequests: inFlight.size,
    };
  },
};
