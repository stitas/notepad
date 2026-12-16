import type { DiagnosticError } from '../models/DiagnosticError';
import {
  indexLines,
  offsetToPosition,
  splitByLine,
  type LineIndex,
} from './positions';

type DiagnosticRange = Pick<DiagnosticError, 'line' | 'startCol' | 'endCol'>;

// Where to underline an error from offset `from` to `to`, on one line.
// Parsers often report a missing token as an empty range at the next token,
// e.g. a missing comma before "b" in `{"a": 1 "b": 2}`. Then the character
// just before it is underlined, here `1`, and if there is none, the next one.
const errorRange = (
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
const firstErrorPerLine = (errors: DiagnosticError[]): DiagnosticError[] => {
  const sorted = [...errors].sort(
    (a, b) => a.line - b.line || a.startCol - b.startCol,
  );
  return sorted.filter(
    (error, i) => i === 0 || sorted[i - 1].line !== error.line,
  );
};

// An error as a plugin finds it: what is wrong and where, as offsets.
// `from === to` marks a gap, e.g. a missing comma.
export type Problem = Pick<
  DiagnosticError,
  'message' | 'suggestion' | 'errorType'
> & { from: number; to: number };

// Turns a plugin's problems into the errors the editor shows: one line and
// column range each, and only the first of each line.
export const toDiagnostics = (
  text: string,
  problems: Problem[],
): DiagnosticError[] => {
  const index = indexLines(text);
  return firstErrorPerLine(
    problems.map(({ from, to, ...problem }) => ({
      ...errorRange(text, index, from, to),
      ...problem,
      severity: 'error',
    })),
  );
};
