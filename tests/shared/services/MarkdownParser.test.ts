import { expect, test } from 'vitest';
import { MarkdownParser } from '../../../src/shared/services/MarkdownParser';

const toHtml = (markdown: string) => new MarkdownParser().toHtml(markdown);

test('renders headings, emphasis and links', () => {
  expect(toHtml('# Title')).toBe('<h1>Title</h1>\n');
  expect(toHtml('*a* **b**')).toBe('<p><em>a</em> <strong>b</strong></p>\n');
  expect(toHtml('[site](https://example.com)')).toBe(
    '<p><a href="https://example.com">site</a></p>\n',
  );
});

test('renders GitHub-style tables and task lists', () => {
  expect(toHtml('| a |\n| - |\n| 1 |')).toContain('<table>');
  expect(toHtml('- [x] done')).toContain('type="checkbox"');
});

test('escapes HTML inside code blocks', () => {
  expect(toHtml('```\n<b>hi</b>\n```')).toContain('&lt;b&gt;hi&lt;/b&gt;');
});

test('treats Windows line endings like \\n', () => {
  expect(toHtml('# Title\r\n\r\ntext\r\n')).toBe(toHtml('# Title\n\ntext\n'));
});

test('renders empty text and unfinished Markdown without throwing', () => {
  expect(toHtml('')).toBe('');
  // The user is halfway through typing a code block.
  expect(toHtml('```js\nconst a = 1;')).toContain('const a = 1;');
});

test('passes raw HTML through, so callers must sanitize it', () => {
  expect(toHtml('<script>alert(1)</script>')).toContain('<script>');
});
