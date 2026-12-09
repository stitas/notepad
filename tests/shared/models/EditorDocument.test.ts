import { produce } from 'immer';
import { expect, test } from 'vitest';
import { EditorDocument } from '../../../src/shared/models/EditorDocument';
import { TextBuffer } from '../../../src/shared/models/TextBuffer';

test('new documents have defaults and their own text buffers', () => {
  const first = new EditorDocument();
  const second = new EditorDocument();

  expect(first).toMatchObject({
    documentId: expect.any(String),
    filePath: null,
    fileName: 'Untitled',
    languageId: 'plaintext',
    encoding: 'utf-8',
    isDirty: false,
    revision: 0,
    errors: [],
    tokens: [],
  });
  expect(first.textBuffer).toBeInstanceOf(TextBuffer);
  expect(first.textBuffer.getText()).toBe('');
  expect(first.documentId).not.toBe(second.documentId);
  expect(first.errors).not.toBe(second.errors);
  expect(first.tokens).not.toBe(second.tokens);
  expect(first.textBuffer).not.toBe(second.textBuffer);
});

test('document creation preserves metadata and exposes normalized buffer text', () => {
  const doc = new EditorDocument({
    documentId: 'existing-id',
    filePath: '/notes.txt',
    fileName: 'notes.txt',
    languageId: 'text',
    encoding: 'utf-16',
    text: 'first\r\nsecond\n',
  });

  expect(doc).toMatchObject({
    documentId: 'existing-id',
    filePath: '/notes.txt',
    fileName: 'notes.txt',
    languageId: 'text',
    encoding: 'utf-16',
  });
  expect(doc.textBuffer.getText()).toBe('first\nsecond\n');
  expect(doc.textBuffer.getLine(1)).toBe('second');
});

test('Immer tracks document methods and nested buffer changes without mutating the original', () => {
  const original = new EditorDocument({ text: 'original\nline' });

  const edited = produce(original, (draft) => {
    draft.edit('edited\r\ntext');
  });

  expect(edited).toBeInstanceOf(EditorDocument);
  expect(edited.textBuffer).toBeInstanceOf(TextBuffer);
  expect(edited.textBuffer).not.toBe(original.textBuffer);
  expect(edited.textBuffer.getText()).toBe('edited\ntext');
  expect(edited.textBuffer.getLine(1)).toBe('text');
  expect(edited.documentId).toBe(original.documentId);
  expect(edited.isDirty).toBe(true);
  expect(edited.revision).toBe(1);
  expect(original.textBuffer.getText()).toBe('original\nline');
  expect(original.isDirty).toBe(false);
  expect(original.revision).toBe(0);
});
