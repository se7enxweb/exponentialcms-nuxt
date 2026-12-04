// The tag index on a real unstorage storage, mounted under a prefix as Nitro's useStorage('cache') is.
import assert from 'node:assert/strict';
import { createStorage, prefixStorage } from 'unstorage';
import { createTagIndex } from '@exponentialcms/nuxt';
import { show } from '../_mock/site.js';

const root = createStorage(); // the memory driver; Nitro configures its own drivers
const cache = prefixStorage(root, 'cache'); // what useStorage('cache') hands a Nitro route
const index = createTagIndex(cache);

await cache.setItem('page:/news', '<h1>News</h1>');
await cache.setItem('page:/about', '<h1>About</h1>');
await index.remember('page:/news', ['ez-all', 'c312', 'l868', 'pl556']);
await index.remember('page:/about', ['ez-all', 'c58', 'l60']);

// an editor publishes object 312: the webhook names c312, l868 ...
const removed = await index.invalidate(['c312', 'l868', 'pl556', 'l556']);
show('removed', removed, 'left', await root.getKeys());
assert.deepEqual(removed, ['page:/news']);
assert.equal(await cache.hasItem('page:/news'), false);
assert.equal(await cache.getItem('page:/about'), '<h1>About</h1>');

// tags that are not tags (spaces, ':' or '/') are ignored, never written as keys
await index.remember('page:/about', ['bad tag', 'a:b', 'a/b']);
assert.equal((await root.getKeys()).some((k) => k.includes('bad') || k.includes('a:b')), false);

// a whole cache clear on the site arrives as ez-all: every remembered page goes. page:/news is named again: its
// ez-all item outlived its entry (invalidate removes only the items of the tags it was given), and removing a key
// that is already gone is harmless
assert.deepEqual((await index.invalidate(['ez-all'])).sort(), ['page:/about', 'page:/news']);
assert.equal(await cache.hasItem('page:/about'), false);
assert.deepEqual((await root.getKeys()).filter((k) => k.startsWith('cache:page')), []);

// A known limit with unstorage (see docs/tag-index.md, "Known limits"): unstorage parses a stored value that looks like
// JSON, so a cache key such as '123' or 'true' comes back from its index item as a number or a boolean, and invalidate()
// skips it. Use keys that cannot be read as JSON: a prefix such as 'page:' does it.
await cache.setItem('123', 'x');
await index.remember('123', ['c7']);
assert.deepEqual(await index.invalidate(['c7']), []);
assert.equal(await cache.hasItem('123'), true, 'the entry stays: give cache keys a prefix');
