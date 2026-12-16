import { parser } from '@lezer/json';
import { parse, printParseErrorCode, type ParseError } from 'jsonc-parser';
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

// A jsonc-parser error as a Problem, with the error's name as the message:
// `CommaExpected` becomes "Comma expected". A missing token is reported at
// the token after the gap, so those get an empty range: the character
// before the gap is underlined.
const toProblem = ({ error, offset, length }: ParseError): Problem => {
  const name = printParseErrorCode(error);
  const words = name.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
  const expected = name.endsWith('Expected');
  return {
    from: offset,
    to: expected ? offset : offset + length,
    message: words.charAt(0).toUpperCase() + words.slice(1),
    suggestion: '',
    errorType: expected ? 'punctuation' : 'syntax',
  };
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
    const errors: ParseError[] = [];
    parse(text, errors, { disallowComments: true, allowTrailingComma: false });
    return toDiagnostics(text, errors.map(toProblem));
  }
}
