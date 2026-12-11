import { describe, expect, it } from 'vitest';
import { buildMarkdownTable, renderMarkdownToHtml } from '../src/shared/markdown.ts';

describe('renderMarkdownToHtml', () => {
  it('renders headings, horizontal rules, quotes, and paragraphs', () => {
    const html = renderMarkdownToHtml('# Title\r\n\r\nFirst line\r\nsecond line\r\n\r\n---\r\n> First quote\r\n> Second quote');
    expect(html).toMatch(/<h1[^>]*>Title<\/h1>/);
    expect(html).toMatch(/<p[^>]*>First line second line<\/p>/);
    expect(html).toContain('<hr ');
    expect(html).toMatch(/<blockquote[^>]*>First quote<br \/>Second quote<\/blockquote>/);
  });

  it('escapes ordinary HTML and preserves code spans and fenced code', () => {
    const html = renderMarkdownToHtml('Use `<value>` and <em>literal</em>.\n\n```ts\nvalue < 2 && ready\n```\n\n```\nplain\n```');
    expect(html).toMatch(/<code[^>]*>&lt;value&gt;<\/code>/);
    expect(html).toContain('&lt;em&gt;literal&lt;/em&gt;');
    expect(html).toMatch(/<pre data-lang="ts"[^>]*><code>value &lt; 2 &amp;&amp; ready<\/code><\/pre>/);
    expect(html).toMatch(/<pre class="[^"]+"><code>plain<\/code><\/pre>/);
  });

  it('formats inline emphasis and links without consuming adjacent content', () => {
    const html = renderMarkdownToHtml('**bold** and __also bold__, *italic* and _also italic_, ~~old~~, [docs](https://example.com/docs), [section](#intro).');
    expect(html).toMatch(/<strong[^>]*>bold<\/strong>/);
    expect(html).toMatch(/<strong[^>]*>also bold<\/strong>/);
    expect(html).toMatch(/<em[^>]*>italic<\/em>/);
    expect(html).toMatch(/<em[^>]*>also italic<\/em>/);
    expect(html).toMatch(/<del[^>]*>old<\/del>/);
    expect(html).toContain('href="https://example.com/docs"');
    expect(html).toContain('href="#intro"');
  });

  it('renders task, ordinary, and ordered lists', () => {
    const html = renderMarkdownToHtml('- [x] Done\n- [ ] Next\n- Note\n\n1. First\n2. Second');
    expect(html).toContain('border-emerald-400');
    expect(html).toContain('text-transparent');
    expect(html).toMatch(/<ul[^>]*>.*Done.*Next.*Note.*<\/ul>/);
    expect(html).toMatch(/<ol[^>]*>.*First.*Second.*<\/ol>/);
  });

  it('aligns table columns and fills cells missing from a short row', () => {
    const html = renderMarkdownToHtml('| Name | Qty | Date |\n| :--- | ---: | :---: |\n| Apple | 2 |');
    expect(html).toContain('<table ');
    expect(html).toMatch(/<th[^>]*text-left[^>]*>Name<\/th>/);
    expect(html).toMatch(/<th[^>]*text-right[^>]*>Qty<\/th>/);
    expect(html).toMatch(/<th[^>]*text-center[^>]*>Date<\/th>/);
    expect(html).toMatch(/<td[^>]*text-center[^>]*><\/td>/);
  });
});

describe('buildMarkdownTable', () => {
  it('formats default and explicit table alignments', () => {
    expect(buildMarkdownTable(['Name', 'Qty', 'Date'], [['Apple', '2', 'Today']], ['left', 'right', 'center']))
      .toBe('| Name  | Qty | Date  |\n| ----- | --: | :---: |\n| Apple |   2 | Today |');
    expect(buildMarkdownTable(['A'], [['B']])).toBe('| A   |\n| --- |\n| B   |');
  });
});
