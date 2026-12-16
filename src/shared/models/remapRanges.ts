import type { EditRange } from './EditCommand';
import { indexLines, splitByLine, type LineRange } from '../plugins/positions';

/**
 * Carries token colors and error underlines across an edit until the
 * plugin runs again.
 */
export function remapRanges<T extends LineRange>(
  items: T[],
  oldText: string,
  newText: string,
  { start, oldEnd, newEnd }: EditRange,
): T[] {
  const shift = newEnd - oldEnd;
  const oldLines = indexLines(oldText);
  const newLines = indexLines(newText);
  const insertsLineBreak = /[\r\n]/.test(newText.slice(start, newEnd));
  const updated: T[] = [];

  function addRange(item: T, from: number, to: number) {
    if (from >= to) return;
    for (const range of splitByLine(newLines, from, to)) {
      updated.push({ ...item, ...range });
    }
  }

  for (const item of items) {
    const lineStart = oldLines.starts[item.line];
    if (lineStart === undefined) continue;
    const from = lineStart + item.startCol;
    const to = lineStart + item.endCol;

    if (to <= start) {
      updated.push(item);
    } else if (from >= oldEnd) {
      addRange(item, from + shift, to + shift);
    } else if (from < start && to > oldEnd && !insertsLineBreak) {
      // Typing inside a range keeps it whole while parsing is pending.
      addRange(item, from, to + shift);
    } else {
      addRange(item, from, Math.min(to, start));
      addRange(item, Math.max(from, oldEnd) + shift, to + shift);
    }
  }

  return updated;
}
