import type { EditRange } from './EditCommand';
import { indexLines, splitByLine } from '../plugins/positions';
import type { Token } from './Token';

/** Carries token colors across an edit until the tokenizer runs again. */
export function remapTokens(
  tokens: Token[],
  oldText: string,
  newText: string,
  { start, oldEnd, newEnd }: EditRange,
): Token[] {
  const shift = newEnd - oldEnd;
  const oldLines = indexLines(oldText);
  const newLines = indexLines(newText);
  const insertsLineBreak = /[\r\n]/.test(newText.slice(start, newEnd));
  const updatedTokens: Token[] = [];

  function addRange(token: Token, from: number, to: number) {
    if (from >= to) return;
    for (const range of splitByLine(newLines, from, to)) {
      updatedTokens.push({ ...range, tokenType: token.tokenType });
    }
  }

  for (const token of tokens) {
    const lineStart = oldLines.starts[token.line];
    const from = lineStart + token.startCol;
    const to = lineStart + token.endCol;

    if (to <= start) {
      updatedTokens.push(token);
    } else if (from >= oldEnd) {
      addRange(token, from + shift, to + shift);
    } else if (from < start && to > oldEnd && !insertsLineBreak) {
      // Typing inside an existing token keeps its color while parsing is pending.
      addRange(token, from, to + shift);
    } else {
      addRange(token, from, Math.min(to, start));
      addRange(token, Math.max(from, oldEnd) + shift, to + shift);
    }
  }

  return updatedTokens;
}
