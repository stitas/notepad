import { expect, test } from 'vitest';
import { JsPlugin } from '../../../../src/shared/plugins/javascript/JsPlugin';
import { PluginManager } from '../../../../src/shared/plugins/PluginManager';

test('registers for .js, .mjs and .cjs files', () => {
  const manager = new PluginManager();
  const js = new JsPlugin();
  manager.replaceAll([js]);

  expect(manager.list()).toEqual([js]);
  expect(js.getManifest().fileExtensions).toEqual(['.js', '.mjs', '.cjs']);
  expect(js.getManifest().languageIds).toEqual(['javascript']);
});

// Each token as "type:text", which is easier to read than columns.
const tokens = (text: string) => {
  const lines = text.split(/\r\n|\r|\n/);
  return new JsPlugin()
    .tokenize(text)
    .map((t) => `${t.tokenType}:${lines[t.line].slice(t.startCol, t.endCol)}`);
};

test('tokenizes a sample file', () => {
  const sample = [
    '// Greets a user',
    'class Greeter extends Base {',
    '  greet(name) {',
    '    return this.prefix + name.trim();',
    '  }',
    '}',
    'const count = 42;',
    "new Greeter().greet('Ada', undefined);",
  ].join('\n');

  expect(tokens(sample)).toEqual([
    'comment:// Greets a user',
    'keyword:class',
    'dataType:Greeter',
    'keyword:extends',
    'dataType:Base',
    'function:greet',
    'keyword:return',
    'keyword:this',
    'fieldName:prefix',
    'function:trim',
    // A plain variable like `count` or `name` gets no token.
    'keyword:const',
    'number:42',
    'keyword:new',
    'dataType:Greeter',
    'function:greet',
    "string:'Ada'",
    'keyword:undefined',
  ]);
});

test('colors template text as a string but not the code inside ${}', () => {
  expect(tokens('`a ${user.name} b`')).toEqual([
    'string:`a ',
    'fieldName:name',
    'string: b`',
  ]);
});

test('tells a regex from division', () => {
  expect(tokens('x = 4 / 2 / 1; y = /ab+c/gi.test(s);')).toEqual([
    'number:4',
    'number:2',
    'number:1',
    'string:/ab+c/gi',
    'function:test',
  ]);
});

test('a block comment gets one token per line', () => {
  const expected = ['comment:/* a', 'comment:b */', 'number:1'];
  expect(tokens('/* a\nb */ 1')).toEqual(expected);
  expect(tokens('/* a\r\nb */ 1')).toEqual(expected);
});

test('an unclosed comment colors the rest of the file', () => {
  expect(tokens('1 /* open\nstill')).toEqual([
    'number:1',
    'comment:/* open',
    'comment:still',
  ]);
});

test('unclosed strings, comments, templates and regexes do not throw or hang', () => {
  const start = performance.now();
  for (const text of [
    '"abc',
    "'abc\nnext()",
    '/* never closed',
    '`template ${x',
    '`${'.repeat(1000),
    'a = /[re',
    '('.repeat(10_000),
  ]) {
    expect(() => tokens(text)).not.toThrow();
  }
  expect(performance.now() - start).toBeLessThan(1000);
});

const validate = (text: string) => new JsPlugin().validate(text);

test('valid code, JSX included, has no errors', () => {
  expect(validate('const add = (a, b) => a + b;\nadd(1, 2);')).toEqual([]);
  expect(validate('const el = <div>{x}</div>;')).toEqual([]);
});

test('a misspelled keyword suggests the right one', () => {
  expect(validate('varr x = 1')).toEqual([
    {
      line: 0,
      startCol: 0,
      endCol: 4,
      message: 'Unknown keyword or identifier.',
      suggestion: "Did you mean 'var'?",
      severity: 'error',
      errorType: 'syntax',
    },
  ]);
});

test('missing punctuation underlines the character before the gap', () => {
  expect(validate('foo(1 2)')).toMatchObject([
    {
      startCol: 4,
      endCol: 5,
      message: "',' expected.",
      errorType: 'punctuation',
    },
  ]);
  expect(validate('console.log("hi"')).toMatchObject([
    { startCol: 15, endCol: 16, message: "')' expected." },
  ]);
  // Only the first error of a line: `functoin add(a, b) {}` has two.
  expect(validate('functoin add(a, b) {}')).toMatchObject([
    { startCol: 0, endCol: 8, suggestion: "Did you mean 'function'?" },
  ]);
});

test('an unterminated string is a syntax error', () => {
  expect(validate('const s = "abc')).toMatchObject([
    { message: 'Unterminated string literal.', errorType: 'syntax' },
  ]);
});
