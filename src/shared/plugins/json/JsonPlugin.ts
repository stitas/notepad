import { parser } from '@lezer/json';
import { ParseErrorCode, printParseErrorCode, visit } from 'jsonc-parser';
import type { DiagnosticError } from '../../models/DiagnosticError';
import type { Token } from '../../models/Token';
import type { LanguagePlugin, PluginManifest } from '../LanguagePlugin';
import { tokenizeWithLezer, type TokenTypeMap } from '../lezerTokenizer';
import { closestWord, errorRange, firstErrorPerLine } from '../validation';
import { indexLines } from '../positions';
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

type Problem = Pick<DiagnosticError, 'message' | 'suggestion' | 'errorType'>;

const punctuation = (message: string, suggestion: string): Problem => ({
  message,
  suggestion,
  errorType: 'punctuation',
});

const syntax = (message: string, suggestion = ''): Problem => ({
  message,
  suggestion,
  errorType: 'syntax',
});

// Errors about a missing token, which jsonc-parser reports at the token after
// the gap. They are underlined before the gap instead.
const MISSING = new Set<ParseErrorCode>([
  ParseErrorCode.CommaExpected,
  ParseErrorCode.ColonExpected,
]);

// `CloseBraceExpected` becomes "Close brace expected".
const readable = (code: ParseErrorCode): string => {
  const words = printParseErrorCode(code).replace(/([a-z])([A-Z])/g, '$1 $2');
  return words.charAt(0) + words.slice(1).toLowerCase();
};

const nextNonSpace = (text: string, offset: number): string | undefined =>
  text.slice(offset).match(/\S/)?.[0];

const previousNonSpace = (text: string, offset: number): string | undefined =>
  text.slice(0, offset).match(/\S(?=\s*$)/)?.[0];

// A readable message for a jsonc-parser error at `text[offset, offset + length)`.
const describe = (
  code: ParseErrorCode,
  text: string,
  offset: number,
  length: number,
): Problem => {
  switch (code) {
    case ParseErrorCode.CommaExpected:
      return punctuation("Missing ','", "Add ','");
    case ParseErrorCode.ColonExpected:
      return punctuation("Missing ':'", "Add ':'");
    case ParseErrorCode.CloseBraceExpected:
      return punctuation("Unclosed '{'", "Add '}'");
    case ParseErrorCode.CloseBracketExpected:
      return punctuation("Unclosed '['", "Add ']'");
    case ParseErrorCode.PropertyNameExpected:
    case ParseErrorCode.ValueExpected:
      return previousNonSpace(text, offset) === ',' &&
        '}]'.includes(nextNonSpace(text, offset) ?? '}')
        ? punctuation("Unexpected ','", "Remove the trailing ','")
        : punctuation('Missing value', '');
    case ParseErrorCode.InvalidSymbol: {
      const word = text.slice(offset, offset + length);
      const value = closestWord(word, ['true', 'false', 'null']);
      return syntax(
        `Unknown value '${word}'`,
        value ? `Did you mean '${value}'?` : '',
      );
    }
    case ParseErrorCode.InvalidCommentToken:
      return syntax('Comments are not allowed in JSON', 'Remove the comment');
    case ParseErrorCode.UnexpectedEndOfString:
      return syntax('Unclosed string', "Add '\"'");
    case ParseErrorCode.EndOfFileExpected:
      return punctuation('Unexpected text after the end', 'Remove it');
    default:
      return syntax(readable(code));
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
    const index = indexLines(text);
    const errors: DiagnosticError[] = [];
    // Offsets of the open brackets. jsonc-parser reports a missing `}` or
    // `]` just after it ends the object or array, so the last one ended is
    // the unclosed one.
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
          const problem = describe(code, text, offset, length);
          let from = offset;
          let to = offset + length;
          if (
            code === ParseErrorCode.CloseBraceExpected ||
            code === ParseErrorCode.CloseBracketExpected
          ) {
            // The opening bracket, not the end of the text.
            from = lastEnded;
            to = from + 1;
          } else if (
            MISSING.has(code) ||
            problem.message === "Unexpected ','"
          ) {
            // An empty range underlines the character before, e.g. the comma.
            to = from;
          }
          errors.push({
            ...errorRange(text, index, from, to),
            ...problem,
            severity: 'error',
          });
        },
      },
      { disallowComments: true, allowTrailingComma: false },
    );

    return firstErrorPerLine(errors);
  }
}
