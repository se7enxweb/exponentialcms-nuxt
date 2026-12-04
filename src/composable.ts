/**
 * A query composable on Nuxt's useAsyncData, so a page renders on the server and hydrates without a second request:
 *
 *   // composables/exponential.ts
 *   import { createClient } from '@exponentialcms/client';
 *   import { createUseExponentialQuery } from '@exponentialcms/nuxt';
 *   export const client = createClient({ url: useRuntimeConfig().public.exponentialUrl });
 *   export const useExponentialQuery = createUseExponentialQuery(client, useAsyncData);
 *
 *   // a page
 *   const { data } = await useExponentialQuery('about', '{ node(urlAlias: "about") { name } }');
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
