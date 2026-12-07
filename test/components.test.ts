import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { parseRichText } from '@exponentialcms/richtext';
import { ExpRichText as VueExpRichText, ExpImage as VueExpImage } from '@exponentialcms/vue';
import { ExpImage, ExpRichText, richTextNodes } from '../src/components.js';

/** Renders a component the way Nuxt does on the server: an SSR app, rendered to a string. */
const render = (component: unknown, props: Record<string, unknown>) =>
  renderToString(createSSRApp({ render: () => h(component as Parameters<typeof h>[0], props) }));

const XML =
  '<section><header>Title</header><paragraph>Hello <strong>&lt;b&gt;you&lt;/b&gt;</strong> ' +
  '<link node_id="60">about</link> <link href="javascript:alert(1)">bad</link> ' +
  '<link href="https://example.com/" target="_blank">out</link></paragraph></section>';

test('the components are the ones of @exponentialcms/vue, not copies', () => {
  assert.equal(ExpRichText, VueExpRichText);
  assert.equal(ExpImage, VueExpImage);
});

test('ExpRichText renders on the server: text escaped, links from the answer, unsafe links as text', async () => {
  const html = await render(ExpRichText, { xml: XML, links: [{ nodeId: 60, href: '/about-us' }], headingOffset: 1, tag: 'article' });
  assert.match(html, /^<article><h2>Title<\/h2><p>/);
  assert.match(html, /<strong>&lt;b&gt;you&lt;\/b&gt;<\/strong>/);
  assert.match(html, /<a href="\/about-us">about<\/a>/);
  assert.doesNotMatch(html, /javascript:/);
  assert.match(html, /<!--\[-->bad<!--\]-->/, 'the unsafe link keeps its text, without <a>');
  assert.match(html, /<a href="https:\/\/example.com\/" target="_blank" rel="noopener noreferrer">out<\/a>/);
  assert.equal(richTextNodes(parseRichText('')).length, 0);
});

test('ExpImage renders width, height, srcset, sizes and lazy loading, and nothing for an unsafe alias', async () => {
  const image = {
    alt: 'Harbour',
    variations: [
      { alias: 'i480', url: '/i480.jpg', width: 480, height: 320 },
      { alias: 'i1200', url: '/i1200.jpg', width: 1200, height: 800 },
      { alias: 'evil', url: 'javascript:alert(1)', width: 10, height: 10 },
    ],
  };
  const html = await render(ExpImage, { image, alias: 'i1200', srcSetAliases: ['i480', 'i1200', 'evil'], sizes: '100vw' });
  assert.match(html, /src="\/i1200.jpg"/);
  assert.match(html, /width="1200"/);
  assert.match(html, /height="800"/);
  assert.match(html, /alt="Harbour"/);
  assert.match(html, /srcset="\/i480.jpg 480w, \/i1200.jpg 1200w"/);
  assert.match(html, /sizes="100vw"/);
  assert.match(html, /loading="lazy"/);
  assert.match(html, /decoding="async"/);
  assert.doesNotMatch(html, /javascript:/);
  assert.equal(await render(ExpImage, { image, alias: 'evil' }), '<!---->');
});
