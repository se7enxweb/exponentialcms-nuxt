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

/** The part of Nuxt's useAsyncData the composable calls (structural: no import of nuxt). */
export type UseAsyncData = <T>(key: string, handler: () => Promise<T>, options?: Record<string, unknown>) => unknown;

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
