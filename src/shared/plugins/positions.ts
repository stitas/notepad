// Parsers like Lezer report character offsets; Token needs line and column.

// Where each line starts and ends (before its line break), as offsets.
export type LineIndex = { starts: number[]; ends: number[] };

// Handles LF, CRLF and CR line endings.
export const indexLines = (text: string): LineIndex => {
  const starts = [0];
  const ends: number[] = [];
  for (const match of text.matchAll(/\r\n|\r|\n/g)) {
    ends.push(match.index);
    starts.push(match.index + match[0].length);
  }
  ends.push(text.length);
  return { starts, ends };
};

// Converts an offset to a 0-based line and column. Binary search, because
// tokenize runs on every edit.
export const offsetToPosition = (
  { starts }: LineIndex,
  offset: number,
): { line: number; col: number } => {
  let low = 0;
  let high = starts.length - 1;
  // Find the last line that starts at or before `offset`.
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (starts[mid] <= offset) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }
  return { line: low, col: offset - starts[low] };
};

export type LineRange = { line: number; startCol: number; endCol: number };

// Splits the offsets [from, to) into one range per line, because a Token
// covers a single line. Empty ranges are left out.
export const splitByLine = (
  index: LineIndex,
  from: number,
  to: number,
): LineRange[] => {
  const start = offsetToPosition(index, from);
  const end = offsetToPosition(index, to);
  const ranges: LineRange[] = [];

  for (let line = start.line; line <= end.line; line++) {
    const startCol = line === start.line ? start.col : 0;
    const endCol =
      line === end.line ? end.col : index.ends[line] - index.starts[line];
    if (endCol > startCol) ranges.push({ line, startCol, endCol });
  }
  return ranges;
};
