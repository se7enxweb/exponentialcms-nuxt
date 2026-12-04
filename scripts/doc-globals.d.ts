// Ambient names the documentation's code blocks may use without setting them up first (scripts/check-doc-blocks.mjs
// type-checks every block with the scripts/doc-*.d.ts files). Nuxt is not installed in this repository: these stand
// for Nuxt's and Nitro's auto-imported functions, typed as far as the blocks use them.
import type { ExponentialClient } from '@exponentialcms/client';
import type { KeyValueStorage, UseAsyncData, createUseExponentialQuery } from '@exponentialcms/nuxt';
import type { defineEventHandler as h3DefineEventHandler, toWebRequest as h3ToWebRequest } from 'h3';

declare global {
  /** A client of your site, as `createClient({ url, siteaccess })` makes it. */
  const client: ExponentialClient;
  /** The address of your site, `https://www.example.com`. */
  const url: string;
  /** Nuxt's useAsyncData (auto-imported in components, pages and composables). */
  const useAsyncData: UseAsyncData;
  /** Nitro's useStorage (auto-imported in server routes). */
  function useStorage(base?: string): KeyValueStorage & {
    hasItem(key: string): Promise<boolean>;
    setItem(key: string, value: unknown, options?: { ttl?: number }): Promise<void>;
  };
  /** Nuxt's and Nitro's useRuntimeConfig, with the keys these documents use. */
  function useRuntimeConfig(): {
    exponentialApiKey: string;
    exponentialWebhookSecret: string;
    public: { exponentialUrl: string; exponentialSiteaccess: string };
  };
  /** h3's defineEventHandler, auto-imported in Nitro server routes. */
  const defineEventHandler: typeof h3DefineEventHandler;
  /** h3's toWebRequest, auto-imported in Nitro server routes. */
  const toWebRequest: typeof h3ToWebRequest;
  /** Nuxt's defineNuxtConfig. */
  function defineNuxtConfig(config: Record<string, unknown>): unknown;
  /** Nuxt's defineNuxtPlugin. */
  function defineNuxtPlugin(setup: () => { provide?: Record<string, unknown> } | undefined): unknown;
  /** Nuxt's useNuxtApp, with the helper the plugin of these documents provides. */
  function useNuxtApp(): { $exponentialQuery: ReturnType<typeof createUseExponentialQuery> };
}

export {};
