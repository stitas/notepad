import type { Parser, SyntaxNodeRef } from '@lezer/common';
import type { Token } from '../models/Token';
import type { TokenType } from '../models/TokenType';
import { indexLines, splitByLine } from './positions';

// Picks a token type from the node's context, e.g. a variable name is a
// `function` only when it is called. Returning undefined treats the node as
// unmapped. `text` is the whole document, for rules that need the node's text.
export type TokenTypeResolver = (
  node: SyntaxNodeRef,
  text: string,
) => TokenType | undefined;

// Colors a node as `tokenType`, except for its direct children named in
// `except`, which are tokenized like any other code. E.g. the `${x}` inside a
// template string.
export type SplitRule = { tokenType: TokenType; except: readonly string[] };

export type TokenRule = TokenType | TokenTypeResolver | SplitRule;

// Lezer node names (as written in the language's grammar) mapped to our
// token types, e.g. { PropertyName: 'key' }.
export type TokenTypeMap = Record<string, TokenRule>;

// Tokenizes `text` with any Lezer language parser. Each plugin passes its own
// parser and node-name map.
// - A node named in `tokenTypes` becomes a token, and its children are not
//   visited, so tokens never overlap.
// - A SplitRule node becomes one token per gap between its `except`
//   children; only those children are visited.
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

  const push = (tokenType: TokenType, from: number, to: number) => {
    for (const range of splitByLine(index, from, to)) {
      // colorCode stays empty: ThemeColorMapper (#17) picks the color.
      tokens.push({ ...range, tokenType, colorCode: '' });
    }
  };

  const enter = (node: SyntaxNodeRef): false | undefined => {
    // Unmapped nodes, error nodes included, get no token; their children
    // are still visited. hasOwn, so a node name like "constructor" can't
    // match a property of Object.prototype.
    if (!Object.hasOwn(tokenTypes, node.name)) return;
    const rule = tokenTypes[node.name];

    if (typeof rule === 'string') {
      push(rule, node.from, node.to);
      return false;
    }

    if (typeof rule === 'function') {
      const tokenType = rule(node, text);
      if (tokenType === undefined) return;
      push(tokenType, node.from, node.to);
      return false;
    }

    let from = node.from;
    for (let child = node.node.firstChild; child; child = child.nextSibling) {
      if (!rule.except.includes(child.name)) continue;
      push(rule.tokenType, from, child.from);
      child.cursor().iterate(enter);
      from = child.to;
    }
    push(rule.tokenType, from, node.to);
    return false;
  };

  parser.parse(text).iterate({ enter });

  return tokens;
};
