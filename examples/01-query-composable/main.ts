// The query composable: the server runs the query once, the client hydrates from the payload without a request.
import assert from 'node:assert/strict';
import { createClient, gql } from '@exponentialcms/client';
import { createUseExponentialQuery } from '@exponentialcms/nuxt';
import { mockSite, show } from '../_mock/site.js';
import { nuxtStandIn, type AsyncDataLike } from '../_mock/nuxt.js';

const site = mockSite({ operations: { About: () => ({ data: { node: { name: 'About us' } }, cacheTags: ['ez-all', 'c58', 'l60'] }) } });
const client = createClient({ url: 'https://www.example.com', siteaccess: 'site', fetch: site.fetch });
const nuxt = nuxtStandIn();

const About = gql<{ node: { name: string } | null }>`query About { node(urlAlias: "about") { name } }`;

// server render: the handler runs and its answer goes into the payload under exp:about
const onServer = createUseExponentialQuery(client, nuxt.server);
const rendered = (await onServer('about', About)) as AsyncDataLike<{ node: { name: string } | null }>;
assert.equal(rendered.data.value?.node?.name, 'About us');

// hydration in the browser: same key, so the payload answers and no request is sent
const inBrowser = createUseExponentialQuery(client, nuxt.client);
const hydrated = (await inBrowser('about', About)) as AsyncDataLike<{ node: { name: string } | null }>;
assert.equal(hydrated.data.value?.node?.name, 'About us');
assert.equal(site.requests.length, 1, 'one request for server and client together');
show(nuxt.calls);
assert.deepEqual(nuxt.calls.map((c) => `${c.side}:${c.key}:${c.ran}`), ['server:exp:about:true', 'client:exp:about:false']);

// errors of the client reach useAsyncData's error, not the page
const failing = createUseExponentialQuery({ request: async () => Promise.reject(new Error('site down')) }, nuxt.server);
const broken = (await failing('down', '{ siteaccess { name } }')) as AsyncDataLike<unknown>;
assert.equal(broken.status.value, 'error');
