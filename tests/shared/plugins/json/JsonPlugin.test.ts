import { expect, test } from 'vitest';
import { JsonPlugin } from '../../../../src/shared/plugins/json/JsonPlugin';

const tokenize = (text: string) => new JsonPlugin().tokenize(text);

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

test('a string cannot span lines, so its parts get no token', () => {
  // JSON forbids raw line breaks in strings; Lezer marks both parts as errors.
  expect(tokenize('"ab\ncd"\n]')).toEqual([
    { line: 2, startCol: 0, endCol: 1, tokenType: 'punctuation' },
  ]);
});

test('an unclosed string gets no token, the rest of the text still does', () => {
  expect(tokenize('{"a": "oops\n}\n')).toEqual([
    { line: 0, startCol: 0, endCol: 1, tokenType: 'punctuation' },
    { line: 0, startCol: 1, endCol: 4, tokenType: 'key' },
    { line: 0, startCol: 4, endCol: 5, tokenType: 'punctuation' },
    { line: 1, startCol: 0, endCol: 1, tokenType: 'punctuation' },
  ]);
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

test('error recovery may color a literal inside a longer word', () => {
  // Lezer reads `null` out of `nullx` and `true` out of `untrue`. `True` and
  // `constructor` get no token: node names are matched exactly and as own keys.
  expect(types('[nullx, True, untrue, constructor]')).toEqual([
    'punctuation',
    'null',
    'punctuation',
    'punctuation',
    'boolean',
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

test('skips characters that are not JSON', () => {
  expect(types('{ @#% "a": ~1 ; }')).toEqual([
    'punctuation',
    'key',
    'punctuation',
    'number',
    'punctuation',
  ]);
});

test('invalid or truncated JSON does not throw', () => {
  for (const text of [
    '{"a": [1, tr',
    '{"a',
    '-',
    '"\\',
    '}}]]',
    '1e',
    '\\',
    '\n\n',
  ]) {
    expect(() => tokenize(text)).not.toThrow();
  }
});

test('a long single-line document stays fast', () => {
  const entries = Array.from({ length: 100_000 }, (_, i) => `"k${i}":${i}`);
  const text = `{${entries.join(',')}}`;

  const start = performance.now();
  const tokens = tokenize(text);
  // key, colon, number and comma per entry; braces replace the last comma.
  expect(tokens).toHaveLength(entries.length * 4 + 1);
  expect(performance.now() - start).toBeLessThan(2500);
});

const validate = (text: string) => new JsonPlugin().validate(text);

const error = (
  errorType: 'syntax' | 'punctuation',
  line: number,
  startCol: number,
  endCol: number,
  message: string,
  suggestion: string,
) => ({
  line,
  startCol,
  endCol,
  message,
  suggestion,
  severity: 'error',
  errorType,
});

test('valid JSON has no errors', () => {
  expect(validate('{"a": [1, true, null], "b": {"c": "d"}}')).toEqual([]);
  expect(validate('')).toEqual([]);
});

test('a missing comma or colon underlines the token before it', () => {
  expect(validate('{"a": 1 "b": 2}')).toEqual([
    error('punctuation', 0, 6, 7, "Missing ','", "Add ','"),
  ]);
  // On the line that is missing the comma, not the next one.
  expect(validate('{\n  "a": 1\n  "b": 2\n}')).toEqual([
    error('punctuation', 1, 7, 8, "Missing ','", "Add ','"),
  ]);
  expect(validate('{"a" 1}')).toEqual([
    error('punctuation', 0, 3, 4, "Missing ':'", "Add ':'"),
  ]);
});

test('a trailing comma underlines the comma', () => {
  expect(validate('{"a": 1,}')).toEqual([
    error('punctuation', 0, 7, 8, "Unexpected ','", "Remove the trailing ','"),
  ]);
  expect(validate('[1,]')).toEqual([
    error('punctuation', 0, 2, 3, "Unexpected ','", "Remove the trailing ','"),
  ]);
});

test('an unclosed bracket underlines the opening one', () => {
  expect(validate('{"a": 1')).toEqual([
    error('punctuation', 0, 0, 1, "Unclosed '{'", "Add '}'"),
  ]);
  expect(validate('{\n  "a": [1, 2')).toEqual([
    error('punctuation', 0, 0, 1, "Unclosed '{'", "Add '}'"),
    error('punctuation', 1, 7, 8, "Unclosed '['", "Add ']'"),
  ]);
});

test('an unknown value suggests true, false or null', () => {
  expect(validate('{"a": tru}')).toEqual([
    error('syntax', 0, 6, 9, "Unknown value 'tru'", "Did you mean 'true'?"),
  ]);
  expect(validate('{ @#% "a": 1 }')).toEqual([
    error('syntax', 0, 2, 5, "Unknown value '@#%'", ''),
  ]);
});

test('comments are not allowed', () => {
  expect(validate('// note\n{}')).toEqual([
    error(
      'syntax',
      0,
      0,
      7,
      'Comments are not allowed in JSON',
      'Remove the comment',
    ),
  ]);
});
