/**
 * A tag index for a key-value cache (Nitro's useStorage(), any unstorage driver): remember which cache keys hold
 * answers with which cache tags, and drop exactly those keys when a webhook names the tags.
 *
 *   const index = createTagIndex(useStorage('cache'));
 *   await index.remember('page:/news', result.cacheTags);       // after rendering from an answer
 *   await index.invalidate(['c312', 'l868']);                     // from the webhook handler
 */

/** What the index needs of a storage (unstorage's getItem, setItem, removeItem). */
export interface KeyValueStorage {
  getItem(key: string): Promise<unknown> | unknown;
  setItem(key: string, value: unknown): Promise<void> | void;
  removeItem(key: string): Promise<void> | void;
}

export interface TagIndex {
  /** Notes that the cache entry key holds an answer with these tags. */
  remember(key: string, tags: string[]): Promise<void>;
  /** Removes every cache entry that holds one of the tags; returns the keys removed. */
  invalidate(tags: string[]): Promise<string[]>;
}

const TAG = /^[a-z-]+\d*$/;

export function createTagIndex(storage: KeyValueStorage, prefix = 'exp-tags:'): TagIndex {
  const keysOf = async (tag: string): Promise<string[]> => {
    const value = await storage.getItem(prefix + tag);
    return Array.isArray(value) ? value.filter((k): k is string => typeof k === 'string') : [];
  };
  return {
    async remember(key, tags) {
      for (const tag of new Set(tags.filter((t) => TAG.test(t)))) {
        const keys = await keysOf(tag);
        if (!keys.includes(key)) {
          await storage.setItem(prefix + tag, [...keys, key].slice(-10_000));
        }
      }
    },
    async invalidate(tags) {
      const removed = new Set<string>();
      for (const tag of new Set(tags.filter((t) => TAG.test(t)))) {
        for (const key of await keysOf(tag)) {
          if (!removed.has(key)) {
            await storage.removeItem(key);
            removed.add(key);
          }
        }
        await storage.removeItem(prefix + tag);
      }
      return [...removed];
    },
  };
}
