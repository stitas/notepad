import { expect, test } from 'vitest';
import { MarkdownPlugin } from '../../../../src/shared/plugins/markdown/MarkdownPlugin';

const tokenize = (text: string) => new MarkdownPlugin().tokenize(text);

const types = (text: string) => tokenize(text).map((t) => t.tokenType);

test('headings: # style and underlined style', () => {
  expect(tokenize('# Title\n### Small')).toEqual([
    { line: 0, startCol: 0, endCol: 7, tokenType: 'heading' },
    { line: 1, startCol: 0, endCol: 9, tokenType: 'heading' },
  ]);
  // An underlined heading spans two lines, so it gets one token per line.
  expect(tokenize('Title\n=====')).toEqual([
    { line: 0, startCol: 0, endCol: 5, tokenType: 'heading' },
    { line: 1, startCol: 0, endCol: 5, tokenType: 'heading' },
  ]);
});

test('emphasis: italic and bold, with * and _', () => {
  expect(tokenize('a *b* __c__')).toEqual([
    { line: 0, startCol: 2, endCol: 5, tokenType: 'emphasis' },
    { line: 0, startCol: 6, endCol: 11, tokenType: 'emphasis' },
  ]);
});

test('links, images and autolinks', () => {
  expect(tokenize('[x](http://a.b) ![i](a.png) <http://c.d>')).toEqual([
    { line: 0, startCol: 0, endCol: 15, tokenType: 'link' },
    { line: 0, startCol: 16, endCol: 27, tokenType: 'link' },
    { line: 0, startCol: 28, endCol: 40, tokenType: 'link' },
  ]);
});

test('inline code and code blocks', () => {
  expect(tokenize('use `npm i` now')).toEqual([
    { line: 0, startCol: 4, endCol: 11, tokenType: 'code' },
  ]);
  // A fenced block gets one token per line, the ``` lines included.
  expect(tokenize('```js\nlet a\n```')).toEqual([
    { line: 0, startCol: 0, endCol: 5, tokenType: 'code' },
    { line: 1, startCol: 0, endCol: 5, tokenType: 'code' },
    { line: 2, startCol: 0, endCol: 3, tokenType: 'code' },
  ]);
  // Indented code: the token starts after the 4 spaces.
  expect(tokenize('    code')).toEqual([
    { line: 0, startCol: 4, endCol: 8, tokenType: 'code' },
  ]);
});

test('only the list marker is colored, not the item text', () => {
  expect(tokenize('- one\n* two\n\n10. ten')).toEqual([
    { line: 0, startCol: 0, endCol: 1, tokenType: 'listMarker' },
    { line: 1, startCol: 0, endCol: 1, tokenType: 'listMarker' },
    { line: 3, startCol: 0, endCol: 3, tokenType: 'listMarker' },
  ]);
});

test('a quote is one token per line, its inner emphasis included', () => {
  expect(tokenize('> a *b*\n> c')).toEqual([
    { line: 0, startCol: 0, endCol: 7, tokenType: 'quote' },
    { line: 1, startCol: 0, endCol: 3, tokenType: 'quote' },
  ]);
});

test('plain text and code markers inside code get no extra tokens', () => {
  expect(tokenize('just text')).toEqual([]);
  expect(types('`*not em*`')).toEqual(['code']);
});

test('tokenizes a full sample file', () => {
  const sample = [
    '# Notepad',
    '',
    'A *small* editor. See [docs](https://x.y).',
    '',
    '- open `.md` files',
    '1. save',
    '',
    '> Note: **beta**',
    '',
    '```',
    'npm start',
    '```',
  ].join('\n');

  expect(tokenize(sample)).toEqual([
    { line: 0, startCol: 0, endCol: 9, tokenType: 'heading' },
    { line: 2, startCol: 2, endCol: 9, tokenType: 'emphasis' },
    { line: 2, startCol: 22, endCol: 41, tokenType: 'link' },
    { line: 4, startCol: 0, endCol: 1, tokenType: 'listMarker' },
    { line: 4, startCol: 7, endCol: 12, tokenType: 'code' },
    { line: 5, startCol: 0, endCol: 2, tokenType: 'listMarker' },
    { line: 7, startCol: 0, endCol: 16, tokenType: 'quote' },
    { line: 9, startCol: 0, endCol: 3, tokenType: 'code' },
    { line: 10, startCol: 0, endCol: 9, tokenType: 'code' },
    { line: 11, startCol: 0, endCol: 3, tokenType: 'code' },
  ]);
});

test('unfinished Markdown does not throw', () => {
  for (const text of ['', '*', '**a', '[a](', '```', '> ', '#', '\n\n']) {
    expect(() => tokenize(text)).not.toThrow();
  }
});

const validate = (text: string) => new MarkdownPlugin().validate(text);

test('closed code blocks and inline markup have no errors', () => {
  expect(validate('```js\ncode\n```\n')).toEqual([]);
  expect(validate('*unclosed [link')).toEqual([]);
});

test('an unclosed code block underlines its opening fence', () => {
  expect(validate('text\n```js\ncode\n')).toEqual([
    {
      line: 1,
      startCol: 0,
      endCol: 3,
      message: 'Unclosed code block',
      suggestion: 'Add ``` to close it',
      severity: 'error',
      errorType: 'punctuation',
    },
  ]);
  expect(validate('~~~~\ncode')).toMatchObject([
    { endCol: 4, suggestion: 'Add ~~~~ to close it' },
  ]);
});
