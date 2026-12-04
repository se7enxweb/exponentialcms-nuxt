// A server route that caches what it renders under a key, remembers the answer's cache tags, and is purged by event.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApp, createRouter, defineEventHandler, getRouterParam, setResponseHeader, toNodeListener } from 'h3';
import { createStorage, prefixStorage } from 'unstorage';
import { createClient, gql } from '@exponentialcms/client';
import { createTagIndex } from '@exponentialcms/nuxt';
import { mockSite, show } from '../_mock/site.js';

let title = 'Ten minutes of mobility';
const site = mockSite({
  operations: { Page: () => ({ data: { node: { name: title } }, cacheTags: ['ez-all', 'c312', 'ct16', 'l868', 'pl556'] }) },
});
const client = createClient({ url: 'https://cms.example.com', fetch: site.fetch });
const cache = prefixStorage(createStorage(), 'cache');
const index = createTagIndex(cache);
const Page = gql<{ node: { name: string } | null }, { alias: string }>`query Page($alias: String) { node(urlAlias: $alias) { name } }`;

// server/routes/pages/[alias].get.ts
const page = defineEventHandler(async (event) => {
  const alias = getRouterParam(event, 'alias') ?? '';
  const key = `page:${alias}`;
  const hit = await cache.getItem<string>(key);
  if (hit !== null) {
    setResponseHeader(event, 'X-Cache', 'HIT');
    return hit;
  }
  const result = await client.execute(Page, { alias });
  const html = `<h1>${result.data.node?.name ?? 'Not found'}</h1>`;
  await cache.setItem(key, html);
  await index.remember(key, result.cacheTags); // after writing the entry
  setResponseHeader(event, 'X-Cache', 'MISS');
  return html;
});

const app = createApp();
app.use(createRouter().get('/pages/:alias', page));
const server = createServer(toNodeListener(app)).listen(0);
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
try {
  const first = await fetch(`${base}/pages/mobility`);
  assert.equal(first.headers.get('X-Cache'), 'MISS');
  const second = await fetch(`${base}/pages/mobility`);
  assert.equal(second.headers.get('X-Cache'), 'HIT');
  assert.equal(site.requests.length, 1);

  // the editor publishes; the webhook route calls index.invalidate with the event's tags
  title = 'Twelve minutes of mobility';
  assert.deepEqual(await index.invalidate(['c312', 'l868', 'pl556', 'l556']), ['page:mobility']);

  const third = await fetch(`${base}/pages/mobility`);
  const html = await third.text();
  show(third.headers.get('X-Cache'), html);
  assert.equal(third.headers.get('X-Cache'), 'MISS');
  assert.equal(html, '<h1>Twelve minutes of mobility</h1>');
} finally {
  server.close();
}
