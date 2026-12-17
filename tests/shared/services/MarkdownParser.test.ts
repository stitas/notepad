import { expect, test } from 'vitest';
import { MarkdownParser } from '../../../src/shared/services/MarkdownParser';

const toHtml = (markdown: string) => new MarkdownParser().toHtml(markdown);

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
