/**
 * A query composable on Nuxt's useAsyncData, so a page renders on the server and hydrates without a second request:
 *
 *   // plugins/exponential.ts: useRuntimeConfig() needs the Nuxt context, so the client is made in a plugin
 *   import { createClient } from '@exponentialcms/client';
 *   import { createUseExponentialQuery } from '@exponentialcms/nuxt';
 *   export default defineNuxtPlugin(() => {
 *     const client = createClient({ url: useRuntimeConfig().public.exponentialUrl });
 *     return { provide: { exponentialQuery: createUseExponentialQuery(client, useAsyncData) } };
 *   });
 *
 *   // a page
 *   const { data } = await useNuxtApp().$exponentialQuery('about', '{ node(urlAlias: "about") { name } }');
 *
 * The key of useAsyncData is `exp:<key>` and, with variables, their JSON: the document is not part of it, so give
 * each document its own key, and pass the variables in the same order each time (JSON.stringify keeps the order).
 */

import type { ExponentialClient, TypedDocument } from '@exponentialcms/client';

/**
 * The part of Nuxt's `useAsyncData` the composable calls: a key, a handler, and options passed through. Structural, so
 * the package does not import Nuxt; pass Nuxt's auto-imported `useAsyncData`, or a stand-in in tests. Its return type is
 * `unknown`: cast the composable's result to Nuxt's `AsyncData` type where you need it typed.
 *
 * @example
 * ```ts
 * import type { UseAsyncData } from '@exponentialcms/nuxt';
 *
 * // a stand-in for unit tests: runs the handler at once and records the key
 * const keys: string[] = [];
 * const fakeUseAsyncData: UseAsyncData = (key, handler) => {
 *   keys.push(key);
 *   return handler();
 * };
 * ```
 */
export type UseAsyncData = <T>(key: string, handler: () => Promise<T>, options?: Record<string, unknown>) => unknown;

/**
 * Makes a query composable on Nuxt's `useAsyncData`, so a page's query runs once on the server and the browser
 * hydrates from the payload without a second request. The composable takes `(key, document, variables?, options?)`;
 * `options` go to `useAsyncData` unchanged (`lazy`, `server`, `watch`, `default` ...).
 *
 * The payload key is `exp:<key>`, and with variables `exp:<key>:<JSON.stringify(variables)>`. The document is not part
 * of the key: give each document its own key, and build variables in the same order every time.
 *
 * @param client - Anything with the client's `request()` (an `ExponentialClient`).
 * @param useAsyncData - Nuxt's `useAsyncData` (auto-imported in a Nuxt app).
 * @returns The composable `useExponentialQuery(key, document, variables?, options?)`, which returns what
 * `useAsyncData` returns.
 *
 * @example
 * ```ts
 * // composables/exponential.ts
 * import { createClient } from '@exponentialcms/client';
 * import { createUseExponentialQuery } from '@exponentialcms/nuxt';
 *
 * export const useExponentialQuery = createUseExponentialQuery(
 *   createClient({ url: 'https://www.example.com', siteaccess: 'site' }),
 *   useAsyncData,
 * );
 *
 * // in a page's <script setup>:
 * // const { data } = await useExponentialQuery('about', '{ node(urlAlias: "about") { name } }');
 * ```
 */
export function createUseExponentialQuery(client: Pick<ExponentialClient, 'request'>, useAsyncData: UseAsyncData) {
  return function useExponentialQuery<TData = unknown, TVariables extends Record<string, unknown> = Record<string, unknown>>(
    key: string,
    document: TypedDocument<TData, TVariables> | string,
    variables?: TVariables,
    options?: Record<string, unknown>,
  ) {
    // the variables are part of the key: another set of variables is another entry of the payload
    const fullKey = variables === undefined ? `exp:${key}` : `exp:${key}:${JSON.stringify(variables)}`;
    return useAsyncData<TData>(fullKey, () => client.request<TData, TVariables>(document, variables), options);
  };
}
