import { parser } from '@lezer/json';
import { ParseErrorCode, printParseErrorCode, visit } from 'jsonc-parser';
import type { DiagnosticError } from '../../models/DiagnosticError';
import type { Token } from '../../models/Token';
import type { LanguagePlugin, PluginManifest } from '../LanguagePlugin';
import { tokenizeWithLezer, type TokenTypeMap } from '../lezerTokenizer';
import { toDiagnostics, type Problem } from '../validation';
import manifest from './manifest.json';

// Node names come from @lezer/json's grammar.
const TOKEN_TYPES: TokenTypeMap = {
  PropertyName: 'key',
  String: 'string',
  Number: 'number',
  True: 'boolean',
  False: 'boolean',
  Null: 'null',
  '{': 'punctuation',
  '}': 'punctuation',
  '[': 'punctuation',
  ']': 'punctuation',
  ':': 'punctuation',
  ',': 'punctuation',
};

// `CloseBraceExpected` becomes "Close brace expected".
const readable = (code: ParseErrorCode): string => {
  const words = printParseErrorCode(code).replace(/([a-z])([A-Z])/g, '$1 $2');
  return words.charAt(0) + words.slice(1).toLowerCase();
};

const nextNonSpace = (text: string, offset: number): string | undefined =>
  text.slice(offset).match(/\S/)?.[0];

const previousNonSpace = (text: string, offset: number): string | undefined =>
  text.slice(0, offset).match(/\S(?=\s*$)/)?.[0];

// What a jsonc-parser error at `text[offset, offset + length)` means and
// where to underline it. jsonc-parser reports a missing token at the token
// after the gap, and a missing `}` or `]` at the end of the text, so
// `unclosed` is the offset of the bracket that was never closed.
const describe = (
  code: ParseErrorCode,
  text: string,
  offset: number,
  length: number,
  unclosed: number,
): Problem => {
  const at = { from: offset, to: offset + length };
  // An empty range: the character before the gap is underlined.
  const gap = { from: offset, to: offset };
  const bracket = { from: unclosed, to: unclosed + 1 };
  const punctuation = (message: string, suggestion = '') =>
    ({ message, suggestion, errorType: 'punctuation' }) as const;
  const syntax = (message: string, suggestion = '') =>
    ({ message, suggestion, errorType: 'syntax' }) as const;

  switch (code) {
    case ParseErrorCode.CommaExpected:
      return { ...gap, ...punctuation("Missing ','", "Add ','") };
    case ParseErrorCode.ColonExpected:
      return { ...gap, ...punctuation("Missing ':'", "Add ':'") };
    case ParseErrorCode.CloseBraceExpected:
      return { ...bracket, ...punctuation("Unclosed '{'", "Add '}'") };
    case ParseErrorCode.CloseBracketExpected:
      return { ...bracket, ...punctuation("Unclosed '['", "Add ']'") };
    case ParseErrorCode.PropertyNameExpected:
    case ParseErrorCode.ValueExpected:
      return previousNonSpace(text, offset) === ',' &&
        '}]'.includes(nextNonSpace(text, offset) ?? '}')
        ? {
            ...gap,
            ...punctuation("Unexpected ','", "Remove the trailing ','"),
          }
        : { ...at, ...punctuation('Missing value') };
    case ParseErrorCode.InvalidSymbol: {
      const word = text.slice(offset, offset + length);
      const value = ['true', 'false', 'null'].find((v) => v.startsWith(word));
      const hint = value ? `Did you mean '${value}'?` : '';
      return { ...at, ...syntax(`Unknown value '${word}'`, hint) };
    }
    case ParseErrorCode.InvalidCommentToken:
      return {
        ...at,
        ...syntax('Comments are not allowed in JSON', 'Remove the comment'),
      };
    case ParseErrorCode.UnexpectedEndOfString:
      return { ...at, ...syntax('Unclosed string', "Add '\"'") };
    case ParseErrorCode.EndOfFileExpected:
      return {
        ...at,
        ...punctuation('Unexpected text after the end', 'Remove it'),
      };
    default:
      return { ...at, ...syntax(readable(code)) };
  }
};

// Bundled plugin that colors .json files (spec NP-03, NP-04).
export class JsonPlugin implements LanguagePlugin {
  getManifest(): PluginManifest {
    return manifest;
  }

  tokenize(text: string): Token[] {
    return tokenizeWithLezer(parser, TOKEN_TYPES, text);
  }

  // Reports the first error of each line (spec NP-05).
  validate(text: string): DiagnosticError[] {
    // A new, empty file is not an error yet.
    if (text.trim() === '') return [];
    const problems: Problem[] = [];
    // Offsets of the open brackets, and of the one that ended last.
    const open: number[] = [];
    let lastEnded = 0;
    const end = () => {
      lastEnded = open.pop() ?? 0;
    };

    visit(
      text,
      {
        onObjectBegin: (offset) => void open.push(offset),
        onArrayBegin: (offset) => void open.push(offset),
        onObjectEnd: end,
        onArrayEnd: end,
        onError: (code, offset, length) => {
          problems.push(describe(code, text, offset, length, lastEnded));
        },
      },
      { disallowComments: true, allowTrailingComma: false },
    );

    return toDiagnostics(text, problems);
  }
}
