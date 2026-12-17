import { expect, test } from 'vitest';
import { TextBuffer } from '../../../src/shared/models/TextBuffer';

test('buffers normalize line endings and preserve empty trailing lines', () => {
  const buffer = new TextBuffer('first\r\nsecond\n');

  expect(buffer.getText()).toBe('first\nsecond\n');
  expect(buffer.getLine(0)).toBe('first');
  expect(buffer.getLine(1)).toBe('second');
  expect(buffer.getLine(2)).toBe('');
  expect(() => buffer.getLine(-1)).toThrow(RangeError);
  expect(() => buffer.getLine(3)).toThrow(RangeError);
});

test('empty buffers contain one empty line', () => {
  const buffer = new TextBuffer();

  expect(buffer.getText()).toBe('');
  expect(buffer.getLine(0)).toBe('');
});
