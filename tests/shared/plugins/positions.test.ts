import { expect, test } from 'vitest';
import {
  indexLines,
  offsetToPosition,
  splitByLine,
} from '../../../src/shared/plugins/positions';

test('indexes lines for LF, CRLF and CR', () => {
  expect(indexLines('ab\ncd\nef')).toEqual({
    starts: [0, 3, 6],
    ends: [2, 5, 8],
  });
  expect(indexLines('ab\r\ncd\r\nef')).toEqual({
    starts: [0, 4, 8],
    ends: [2, 6, 10],
  });
  expect(indexLines('ab\rcd\ref')).toEqual({
    starts: [0, 3, 6],
    ends: [2, 5, 8],
  });
  expect(indexLines('')).toEqual({ starts: [0], ends: [0] });
});

test('converts offsets to line and column', () => {
  const index = indexLines('ab\r\ncd\n\nef');

  expect(offsetToPosition(index, 0)).toEqual({ line: 0, col: 0 });
  expect(offsetToPosition(index, 2)).toEqual({ line: 0, col: 2 });
  expect(offsetToPosition(index, 4)).toEqual({ line: 1, col: 0 });
  expect(offsetToPosition(index, 5)).toEqual({ line: 1, col: 1 });
  // Line 2 is empty, so line 3 starts right after it.
  expect(offsetToPosition(index, 7)).toEqual({ line: 2, col: 0 });
  expect(offsetToPosition(index, 8)).toEqual({ line: 3, col: 0 });
  // The end of the text is a valid position too.
  expect(offsetToPosition(index, 10)).toEqual({ line: 3, col: 2 });
});

test('a range on one line stays one range', () => {
  expect(splitByLine(indexLines('abcdef'), 1, 4)).toEqual([
    { line: 0, startCol: 1, endCol: 4 },
  ]);
});

test('splits a range over several lines, skipping empty parts', () => {
  // "/* a" on line 0, empty line 1, "b */" on line 2.
  const text = 'x /* a\r\n\r\nb */ y';
  expect(splitByLine(indexLines(text), 2, 14)).toEqual([
    { line: 0, startCol: 2, endCol: 6 },
    { line: 2, startCol: 0, endCol: 4 },
  ]);
});

test('a range ending right after a line break adds no empty range', () => {
  expect(splitByLine(indexLines('ab\ncd'), 0, 3)).toEqual([
    { line: 0, startCol: 0, endCol: 2 },
  ]);
});
