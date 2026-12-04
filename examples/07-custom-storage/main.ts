// Your own storage behind the index (a Redis client, a KV binding): the KeyValueStorage contract, keyHash, a prefix.
import assert from 'node:assert/strict';
import { createTagIndex, keyHash, type KeyValueStorage, type TagIndex } from '@exponentialcms/nuxt';
import { show } from '../_mock/site.js';

// A Map-backed storage with the four methods the index calls. A Redis adapter would map them to GET, SET, DEL and
// SCAN MATCH <base>*. getKeys(base) must return every key that starts with base.
class MapStorage implements KeyValueStorage {
  readonly data = new Map<string, unknown>();
  getItem(key: string): unknown {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: unknown): void {
    this.data.set(key, value);
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
  getKeys(base: string): string[] {
    return [...this.data.keys()].filter((k) => k.startsWith(base));
  }
}

const storage = new MapStorage();
const index: TagIndex = createTagIndex(storage, 'shop-tags:'); // a prefix of your own, one per site in a shared store
storage.setItem('html:/shoes', '...');
await index.remember('html:/shoes', ['ez-all', 'c900']);

const hash = keyHash('html:/shoes');
show('items', [...storage.data.keys()], 'hash', hash);
assert.match(hash, /^[0-9a-f]{16}$/);
assert.equal(storage.data.get(`shop-tags:c900:${hash}`), 'exp-key:html:/shoes'); // the item holds exp-key:<cache key>
assert.equal(keyHash('html:/shoes'), hash, 'stable across calls and processes');
assert.notEqual(keyHash('html:/shirts'), hash);

// remember is idempotent: the same key and tag write the same item again
await index.remember('html:/shoes', ['c900']);
assert.equal([...storage.data.keys()].filter((k) => k.startsWith('shop-tags:c900:')).length, 1);

// tags with the webhook receiver's tagPrefix work as they are (site_c900)
storage.setItem('html:/hats', '...');
await index.remember('html:/hats', ['site_c901']);
assert.deepEqual(await index.invalidate(['site_c901']), ['html:/hats']);
assert.deepEqual(await index.invalidate(['c900']), ['html:/shoes']);
assert.equal(storage.data.has('html:/shoes'), false);
