import { expect, test } from 'vitest';
import { EditCommand } from '../../../src/shared/models/EditCommand';

test.each([
  {
    name: 'insertion at the start',
    text: 'world',
    position: 0,
    oldText: '',
    newText: 'hello ',
    expected: 'hello world',
  },
  {
    name: 'insertion in the middle',
    text: 'hello world',
    position: 5,
    oldText: '',
    newText: ',',
    expected: 'hello, world',
  },
  {
    name: 'insertion at the end',
    text: 'hello',
    position: 5,
    oldText: '',
    newText: '!',
    expected: 'hello!',
  },
  {
    name: 'deletion',
    text: 'hello world',
    position: 5,
    oldText: ' world',
    newText: '',
    expected: 'hello',
  },
  {
    name: 'longer replacement',
    text: 'a cat sleeps',
    position: 2,
    oldText: 'cat',
    newText: 'kitten',
    expected: 'a kitten sleeps',
  },
  {
    name: 'shorter replacement',
    text: 'a kitten sleeps',
    position: 2,
    oldText: 'kitten',
    newText: 'cat',
    expected: 'a cat sleeps',
  },
  {
    name: 'whole document deletion',
    text: 'hello\nworld',
    position: 0,
    oldText: 'hello\nworld',
    newText: '',
    expected: '',
  },
  {
    name: 'UTF-16 offsets after an emoji',
    text: '😀 cat',
    position: 3,
    oldText: 'cat',
    newText: '🐈',
    expected: '😀 🐈',
  },
])(
  '$name can be applied and reverted repeatedly',
  ({ text, position, oldText, newText, expected }) => {
    const command = new EditCommand(position, oldText, newText);

    expect(command.apply(text)).toBe(expected);
    expect(command.revert(expected)).toBe(text);
    expect(command.apply(text)).toBe(expected);
    expect(command.revert(expected)).toBe(text);
  },
);
