import type { DiagnosticError } from '../models/DiagnosticError';
import { offsetToPosition, splitByLine, type LineIndex } from './positions';

type DiagnosticRange = Pick<DiagnosticError, 'line' | 'startCol' | 'endCol'>;

// Where to underline an error from offset `from` to `to`, on one line.
// Parsers often report a missing token as an empty range at the next token,
// e.g. a missing comma before "b" in `{"a": 1 "b": 2}`. Then the character
// just before it is underlined, here `1`, and if there is none, the next one.
export const errorRange = (
  text: string,
  index: LineIndex,
  from: number,
  to: number,
): DiagnosticRange => {
  const [first] = splitByLine(index, from, to);
  if (first) return first;

  let before = from;
  while (before > 0 && /\s/.test(text[before - 1])) before--;
  const { line, col } = offsetToPosition(index, before > 0 ? before - 1 : from);
  return { line, startCol: col, endCol: col + 1 };
};

// Keeps the first error of each line, sorted by position, so one mistake
// that confuses the parser doesn't underline the rest of the line too.
export const firstErrorPerLine = (
  errors: DiagnosticError[],
): DiagnosticError[] => {
  const sorted = [...errors].sort(
    (a, b) => a.line - b.line || a.startCol - b.startCol,
  );
  return sorted.filter(
    (error, i) => i === 0 || sorted[i - 1].line !== error.line,
  );
};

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

// The word in `words` that `word` is most likely a typo of. At most 2 edits,
// and fewer than the word's length, so `x` is not taken for `do`.
export const closestWord = (
  word: string,
  words: readonly string[],
): string | undefined => {
  let best: string | undefined;
  let bestDistance = Math.min(2, word.length - 1);
  for (const candidate of words) {
    const distance = levenshtein(word, candidate);
    if (distance <= bestDistance && (!best || distance < bestDistance)) {
      best = candidate;
      bestDistance = distance;
    }
  }
  return best;
};
