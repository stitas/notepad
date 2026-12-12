import { expect, test } from 'vitest';
import { UndoManager } from '../../../src/shared/models/UndoManager';

test('empty undo and redo stacks leave no change to apply', () => {
  const manager = new UndoManager();

  expect(manager.undo('unchanged')).toBeUndefined();
  expect(manager.redo('unchanged')).toBeUndefined();
});

test.each([
  { name: 'insertion at the start', before: 'world', after: 'hello world' },
  { name: 'insertion after unchanged text', before: 'hello', after: 'hello!' },
  { name: 'deletion at the start', before: 'hello world', after: 'world' },
  { name: 'deletion at the end', before: 'hello world', after: 'hello' },
  { name: 'repeated text insertion', before: 'aaaa', after: 'aaaaaa' },
  { name: 'repeated text deletion', before: 'aaaaaa', after: 'aaaa' },
  {
    name: 'deletion in the middle',
    before: 'hello brave world',
    after: 'hello world',
  },
  { name: 'replacement', before: 'the cat sleeps', after: 'the dog sleeps' },
  {
    name: 'longer replacement',
    before: 'a cat sleeps',
    after: 'a kitten sleeps',
  },
  {
    name: 'shorter replacement',
    before: 'a kitten sleeps',
    after: 'a cat sleeps',
  },
  {
    name: 'several disjoint diffs',
    before: 'one\nmiddle\nthree',
    after: 'ONE!\nmiddle\nTHREE!',
  },
  {
    name: 'emoji and UTF-16 offsets',
    before: '😀 cat\nlast',
    after: '😀 kitten\nlast!',
  },
  { name: 'emoji sharing a surrogate', before: 'a😀b', after: 'a😁b' },
  { name: 'empty document insertion', before: '', after: 'hello\nworld' },
  { name: 'whole document deletion', before: 'hello\nworld', after: '' },
])('$name is one complete undo/redo step', ({ before, after }) => {
  const manager = new UndoManager();
  manager.record(before, after);

  expect(manager.undo(after)).toBe(before);
  expect(manager.undo(before)).toBeUndefined();
  expect(manager.redo(before)).toBe(after);
  expect(manager.redo(after)).toBeUndefined();
  expect(manager.undo(after)).toBe(before);
});

test('pasting over a large selection is one undo/redo step', () => {
  const manager = new UndoManager();
  const prefix = 'before\n'.repeat(10_000);
  const suffix = '\nafter'.repeat(10_000);
  const before = prefix + 'selected text\n'.repeat(10_000) + suffix;
  const after = prefix + 'pasted text\n'.repeat(20_000) + suffix;

  manager.record(before, after);

  expect(manager.undo(after)).toBe(before);
  expect(manager.undo(before)).toBeUndefined();
  expect(manager.redo(before)).toBe(after);
  expect(manager.redo(after)).toBeUndefined();
});

test('unchanged text creates no undo step and preserves redo history', () => {
  const manager = new UndoManager();
  manager.record('', '');
  expect(manager.undo('')).toBeUndefined();

  manager.record('before', 'after');
  expect(manager.undo('after')).toBe('before');
  manager.record('before', 'before');

  expect(manager.undo('before')).toBeUndefined();
  expect(manager.redo('before')).toBe('after');
});

test('multiple changes undo in reverse order and redo in original order', () => {
  const manager = new UndoManager();
  manager.record('', 'a');
  manager.record('a', 'ab');
  manager.record('ab', 'abc');

  expect(manager.undo('abc')).toBe('ab');
  expect(manager.undo('ab')).toBe('a');
  expect(manager.undo('a')).toBe('');
  expect(manager.undo('')).toBeUndefined();
  expect(manager.redo('')).toBe('a');
  expect(manager.redo('a')).toBe('ab');
  expect(manager.redo('ab')).toBe('abc');
  expect(manager.redo('abc')).toBeUndefined();
});

test('recording a new edit discards redo history and preserves earlier edits', () => {
  const manager = new UndoManager();
  manager.record('', 'a');
  manager.record('a', 'ab');
  expect(manager.undo('ab')).toBe('a');

  manager.record('a', 'ac');

  expect(manager.redo('ac')).toBeUndefined();
  expect(manager.undo('ac')).toBe('a');
  expect(manager.undo('a')).toBe('');
});
