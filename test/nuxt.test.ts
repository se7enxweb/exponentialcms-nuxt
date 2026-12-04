import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTagIndex, createUseExponentialQuery } from '../src/index.js';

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

test('the tag index drops exactly the entries of the tags', async () => {
  const data = new Map<string, unknown>([['page:/a', 'A'], ['page:/b', 'B'], ['page:/c', 'C']]);
  const storage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: unknown) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) };
  const index = createTagIndex(storage);
  await index.remember('page:/a', ['ez-all', 'c1', 'l2']);
  await index.remember('page:/b', ['ez-all', 'c3', 'BAD TAG']);
  await index.remember('page:/c', ['ez-all', 'c1']);
  assert.deepEqual((await index.invalidate(['c1'])).sort(), ['page:/a', 'page:/c']);
  assert.equal(data.has('page:/b'), true);
  assert.equal(data.has('exp-tags:BAD TAG'), false, 'a value that is not a tag is not indexed');
  assert.ok((await index.invalidate(['ez-all'])).includes('page:/b'));
  assert.deepEqual([...data.keys()].filter((k) => k.startsWith('page:')), [], 'every page entry is gone');
});
