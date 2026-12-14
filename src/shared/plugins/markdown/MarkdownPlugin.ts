import { parser } from '@lezer/markdown';
import type { DiagnosticError } from '../../models/DiagnosticError';
import type { Token } from '../../models/Token';
import type { LanguagePlugin, PluginManifest } from '../LanguagePlugin';
import { tokenizeWithLezer, type TokenTypeMap } from '../lezerTokenizer';
import manifest from './manifest.json';

// Node names come from @lezer/markdown's grammar.
const TOKEN_TYPES: TokenTypeMap = {
  // `# Title` and `Title` underlined with === or ---
  ATXHeading1: 'heading',
  ATXHeading2: 'heading',
  ATXHeading3: 'heading',
  ATXHeading4: 'heading',
  ATXHeading5: 'heading',
  ATXHeading6: 'heading',
  SetextHeading1: 'heading',
  SetextHeading2: 'heading',
  // *a*, _a_, **a**, __a__
  Emphasis: 'emphasis',
  StrongEmphasis: 'emphasis',
  // [text](url), ![alt](src), <https://...>, [label]: url
  Link: 'link',
  Image: 'link',
  Autolink: 'link',
  LinkReference: 'link',
  // `code`, ``` fenced blocks and 4-space indented blocks
  InlineCode: 'code',
  FencedCode: 'code',
  CodeBlock: 'code',
  // -, *, + and 1. at the start of a list item
  ListMark: 'listMarker',
  // The whole > quote, marks and text
  Blockquote: 'quote',
};

export class MarkdownPlugin implements LanguagePlugin {
  getManifest(): PluginManifest {
    return manifest;
  }

  tokenize(text: string): Token[] {
    return tokenizeWithLezer(parser, TOKEN_TYPES, text);
  }

  validate(_text: string): DiagnosticError[] {
    return [];
  }
}
