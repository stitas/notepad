import type { Tree } from '@lezer/common';
import type { DiagnosticError } from '../models/DiagnosticError';
import { offsetToPosition, splitByLine, type LineIndex } from './positions';

type DiagnosticRange = Pick<DiagnosticError, 'line' | 'startCol' | 'endCol'>;

// Where to underline a Lezer error node from `from` to `to`, on one line.
// Lezer often reports a missing token as a zero-width error before the next
// token, e.g. a missing comma before "b" in `{"a": 1 "b": 2}`. Then the
// token just before it is underlined, here `1`, and if there is none, the
// next character.
export const errorRange = (
  tree: Tree,
  text: string,
  index: LineIndex,
  from: number,
  to: number,
): DiagnosticRange => {
  const [first] = splitByLine(index, from, to);
  if (first) return first;

  let before = from;
  while (before > 0 && /\s/.test(text[before - 1])) before--;
  if (before === 0) {
    const { line, col } = offsetToPosition(index, from);
    return { line, startCol: col, endCol: col + 1 };
  }

  // The innermost node ending at `before`, e.g. the Number `1`. If that
  // is a node with children, the character is not in a token of its own.
  const node = tree.resolveInner(before, -1);
  const start = node.firstChild ? before - 1 : Math.min(node.from, before - 1);
  const ranges = splitByLine(index, start, before);
  return ranges[ranges.length - 1];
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
