/**
 * @exponentialcms/nuxt/components: the rich text and image components for Nuxt pages. They are the components of
 * `@exponentialcms/vue` (plain render functions, no SFC compiler), passed on here so a Nuxt app imports everything
 * Exponential from one package. They render on the server (Nitro) and hydrate in the browser like any Vue component.
 *
 *   // components/ExpRichText.ts (Nuxt registers it as <ExpRichText>)
 *   export { ExpRichText as default } from '@exponentialcms/nuxt/components';
 */

import {
  ExpImage as VueExpImage,
  ExpRichText as VueExpRichText,
  richTextNodes as vueRichTextNodes,
  type RichTextLinkProps as VueRichTextLinkProps,
  type RichTextRenderers as VueRichTextRenderers,
} from '@exponentialcms/vue';

/**
 * How `ExpRichText` and `richTextNodes()` render what only your app knows (`RichTextRenderers` of
 * `@exponentialcms/vue`): `resolveLink`, `links`, `link` (a `NuxtLink` of yours), `embed`, `custom`, `headingOffset`.
 *
 * @example
 * ```ts
 * import { h } from 'vue';
 * import type { RichTextRenderers } from '@exponentialcms/nuxt/components';
 *
 * const renderers: RichTextRenderers = {
 *   resolveLink: (l) => (l.nodeId ? `/node/${l.nodeId}` : undefined),
 *   embed: (e, inline) => h(inline ? 'span' : 'figure', { 'data-object': e.objectId ?? '' }),
 *   headingOffset: 1,
 * };
 * ```
 */
export type RichTextRenderers = VueRichTextRenderers;

/**
 * The props a `link` renderer receives (`RichTextLinkProps` of `@exponentialcms/vue`): `href`, already checked by
 * `safeHref`; `target` only for `_blank`; `title` when the link has one.
 *
 * @example
 * ```ts
 * import { h, type VNodeChild } from 'vue';
 * import type { RichTextLinkProps } from '@exponentialcms/nuxt/components';
 *
 * const link = (p: RichTextLinkProps, children: VNodeChild[]): VNodeChild => h('a', { href: p.href, class: 'prose-link' }, children);
 * ```
 */
export type RichTextLinkProps = VueRichTextLinkProps;

/**
 * A rich text field (`ezxmltext`) as Vue elements: `ExpRichText` of `@exponentialcms/vue`. It builds VNodes from the
 * tree of `@exponentialcms/richtext`, never inserts an HTML string (no `v-html`), keeps only link addresses with a
 * safe scheme (`javascript:` links become plain text) and adds `rel="noopener noreferrer"` to `target="_blank"`
 * links. Props: `xml` or `document`, `links` (the field `links` of the GraphQL answer), `resolveLink`, `link`,
 * `embed`, `custom`, `headingOffset` (kept within h1 to h6), `tag` (a wrapping element; default none).
 *
 * @example
 * ```ts
 * import { h } from 'vue';
 * import { ExpRichText } from '@exponentialcms/nuxt/components';
 *
 * // in a page: body { xml links { nodeId href } }
 * const vnode = h(ExpRichText, {
 *   xml: '<section><paragraph>See <link node_id="60">about us</link>.</paragraph></section>',
 *   links: [{ nodeId: 60, href: '/about-us' }],
 *   headingOffset: 1,
 * });
 * ```
 */
export const ExpRichText: typeof VueExpRichText = VueExpRichText;

/**
 * An `<img>` of one image alias: `ExpImage` of `@exponentialcms/vue`. Width and height, a `srcset` of other aliases
 * with `sizes`, the image's alternative text (or the `alt` prop), `loading="lazy"` unless `loading="eager"`, and
 * `decoding="async"`. Renders nothing when the alias was not asked for or its address is not safe.
 *
 * @example
 * ```ts
 * import { h } from 'vue';
 * import { ExpImage } from '@exponentialcms/nuxt/components';
 *
 * // image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } }
 * const image = { alt: 'Harbour', variations: [{ alias: 'i480', url: '/i480.jpg', width: 480, height: 320 }, { alias: 'i1200', url: '/i1200.jpg', width: 1200, height: 800 }] };
 * const vnode = h(ExpImage, { image, alias: 'i1200', srcSetAliases: ['i480', 'i1200'], sizes: '100vw' });
 * ```
 */
export const ExpImage: typeof VueExpImage = VueExpImage;

/**
 * The VNodes of a parsed rich text, for a render function of yours: `richTextNodes` of `@exponentialcms/vue`.
 *
 * @example
 * ```ts
 * import { h } from 'vue';
 * import { parseRichText } from '@exponentialcms/richtext';
 * import { richTextNodes } from '@exponentialcms/nuxt/components';
 *
 * const vnode = h('article', richTextNodes(parseRichText('<section><paragraph>Hello</paragraph></section>')));
 * ```
 */
export const richTextNodes: typeof vueRichTextNodes = vueRichTextNodes;
