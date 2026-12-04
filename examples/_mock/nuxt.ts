/**
 * Stand-ins for the few Nuxt APIs the examples need, because Nuxt itself is not installed in this repository:
 * useAsyncData with a server payload that hydrates the client, defineNuxtPlugin and useRuntimeConfig. They copy the
 * behavior the package relies on (a key, a handler, a payload entry per key), not the whole of Nuxt. In your app,
 * Nuxt's own auto-imported functions take their place.
 */
import type { UseAsyncData } from '@exponentialcms/nuxt';

/** What Nuxt's useAsyncData answers, as far as the examples read it. */
export interface AsyncDataLike<T> {
  data: { value: T | null };
  error: { value: unknown };
  status: { value: 'success' | 'error' };
}

/**
 * One "request" of a Nuxt app: `server()` runs useAsyncData handlers and fills the payload, `client()` hydrates from
 * that payload and calls a handler only for a key the payload does not have.
 */
export function nuxtStandIn() {
  const payload = new Map<string, unknown>();
  const calls: { key: string; side: 'server' | 'client'; ran: boolean }[] = [];
  const make = (side: 'server' | 'client'): UseAsyncData =>
    (async <T>(key: string, handler: () => Promise<T>) => {
      if (side === 'client' && payload.has(key)) {
        calls.push({ key, side, ran: false });
        return { data: { value: payload.get(key) as T }, error: { value: null }, status: { value: 'success' } } satisfies AsyncDataLike<T>;
      }
      calls.push({ key, side, ran: true });
      try {
        const value = await handler();
        if (side === 'server') payload.set(key, value);
        return { data: { value }, error: { value: null }, status: { value: 'success' } } satisfies AsyncDataLike<T>;
      } catch (error) {
        return { data: { value: null }, error: { value: error }, status: { value: 'error' } } satisfies AsyncDataLike<T>;
      }
    }) as UseAsyncData;
  return { server: make('server'), client: make('client'), payload, calls };
}

/** defineNuxtPlugin and useRuntimeConfig, enough for a plugin that provides a helper. */
export function pluginStandIn(config: { public: Record<string, string>; [key: string]: unknown }) {
  const provided: Record<string, unknown> = {};
  return {
    useRuntimeConfig: () => config,
    defineNuxtPlugin: (setup: () => { provide?: Record<string, unknown> } | undefined) => () => {
      const result = setup();
      for (const [name, value] of Object.entries(result?.provide ?? {})) provided[`$${name}`] = value;
    },
    useNuxtApp: () => provided,
  };
}
