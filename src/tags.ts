/**
 * A tag index for a key-value cache (Nitro's useStorage(), any unstorage driver): remember which cache keys hold
 * answers with which cache tags, and drop exactly those keys when a webhook names the tags.
 *
 *   const index = createTagIndex(useStorage('cache'));
 *   await index.remember('page:/news', result.cacheTags);       // after rendering from an answer
 *   await index.invalidate(['c312', 'l868']);                     // from the webhook handler
 *
 * Each pair of a tag and a cache key is one storage item, `<prefix><tag>:<hash of the key>`, holding the key: two
 * renders that remember at the same moment never overwrite each other, and no item grows with the number of pages
 * (every answer carries ez-all). invalidate() lists the items of a tag with getKeys().
 */

/** What the index needs of a storage (unstorage's getItem, setItem, removeItem, getKeys). */
export interface KeyValueStorage {
  getItem(key: string): Promise<unknown> | unknown;
  setItem(key: string, value: unknown): Promise<void> | void;
  removeItem(key: string): Promise<void> | void;
  getKeys(base: string): Promise<string[]> | string[];
}

export interface TagIndex {
  /** Notes that the cache entry key holds an answer with these tags. */
  remember(key: string, tags: string[]): Promise<void>;
  /** Removes every cache entry that holds one of the tags; returns the keys removed. */
  invalidate(tags: string[]): Promise<string[]>;
}

/**
 * A tag as the server sends it, with the tagPrefix of the webhook receiver in front if one is set (site_c12): letters,
 * digits, dash, dot and underscore. Never ':' or '/', which unstorage reads as separators of a key.
 */
const TAG = /^[A-Za-z0-9_.-]{1,200}$/;

/** 64 bits of two FNV-1a variants over the UTF-16 code units of the key, as 16 hexadecimal digits (no dependency). */
export function keyHash(key: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x050c5d1f;
  for (let i = 0; i < key.length; i++) {
    const c = key.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul((h2 ^ c) >>> 0, 0x01000193) >>> 0;
    h2 = (h2 ^ (h1 >>> 7)) >>> 0;
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}

export function createTagIndex(storage: KeyValueStorage, prefix = 'exp-tags:'): TagIndex {
  const tagsOf = (tags: string[]) => new Set(tags.filter((t) => TAG.test(t)));
  return {
    async remember(key, tags) {
      for (const tag of tagsOf(tags)) {
        await storage.setItem(`${prefix}${tag}:${keyHash(key)}`, key);
      }
    },
    async invalidate(tags) {
      const removed = new Set<string>();
      for (const tag of tagsOf(tags)) {
        for (const item of await storage.getKeys(`${prefix}${tag}:`)) {
          const key = await storage.getItem(item);
          if (typeof key === 'string' && !removed.has(key)) {
            await storage.removeItem(key);
            removed.add(key);
          }
          await storage.removeItem(item);
        }
      }
      return [...removed];
    },
  };
}
