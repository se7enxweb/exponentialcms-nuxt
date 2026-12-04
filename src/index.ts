/**
 * @exponentialcms/nuxt: Nuxt integration for Exponential.
 *
 * The webhook route (server/api/revalidate.post.ts) uses the client's receiver:
 *
 *   import { createWebhookReceiver, webhookResponse } from '@exponentialcms/client';
 *   const index = createTagIndex(useStorage('cache'));
 *   const receive = createWebhookReceiver({ secret: useRuntimeConfig().exponentialWebhookSecret, invalidate: (tags) => index.invalidate(tags) });
 *   export default defineEventHandler(async (event) => webhookResponse(await receive(toWebRequest(event))));
 */
export { createUseExponentialQuery } from './composable.js';
export type { UseAsyncData } from './composable.js';
export { createTagIndex, keyHash } from './tags.js';
export type { KeyValueStorage, TagIndex } from './tags.js';
