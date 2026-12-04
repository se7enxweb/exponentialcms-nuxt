import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTagIndex, createUseExponentialQuery, keyHash } from '../src/index.js';

test('the composable keys useAsyncData by the key and the variables', async () => {
  const seen: { key: string; value: unknown }[] = [];
  const useAsyncData = <T>(key: string, handler: () => Promise<T>) => handler().then((value) => seen.push({ key, value }));
  const client = { request: async <T>(_d: unknown, v?: Record<string, unknown>) => ({ node: { id: v?.['id'] ?? 0 } }) as T };
  const use = createUseExponentialQuery(client, useAsyncData);
  await use('node', 'query ($id: Int) { node(id: $id) { id } }', { id: 7 });
  await use('root', '{ node(id: 2) { id } }');
  assert.deepEqual(seen, [
    { key: 'exp:node:{"id":7}', value: { node: { id: 7 } } },
    { key: 'exp:root', value: { node: { id: 0 } } },
  ]);
});

/** A storage like unstorage's memory driver: getKeys(base) lists the keys that start with base. */
function memory(initial: [string, unknown][] = []) {
  const data = new Map<string, unknown>(initial);
  const later = () => new Promise<void>((resolve) => setImmediate(resolve));
  return {
    data,
    getItem: async (k: string) => (await later(), data.get(k) ?? null),
    setItem: async (k: string, v: unknown) => (await later(), void data.set(k, v)),
    removeItem: async (k: string) => (await later(), void data.delete(k)),
    getKeys: async (base: string) => (await later(), [...data.keys()].filter((k) => k.startsWith(base))),
  };
}

test('the tag index drops exactly the entries of the tags', async () => {
  const storage = memory([['page:/a', 'A'], ['page:/b', 'B'], ['page:/c', 'C']]);
  const index = createTagIndex(storage);
  await index.remember('page:/a', ['ez-all', 'c1', 'l2']);
  await index.remember('page:/b', ['ez-all', 'c3', 'BAD TAG', 'x:y']);
  await index.remember('page:/c', ['ez-all', 'c1']);
  assert.deepEqual((await index.invalidate(['c1'])).sort(), ['page:/a', 'page:/c']);
  assert.equal(storage.data.has('page:/b'), true);
  assert.equal([...storage.data.keys()].some((k) => k.includes('BAD') || k.includes('x:y')), false, 'a value that is not a tag is not indexed');
  assert.equal([...storage.data.keys()].some((k) => k.startsWith('exp-tags:c1:')), false, 'the items of c1 are gone');
  assert.ok((await index.invalidate(['ez-all'])).includes('page:/b'));
  assert.deepEqual([...storage.data.keys()].filter((k) => k.startsWith('page:')), [], 'every page entry is gone');
});

test('renders that remember at the same time keep every key', async () => {
  const storage = memory();
  const index = createTagIndex(storage);
  const keys = Array.from({ length: 50 }, (_, i) => `page:/${i}`);
  for (const k of keys) storage.data.set(k, 'x');
  await Promise.all(keys.map((k) => index.remember(k, ['ez-all', 'c1'])));
  assert.deepEqual((await index.invalidate(['ez-all', 'c1'])).sort(), [...keys].sort());
  assert.equal(storage.data.size, 0, 'no page and no item is left');
});

test('tags with the prefix of the webhook receiver are indexed', async () => {
  const storage = memory([['page:/a', 'A']]);
  const index = createTagIndex(storage);
  await index.remember('page:/a', ['site_ez-all', 'site_c1']);
  assert.deepEqual(await index.invalidate(['site_c1']), ['page:/a']);
  assert.equal(keyHash('page:/a').length, 16);
  assert.notEqual(keyHash('page:/a'), keyHash('page:/b'));
});

test('the tag index invalidates cache keys that read as JSON with unstorage', async () => {
  const { createStorage } = await import('unstorage');
  const storage = createStorage();
  const index = createTagIndex(storage);
  const keys = ['123', 'true', 'null', 'page:/news'];
  for (const key of keys) {
    await storage.setItem(key, { cached: key });
    await index.remember(key, ['ez-all', 'c312']);
  }
  assert.deepEqual((await index.invalidate(['c312'])).sort(), [...keys].sort());
  for (const key of keys) assert.equal(await storage.hasItem(key), false, `${key} is invalidated`);
  assert.deepEqual(await storage.getKeys('exp-tags:c312:'), [], 'the items of c312 are gone');
});

test('the tag index still reads index items written as a bare key', async () => {
  const { createStorage } = await import('unstorage');
  const storage = createStorage();
  await storage.setItem('page:/old', 'A');
  await storage.setItem('42', 'B');
  // the format of earlier versions: the bare key as the item's value (unstorage reads '42' back as 42)
  await storage.setItem(`exp-tags:c1:${keyHash('page:/old')}`, 'page:/old');
  await storage.setItem(`exp-tags:c1:${keyHash('42')}`, '42');
  const index = createTagIndex(storage);
  assert.deepEqual((await index.invalidate(['c1'])).sort(), ['42', 'page:/old']);
  assert.equal(await storage.hasItem('42'), false);
});
