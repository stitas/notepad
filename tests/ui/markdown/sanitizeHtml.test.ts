// @vitest-environment jsdom

import { expect, test } from 'vitest';
import { MarkdownParser } from '../../../src/shared/services/MarkdownParser';
import { sanitizeHtml } from '../../../src/ui/markdown/sanitizeHtml';

const render = (markdown: string) =>
  sanitizeHtml(new MarkdownParser().toHtml(markdown));

test.each([
  ['a script tag', 'text <script>alert(1)</script>'],
  ['an event handler', '<img src="x" onerror="alert(1)">'],
  ['a javascript: link', '[click](javascript:alert(1))'],
  ['a raw javascript: link', '<a href="javascript:alert(1)">click</a>'],
  ['an iframe', '<iframe srcdoc="<script>alert(1)</script>"></iframe>'],
  ['an SVG handler', '<svg onload="alert(1)"></svg>'],
])('removes %s', (_name, markdown) => {
  const html = render(markdown);

  expect(html).not.toContain('alert');
  expect(html).not.toMatch(/<(script|iframe|svg)/);
});

test.each([
  ['style tags', '<div><style>body { display: none }</style></div>', 'display'],
  ['inline styles', '<p style="position: fixed">a</p>', 'fixed'],
  ['classes', '<p class="fixed inset-0">a</p>', 'class'],
  ['ids', '<p id="root">a</p>', 'id='],
  ['theme attributes', '<p data-theme="light">a</p>', 'data-theme'],
  ['dialogs', '<dialog open>a</dialog>', '<dialog'],
  ['forms', '<form action="https://example.com">a</form>', '<form'],
])('removes %s that could affect the app', (_name, markdown, unwanted) => {
  expect(render(markdown)).not.toContain(unwanted);
});

test('keeps what normal Markdown needs', () => {
  expect(render('# Title')).toBe('<h1>Title</h1>\n');
  expect(render('[site](https://example.com "tip")')).toBe(
    '<p><a href="https://example.com" title="tip">site</a></p>\n',
  );
  expect(render('![cat](cat.png)')).toContain('src="cat.png"');
  expect(render('3. three')).toContain('<ol start="3">');
  expect(render('| a |\n| :-: |\n| 1 |')).toContain('<th align="center">');

  const checkbox = render('- [x] done');
  expect(checkbox).toContain('type="checkbox"');
  expect(checkbox).toContain('checked');
  expect(checkbox).toContain('disabled');
});
