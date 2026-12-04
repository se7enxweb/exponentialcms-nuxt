// The client in a Nuxt plugin, so its address comes from useRuntimeConfig(), provided as $exponentialQuery.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { createUseExponentialQuery } from '@exponentialcms/nuxt';
import { mockSite, show } from '../_mock/site.js';
import { nuxtStandIn, pluginStandIn, type AsyncDataLike } from '../_mock/nuxt.js';

const site = mockSite({ fallback: (request) => ({ data: { siteaccess: { name: request.headers.get('X-Siteaccess') } } }) });
const nuxt = nuxtStandIn();
const { defineNuxtPlugin, useRuntimeConfig, useNuxtApp } = pluginStandIn({
  public: { exponentialUrl: 'https://cms.example.com', exponentialSiteaccess: 'site' },
});

// plugins/exponential.ts
const plugin = defineNuxtPlugin(() => {
  const config = useRuntimeConfig();
  const client = createClient({
    url: config.public['exponentialUrl'] ?? 'https://www.example.com',
    siteaccess: config.public['exponentialSiteaccess'] ?? 'site',
    fetch: site.fetch, // only for this example: your plugin uses the runtime's fetch
  });
  return { provide: { exponentialQuery: createUseExponentialQuery(client, nuxt.server) } };
});
plugin();

// a page
const query = useNuxtApp()['$exponentialQuery'] as ReturnType<typeof createUseExponentialQuery>;
const result = (await query('where', '{ siteaccess { name } }')) as AsyncDataLike<{ siteaccess: { name: string } }>;
show(result.data.value);
assert.equal(result.data.value?.siteaccess.name, 'site');
assert.equal(site.requests[0]?.url.origin, 'https://cms.example.com');
