import type { SyntaxNode } from '@lezer/common';
import { parser } from '@lezer/json';
import type { DiagnosticError } from '../../models/DiagnosticError';
import type { Token } from '../../models/Token';
import type { LanguagePlugin, PluginManifest } from '../LanguagePlugin';
import { tokenizeWithLezer, type TokenTypeMap } from '../lezerTokenizer';
import { errorRange, firstErrorPerLine } from '../lezerValidator';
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

const CLOSING: Record<string, string> = { Object: '}', Array: ']' };

// What an error node most likely means, from the nodes around it.
const describeError = (
  node: SyntaxNode,
): { message: string; suggestion: string } => {
  const prev = node.prevSibling?.name;
  const next = node.nextSibling?.name;
  if (node.from === node.to) {
    if (prev === ',') {
      return { message: "Unexpected ','", suggestion: "Remove ','" };
    }
    if (prev === 'PropertyName') {
      return { message: "Missing ':'", suggestion: "Add ':'" };
    }
    if (
      prev &&
      next &&
      ![',', '{', '[', ':'].includes(prev) &&
      ![',', '}', ']', ':'].includes(next)
    ) {
      return { message: "Missing ','", suggestion: "Add ','" };
    }
  }
  return { message: 'Unexpected input', suggestion: '' };
};

// Bundled plugin that colors .json files (spec NP-03, NP-04).
export class JsonPlugin implements LanguagePlugin {
  getManifest(): PluginManifest {
    return manifest;
  }

  tokenize(text: string): Token[] {
    return tokenizeWithLezer(parser, TOKEN_TYPES, text);
  }

  // Reports the first punctuation error of each line (spec NP-05).
  validate(text: string): DiagnosticError[] {
    // A new, empty file is not an error yet.
    if (text.trim() === '') return [];
    const tree = parser.parse(text);
    const index = indexLines(text);
    const errors: DiagnosticError[] = [];
    let unclosed = false;

    const report = (
      from: number,
      to: number,
      message: string,
      suggestion: string,
    ) => {
      errors.push({
        ...errorRange(tree, text, index, from, to),
        message,
        suggestion,
        severity: 'error',
        errorType: 'punctuation',
      });
    };

    tree.iterate({
      enter: ({ node }) => {
        const closing = CLOSING[node.name];
        if (closing && node.lastChild?.name !== closing) {
          const open = node.name === 'Object' ? '{' : '[';
          report(
            node.from,
            node.from + 1,
            `Unclosed '${open}'`,
            `Add '${closing}'`,
          );
          unclosed = true;
        }
        if (!node.type.isError) return;
        // An unclosed bracket also leaves errors at the end of the text.
        if (unclosed && node.from === text.length) return;
        const { message, suggestion } = describeError(node);
        report(node.from, node.to, message, suggestion);
      },
    });

    return firstErrorPerLine(errors);
  }
}
