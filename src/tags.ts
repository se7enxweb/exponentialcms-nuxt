/** The start of the value of every index item: `exp-key:<cache key>`. */
const KEY_MARK = 'exp-key:';

/**
 * The cache key an index item names: `exp-key:<key>` (written now), or the bare key written by earlier versions. A bare
 * key that unstorage parsed into a number or a boolean is turned back into its text.
 */
function indexedKey(value: unknown): string | undefined {
  if (typeof value === 'string') return value.startsWith(KEY_MARK) ? value.slice(KEY_MARK.length) : value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return undefined;
}

/**
 * A tag index for a key-value cache (Nitro's useStorage(), any unstorage driver): remember which cache keys hold
 * answers with which cache tags, and drop exactly those keys when a webhook names the tags.
 *
 *   const index = createTagIndex(useStorage('cache'));
 *   await index.remember('page:/news', result.cacheTags);       // after rendering from an answer
 *   await index.invalidate(['c312', 'l868']);                     // from the webhook handler
 *
 * Each pair of a tag and a cache key is one storage item, `<prefix><tag>:<hash of the key>`, holding `exp-key:<key>`: two
 * renders that remember at the same moment never overwrite each other, and no item grows with the number of pages
 * (every answer carries ez-all). invalidate() lists the items of a tag with getKeys().
 */

/**
 * What the tag index needs of a storage: unstorage's `getItem`, `setItem`, `removeItem` and `getKeys`, each sync or
 * async. Nitro's `useStorage()` and every unstorage driver fit; an adapter for Redis or a KV binding needs only these
 * four methods. `getKeys(base)` must return every key that starts with `base`.
 *
 * @example
 * ```ts
 * import type { KeyValueStorage } from '@exponentialcms/nuxt';
 *
 * const data = new Map<string, unknown>();
 * const mapStorage: KeyValueStorage = {
 *   getItem: (key) => data.get(key) ?? null,
 *   setItem: (key, value) => void data.set(key, value),
 *   removeItem: (key) => void data.delete(key),
 *   getKeys: (base) => [...data.keys()].filter((k) => k.startsWith(base)),
 * };
 * ```
 */
export interface KeyValueStorage {
  getItem(key: string): Promise<unknown> | unknown;
  setItem(key: string, value: unknown): Promise<void> | void;
  removeItem(key: string): Promise<void> | void;
  getKeys(base: string): Promise<string[]> | string[];
}

/**
 * A tag index, as {@link createTagIndex} makes it: `remember(key, tags)` after caching an answer under `key`,
 * `invalidate(tags)` from the webhook route.
 *
 * @example
 * ```ts
 * import { createTagIndex, type TagIndex } from '@exponentialcms/nuxt';
 *
 * const index: TagIndex = createTagIndex(useStorage('cache'));
 * await index.remember('page:/news', ['ez-all', 'c312', 'l868']);
 * const removed: string[] = await index.invalidate(['c312']); // ['page:/news']
 * ```
 */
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

/**
 * The 16 hexadecimal digits that name a cache key inside the index's item keys: 64 bits from two FNV-1a variants
 * over the key's UTF-16 code units. Stable across processes and runtimes; not a cryptographic hash.
 *
 * @param key - A cache key.
 *
 * @example
 * ```ts
 * import { keyHash } from '@exponentialcms/nuxt';
 *
 * keyHash('page:/news'); // 16 hexadecimal digits, the same in every process
 * const item = `exp-tags:c312:${keyHash('page:/news')}`; // the item remember() writes for the tag c312
 * ```
 */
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

/**
 * A tag index for a key-value cache (Nitro's `useStorage()`, any unstorage driver, or your own
 * {@link KeyValueStorage}): remember which cache keys hold answers with which cache tags, and remove exactly those keys
 * when a webhook names the tags.
 *
 * Each pair of a tag and a key is one item, `<prefix><tag>:<keyHash(key)>`, holding `exp-key:<key>`, so concurrent renders
 * never overwrite each other and no item grows with the number of pages. Only tags of letters, digits, `_ . -` (at most
 * 200 characters) are indexed; others are skipped. `invalidate` removes, for each tag, every key its items name and those
 * items, and returns the keys it removed (a key is named even when its entry was already gone).
 *
 * @param storage - The storage of the cache entries and of the index.
 * @param prefix - The start of every item key (default `exp-tags:`); one per site when sites share a storage.
 *
 * @example
 * ```ts
 * import { createTagIndex } from '@exponentialcms/nuxt';
 *
 * const storage = useStorage('cache');
 * const index = createTagIndex(storage);
 *
 * // a server route, after rendering from an answer
 * const result = await client.execute('{ node(urlAlias: "news") { name } }');
 * await storage.setItem('page:/news', JSON.stringify(result.data));
 * await index.remember('page:/news', result.cacheTags);
 *
 * // the webhook route
 * await index.invalidate(['c312', 'l868']);
 * ```
 */
export function createTagIndex(storage: KeyValueStorage, prefix = 'exp-tags:'): TagIndex {
  const tagsOf = (tags: string[]) => new Set(tags.filter((t) => TAG.test(t)));
  return {
    async remember(key, tags) {
      for (const tag of tagsOf(tags)) {
        // `exp-key:<key>`, not the bare key: unstorage parses a stored string that reads as JSON ('123', 'true') back
        // into a number or a boolean, but never a string that starts with a letter and a colon
        await storage.setItem(`${prefix}${tag}:${keyHash(key)}`, `${KEY_MARK}${key}`);
      }
    },
    async invalidate(tags) {
      const removed = new Set<string>();
      for (const tag of tagsOf(tags)) {
        for (const item of await storage.getKeys(`${prefix}${tag}:`)) {
          const key = indexedKey(await storage.getItem(item));
          if (key !== undefined && !removed.has(key)) {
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
