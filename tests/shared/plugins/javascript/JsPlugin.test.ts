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

test('valid code has no errors', () => {
  expect(validate('const add = (a, b) => a + b;\nadd(1, 2);')).toEqual([]);
});

test('a misspelled keyword suggests the closest one', () => {
  expect(validate('varr x = 1')).toEqual([
    {
      line: 0,
      startCol: 0,
      endCol: 4,
      message: "Unknown keyword 'varr'",
      suggestion: "Did you mean 'var'?",
      severity: 'error',
      errorType: 'syntax',
    },
  ]);
  // One error for the line, though Lezer finds two.
  expect(validate('functoin add(a, b) {}')).toMatchObject([
    { line: 0, startCol: 0, endCol: 8, suggestion: "Did you mean 'function'?" },
  ]);
  expect(validate('x = 1\nconts y = 2')).toMatchObject([
    { line: 1, startCol: 0, endCol: 5, suggestion: "Did you mean 'const'?" },
  ]);
});

test('a word far from any keyword gets no suggestion', () => {
  expect(validate('banana x = 1')).toMatchObject([
    {
      message: "Unexpected word 'banana'",
      suggestion: '',
      errorType: 'syntax',
    },
  ]);
  // One letter is not a typo of `do`.
  expect(validate('x y')).toMatchObject([{ suggestion: '' }]);
});

test('other errors are punctuation errors', () => {
  expect(validate('let x = (1;')).toEqual([
    {
      line: 0,
      startCol: 9,
      endCol: 10,
      message: 'Unexpected token',
      suggestion: '',
      severity: 'error',
      errorType: 'punctuation',
    },
  ]);
});
