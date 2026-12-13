import type { Parser } from '@lezer/common';
import type { Token } from '../models/Token';
import type { TokenType } from '../models/TokenType';
import { indexLines, splitByLine } from './positions';

// Lezer node names (as written in the language's grammar) mapped to our
// token types, e.g. { PropertyName: 'key' }.
export type TokenTypeMap = Record<string, TokenType>;

// Tokenizes `text` with any Lezer language parser. Each plugin passes its own
// parser and node-name map.
// - A node named in `tokenTypes` becomes a token, and its children are not
//   visited, so tokens never overlap.
// - Error nodes (⚠) from invalid input get no token themselves, but their
//   children are visited: Lezer often wraps a valid `[` or `}` in one.
// - A node over several lines becomes one token per line.
export const tokenizeWithLezer = (
  parser: Parser,
  tokenTypes: TokenTypeMap,
  text: string,
): Token[] => {
  const index = indexLines(text);
  const tokens: Token[] = [];

  parser.parse(text).iterate({
    enter: (node) => {
      // Unmapped nodes, error nodes included, get no token; their children
      // are still visited. hasOwn, so a node name like "constructor" can't
      // match a property of Object.prototype.
      if (!Object.hasOwn(tokenTypes, node.name)) return;

      const tokenType = tokenTypes[node.name];
      for (const range of splitByLine(index, node.from, node.to)) {
        // colorCode stays empty: ThemeColorMapper (#17) picks the color.
        tokens.push({ ...range, tokenType, colorCode: '' });
      }
      return false;
    },
  });

  return tokens;
};
