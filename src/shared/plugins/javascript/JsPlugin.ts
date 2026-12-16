import type { SyntaxNode } from '@lezer/common';
import { parser } from '@lezer/javascript';
import type { DiagnosticError } from '../../models/DiagnosticError';
import type { Token } from '../../models/Token';
import type { LanguagePlugin, PluginManifest } from '../LanguagePlugin';
import {
  tokenizeWithLezer,
  type TokenTypeMap,
  type TokenTypeResolver,
} from '../lezerTokenizer';
import { errorRange, firstErrorPerLine } from '../lezerValidator';
import { indexLines } from '../positions';
import manifest from './manifest.json';

// In @lezer/javascript each keyword is a node named after itself.
// true and false are one BooleanLiteral node.
const KEYWORDS = [
  'as',
  'async',
  'await',
  'break',
  'case',
  'catch',
  'class',
  'const',
  'continue',
  'debugger',
  'default',
  'delete',
  'do',
  'else',
  'export',
  'extends',
  'finally',
  'for',
  'from',
  'function',
  'get',
  'if',
  'import',
  'in',
  'instanceof',
  'let',
  'new',
  'null',
  'of',
  'return',
  'set',
  'static',
  'super',
  'switch',
  'this',
  'throw',
  'try',
  'typeof',
  'var',
  'void',
  'while',
  'with',
  'yield',
  'BooleanLiteral',
];

const FUNCTION_VALUES = new Set(['ArrowFunction', 'FunctionExpression']);

// True for the name in `f = () => {}`, `f: function () {}` and `f() {}`.
const namesFunction = (name: SyntaxNode): boolean => {
  const next = name.nextSibling;
  if (next?.name === 'ParamList') return true;
  if (next?.name !== 'Equals' && next?.name !== ':') return false;
  return FUNCTION_VALUES.has(next.nextSibling?.name ?? '');
};

// True for the `f` in `f()` and the `m` in `a.m()`, but not for `f` in `g(f)`.
const isCallee = (node: SyntaxNode): boolean =>
  node.parent?.name === 'CallExpression' &&
  node.nextSibling?.name === 'ArgList';

// `x` in `x()`, `new X()`, `class A extends X`, and `undefined`.
const variableName: TokenTypeResolver = (node, text) => {
  const { parent } = node.node;
  if (isCallee(node.node)) return 'function';
  if (parent?.name === 'NewExpression') return 'dataType';
  if (parent?.name === 'ClassDeclaration') return 'dataType';
  if (parent?.name === 'ClassExpression') return 'dataType';
  if (text.slice(node.from, node.to) === 'undefined') return 'keyword';
  return undefined;
};

// The name in `function f`, `class A` and `const f = () => {}`. Plain
// variables get no token.
const variableDefinition: TokenTypeResolver = (node) => {
  const parent = node.node.parent?.name;
  if (parent === 'FunctionDeclaration') return 'function';
  if (parent === 'ClassDeclaration' || parent === 'ClassExpression') {
    return 'dataType';
  }
  return namesFunction(node.node) ? 'function' : undefined;
};

// `m` in `a.m()` is a function, `b` in `a.b` a field.
const propertyName: TokenTypeResolver = (node) => {
  const member = node.node.parent;
  return member && isCallee(member) ? 'function' : 'fieldName';
};

// Object keys, class fields and method names.
const propertyDefinition: TokenTypeResolver = (node) =>
  namesFunction(node.node) ? 'function' : 'fieldName';

// Node names come from @lezer/javascript's grammar.
const TOKEN_TYPES: TokenTypeMap = {
  ...Object.fromEntries(KEYWORDS.map((keyword) => [keyword, 'keyword'])),
  String: 'string',
  RegExp: 'string',
  // The text of a template is a string, the code in ${...} is not.
  TemplateString: { tokenType: 'string', except: ['Interpolation'] },
  Number: 'number',
  LineComment: 'comment',
  BlockComment: 'comment',
  Hashbang: 'comment',
  VariableName: variableName,
  VariableDefinition: variableDefinition,
  PropertyName: propertyName,
  PrivatePropertyName: propertyName,
  PropertyDefinition: propertyDefinition,
  PrivatePropertyDefinition: propertyDefinition,
};

// Words that start a statement, for suggesting a fix to a misspelled one.
// Not KEYWORDS: that list has node names and contextual words like `of`.
const STATEMENT_KEYWORDS = [
  'var',
  'let',
  'const',
  'function',
  'class',
  'return',
  'if',
  'else',
  'for',
  'while',
  'do',
  'switch',
  'case',
  'break',
  'continue',
  'try',
  'catch',
  'finally',
  'throw',
  'new',
  'import',
  'export',
  'async',
  'await',
  'typeof',
  'delete',
];

// Edits (insert, delete, replace a character) to turn `a` into `b`.
const levenshtein = (a: string, b: string): number => {
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + cost,
      );
    }
    previous = current;
  }
  return previous[b.length];
};

// The keyword `word` is most likely a typo of. At most 2 edits, and fewer
// than the word's length, so `x` is not taken for `do`.
const closestKeyword = (word: string): string | undefined => {
  let best: string | undefined;
  let bestDistance = Math.min(2, word.length - 1);
  for (const keyword of STATEMENT_KEYWORDS) {
    const distance = levenshtein(word, keyword);
    if (distance <= bestDistance && (!best || distance < bestDistance)) {
      best = keyword;
      bestDistance = distance;
    }
  }
  return best;
};

// The name before an error, if it is a whole statement like `varr` in
// `varr x = 1`: Lezer reads `varr` as a statement and puts the error after it.
const loneName = (error: SyntaxNode): SyntaxNode | undefined => {
  const name = error.prevSibling;
  if (error.parent?.name !== 'ExpressionStatement') return undefined;
  if (name?.name !== 'VariableName' || name.prevSibling) return undefined;
  return name;
};

// Bundled plugin that colors .js, .mjs and .cjs files (spec NP-03, NP-04).
export class JsPlugin implements LanguagePlugin {
  getManifest(): PluginManifest {
    return manifest;
  }

  tokenize(text: string): Token[] {
    return tokenizeWithLezer(parser, TOKEN_TYPES, text);
  }

  // Reports the first syntax or punctuation error of each line (spec NP-05).
  validate(text: string): DiagnosticError[] {
    const tree = parser.parse(text);
    const index = indexLines(text);
    const errors: DiagnosticError[] = [];

    tree.iterate({
      enter: ({ node }) => {
        if (!node.type.isError) return;
        const name = loneName(node);
        if (!name) {
          errors.push({
            ...errorRange(tree, text, index, node.from, node.to),
            message: 'Unexpected token',
            suggestion: '',
            severity: 'error',
            errorType: 'punctuation',
          });
          return;
        }
        // Error recovery may leave the space after the name in its node.
        const word = text.slice(name.from, name.to).trimEnd();
        const keyword = closestKeyword(word);
        errors.push({
          ...errorRange(tree, text, index, name.from, name.from + word.length),
          message: keyword
            ? `Unknown keyword '${word}'`
            : `Unexpected word '${word}'`,
          suggestion: keyword ? `Did you mean '${keyword}'?` : '',
          severity: 'error',
          errorType: 'syntax',
        });
      },
    });

    return firstErrorPerLine(errors);
  }
}
