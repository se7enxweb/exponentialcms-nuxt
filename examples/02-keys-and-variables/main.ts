// How the payload key is made: exp:<key>, plus the variables' JSON. What that means for documents and variable order.
import assert from 'node:assert/strict';
import { createUseExponentialQuery, type UseAsyncData } from '@exponentialcms/nuxt';
import { show } from '../_mock/site.js';

const keys: string[] = [];
const recordingUseAsyncData: UseAsyncData = (key, handler) => {
  keys.push(key);
  return handler();
};
const client = { request: async <T>() => ({ ok: true }) as T };
const use = createUseExponentialQuery(client, recordingUseAsyncData);

await use('menu', '{ children(parentId: 2) { nodes { name } } }');
await use('article', 'query ($id: Int) { node(id: $id) { name } }', { id: 868 });
await use('article', 'query ($id: Int) { node(id: $id) { name } }', { id: 869 });
show(keys);
assert.deepEqual(keys, ['exp:menu', 'exp:article:{"id":868}', 'exp:article:{"id":869}']);

// The variables' order is part of the key: the same values in another order are another payload entry
await use('list', 'query ($a: Int, $b: Int) { x }', { a: 1, b: 2 });
await use('list', 'query ($a: Int, $b: Int) { x }', { b: 2, a: 1 });
assert.notEqual(keys[3], keys[4]);

// The document is NOT part of the key: two documents under one key would share one payload entry. Give each its own key.
await use('page', '{ node(urlAlias: "a") { name } }');
await use('page', '{ node(urlAlias: "b") { name } }');
assert.equal(keys[5], keys[6], 'same key: Nuxt would hand the second call the first answer');
