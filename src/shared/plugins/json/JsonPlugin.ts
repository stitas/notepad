import type { DiagnosticError } from '../../models/DiagnosticError';
import type { Token } from '../../models/Token';
import type { LanguagePlugin, PluginManifest } from '../LanguagePlugin';
import manifest from './manifest.json';

const PUNCTUATION = new Set(['{', '}', '[', ']', ':', ',']);
const LITERALS = new Map([
  ['true', 'boolean'],
  ['false', 'boolean'],
  ['null', 'null'],
]);

// Sticky (`y`) regexes match only at `lastIndex`, not anywhere after it.
const NUMBER = /-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
const WORD = /[A-Za-z_$][\w$]*/y;

// Returns the column just past a match of `regex` starting at `col`, or
// undefined if it does not match there.
const matchAt = (
  regex: RegExp,
  lineText: string,
  col: number,
): number | undefined => {
  regex.lastIndex = col;
  return regex.exec(lineText) ? regex.lastIndex : undefined;
};

// Columns are 0-based; endCol is one past the last character.
// colorCode stays empty: ThemeColorMapper (#17) picks the color.
const token = (
  line: number,
  startCol: number,
  endCol: number,
  tokenType: string,
): Token => ({
  line,
  startCol,
  endCol,
  tokenType,
  colorCode: '',
});

// `start` is the first character inside the string. Returns the column just
// past the closing quote, or the line length if the string is not closed on
// this line.
const scanString = (
  lineText: string,
  start: number,
): { end: number; closed: boolean } => {
  let col = start;
  while (col < lineText.length) {
    const char = lineText[col];
    if (char === '"') return { end: col + 1, closed: true };
    // A backslash escapes the next character, so `\"` does not end the string.
    col += char === '\\' ? 2 : 1;
  }
  return { end: lineText.length, closed: false };
};

const NON_WHITESPACE = /\S/g;

// The first non-whitespace character at or after (line, col), looking across
// lines, so `"key"\n: 1` is still found to be a key.
const nextNonWhitespace = (
  lines: string[],
  line: number,
  col: number,
): string | undefined => {
  for (let current = line; current < lines.length; current++) {
    // lastIndex instead of slice(): no copy of the rest of a long line.
    NON_WHITESPACE.lastIndex = current === line ? col : 0;
    const match = NON_WHITESPACE.exec(lines[current]);
    if (match) return match[0];
  }
  return undefined;
};

// Bundled plugin that colors .json files (spec NP-03, NP-04).
export class JsonPlugin implements LanguagePlugin {
  getManifest(): PluginManifest {
    return manifest;
  }

  tokenize(text: string): Token[] {
    const tokens: Token[] = [];
    const lines = text.split(/\r\n|\r|\n/);
    // True while an unclosed string from an earlier line continues.
    let inString = false;

    for (let line = 0; line < lines.length; line++) {
      const lineText = lines[line];
      let col = 0;
      if (inString) {
        // One token per line, so every token stays on a single line.
        const { end, closed } = scanString(lineText, 0);
        if (end > 0) tokens.push(token(line, 0, end, 'string'));
        inString = !closed;
        col = end;
      }
      while (col < lineText.length) {
        const char = lineText[col];
        if (char === '"') {
          const { end, closed } = scanString(lineText, col + 1);
          const isKey = closed && nextNonWhitespace(lines, line, end) === ':';
          tokens.push(token(line, col, end, isKey ? 'key' : 'string'));
          inString = !closed;
          col = end;
          continue;
        }
        const numberEnd = matchAt(NUMBER, lineText, col);
        if (numberEnd !== undefined) {
          tokens.push(token(line, col, numberEnd, 'number'));
          col = numberEnd;
          continue;
        }
        const wordEnd = matchAt(WORD, lineText, col);
        if (wordEnd !== undefined) {
          // Only exact literals count: `nullx` or `True` gets no token.
          const tokenType = LITERALS.get(lineText.slice(col, wordEnd));
          if (tokenType) tokens.push(token(line, col, wordEnd, tokenType));
          col = wordEnd;
          continue;
        }
        if (PUNCTUATION.has(char)) {
          tokens.push(token(line, col, col + 1, 'punctuation'));
        }
        // Whitespace and characters not handled yet are skipped.
        col++;
      }
    }

    return tokens;
  }

  // Validation comes with #23.
  validate(_text: string): DiagnosticError[] {
    return [];
  }
}
