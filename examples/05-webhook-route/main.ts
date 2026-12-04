// The revalidation route on a real h3 server (the server of Nitro and Nuxt): a signed webhook drops the cached pages.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApp, createRouter, defineEventHandler, toNodeListener, toWebRequest } from 'h3';
import { createStorage, prefixStorage } from 'unstorage';
import { createWebhookReceiver, signWebhook, webhookResponse } from '@exponentialcms/client';
import { createTagIndex } from '@exponentialcms/nuxt';
import { show } from '../_mock/site.js';

const secret = 'the-signing-secret';
const cache = prefixStorage(createStorage(), 'cache'); // useStorage('cache') in Nitro
const index = createTagIndex(cache);
await cache.setItem('page:/fitness/mobility', '<h1>Ten minutes of mobility</h1>');
await index.remember('page:/fitness/mobility', ['ez-all', 'c312', 'l868', 'pl556']);

// server/api/revalidate.post.ts
const receive = createWebhookReceiver({ secret, invalidate: async (tags) => void (await index.invalidate(tags)) });
const revalidate = defineEventHandler(async (event) => webhookResponse(await receive(toWebRequest(event))));

const app = createApp();
app.use(createRouter().post('/api/revalidate', revalidate));
const server = createServer(toNodeListener(app)).listen(0);
const { port } = server.address() as AddressInfo;

try {
  const body = JSON.stringify({
    data: { contentEvent: { id: 'e1', event: 'update', time: new Date().toISOString(), objectId: 312, nodeIds: [868], parentNodeIds: [556] } },
    extensions: { schema: 'exp-graphql-webhook/1', webhook: 'front', delivery: 'd1', attempt: 1 },
  });
  const timestamp = String(Math.floor(Date.now() / 1000));
  const headers = {
    'Content-Type': 'application/json',
    'X-Exponential-Delivery': 'd1',
    'X-Exponential-Timestamp': timestamp,
    'X-Exponential-Signature': await signWebhook(secret, timestamp, body),
  };
  const ok = await fetch(`http://127.0.0.1:${port}/api/revalidate`, { method: 'POST', headers, body });
  show('status', ok.status);
  assert.equal(ok.status, 204);
  assert.equal(await cache.hasItem('page:/fitness/mobility'), false, 'the page is gone from the cache');

  // a forged one is refused, and nothing is dropped
  const forged = await fetch(`http://127.0.0.1:${port}/api/revalidate`, { method: 'POST', headers: { ...headers, 'X-Exponential-Signature': 'sha256=00' }, body });
  assert.equal(forged.status, 401);
} finally {
  server.close();
}
