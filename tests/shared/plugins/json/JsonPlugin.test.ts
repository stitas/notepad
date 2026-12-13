import { expect, test } from 'vitest';
import { JsonPlugin } from '../../../../src/shared/plugins/json/JsonPlugin';
import { PluginManager } from '../../../../src/shared/plugins/PluginManager';

test('registers for .json files', () => {
  const manager = new PluginManager();
  const json = new JsonPlugin();
  manager.registerPlugin(json);

  expect(manager.getPluginForExtension('.json')).toBe(json);
  expect(manager.getLanguageIdForFile('package.json')).toBe('json');
});

// Strips colorCode so tests compare only what the tokenizer decides.
const tokenize = (text: string) =>
  new JsonPlugin()
    .tokenize(text)
    .map(({ line, startCol, endCol, tokenType }) => ({
      line,
      startCol,
      endCol,
      tokenType,
    }));

test('tokenizes punctuation and skips whitespace', () => {
  expect(tokenize(' { [ ] : , } ')).toEqual([
    { line: 0, startCol: 1, endCol: 2, tokenType: 'punctuation' },
    { line: 0, startCol: 3, endCol: 4, tokenType: 'punctuation' },
    { line: 0, startCol: 5, endCol: 6, tokenType: 'punctuation' },
    { line: 0, startCol: 7, endCol: 8, tokenType: 'punctuation' },
    { line: 0, startCol: 9, endCol: 10, tokenType: 'punctuation' },
    { line: 0, startCol: 11, endCol: 12, tokenType: 'punctuation' },
  ]);
});

test('tracks lines for LF, CRLF and CR line endings', () => {
  const expected = [
    { line: 0, startCol: 0, endCol: 1, tokenType: 'punctuation' },
    { line: 1, startCol: 2, endCol: 3, tokenType: 'punctuation' },
    { line: 2, startCol: 0, endCol: 1, tokenType: 'punctuation' },
  ];

  expect(tokenize('{\n  [\n}')).toEqual(expected);
  expect(tokenize('{\r\n  [\r\n}')).toEqual(expected);
  expect(tokenize('{\r  [\r}')).toEqual(expected);
});

test('empty text gives no tokens', () => {
  expect(tokenize('')).toEqual([]);
});

const types = (text: string) => tokenize(text).map((t) => t.tokenType);

test('a string before a colon is a key, otherwise a string', () => {
  expect(tokenize('{"a": "b"}')).toEqual([
    { line: 0, startCol: 0, endCol: 1, tokenType: 'punctuation' },
    { line: 0, startCol: 1, endCol: 4, tokenType: 'key' },
    { line: 0, startCol: 4, endCol: 5, tokenType: 'punctuation' },
    { line: 0, startCol: 6, endCol: 9, tokenType: 'string' },
    { line: 0, startCol: 9, endCol: 10, tokenType: 'punctuation' },
  ]);
  expect(types('["a", "b"]')).toEqual([
    'punctuation',
    'string',
    'punctuation',
    'string',
    'punctuation',
  ]);
});

test('finds the colon after whitespace and newlines', () => {
  expect(types('{"a"   : 1}')[1]).toBe('key');
  expect(types('{"a"\n\n  : 1}')[1]).toBe('key');
  expect(types('{"a"\r\n: 1}')[1]).toBe('key');
});

test('escapes do not end a string', () => {
  // "a\"b" is one string of 6 characters.
  expect(tokenize('"a\\"b"')).toEqual([
    { line: 0, startCol: 0, endCol: 6, tokenType: 'string' },
  ]);
  // "\\" ends after the escaped backslash, so the colon makes it a key.
  expect(tokenize('{"\\\\": 1}')[1]).toEqual({
    line: 0,
    startCol: 1,
    endCol: 5,
    tokenType: 'key',
  });
  expect(tokenize('"\\u00e9\\n"')[0].endCol).toBe(10);
});

test('an unclosed string ends at the end of its line', () => {
  expect(tokenize('"abc\n]')).toEqual([
    { line: 0, startCol: 0, endCol: 4, tokenType: 'string' },
    { line: 1, startCol: 0, endCol: 1, tokenType: 'punctuation' },
  ]);
  // A trailing backslash must not run past the line.
  expect(tokenize('"ab\\')[0].endCol).toBe(4);
});

test('tokenizes numbers in every JSON form', () => {
  for (const number of ['0', '42', '-7', '3.14', '1e10', '2E-3', '-0.5e+2']) {
    expect(tokenize(`[${number}]`)[1]).toEqual({
      line: 0,
      startCol: 1,
      endCol: 1 + number.length,
      tokenType: 'number',
    });
  }
});

test('tokenizes true, false and null', () => {
  expect(tokenize('[true, false, null]')).toEqual([
    { line: 0, startCol: 0, endCol: 1, tokenType: 'punctuation' },
    { line: 0, startCol: 1, endCol: 5, tokenType: 'boolean' },
    { line: 0, startCol: 5, endCol: 6, tokenType: 'punctuation' },
    { line: 0, startCol: 7, endCol: 12, tokenType: 'boolean' },
    { line: 0, startCol: 12, endCol: 13, tokenType: 'punctuation' },
    { line: 0, startCol: 14, endCol: 18, tokenType: 'null' },
    { line: 0, startCol: 18, endCol: 19, tokenType: 'punctuation' },
  ]);
});

test('words that are not exact literals get no token', () => {
  expect(types('[nullx, True, untrue, constructor]')).toEqual([
    'punctuation',
    'punctuation',
    'punctuation',
    'punctuation',
    'punctuation',
  ]);
});

test('tokenizes a full sample document', () => {
  const sample = [
    '{',
    '  "name": "notepad",',
    '  "tags": [1, true, null]',
    '}',
  ].join('\n');

  expect(types(sample)).toEqual([
    'punctuation',
    'key',
    'punctuation',
    'string',
    'punctuation',
    'key',
    'punctuation',
    'punctuation',
    'number',
    'punctuation',
    'boolean',
    'punctuation',
    'null',
    'punctuation',
    'punctuation',
  ]);
});

test('validate returns no errors yet', () => {
  expect(new JsonPlugin().validate('{')).toEqual([]);
});
