import { expect, test } from 'vitest';
import { EditorDocument } from '../../../src/shared/models/EditorDocument';

test('new document has default values', () => {
  const doc = new EditorDocument();
  expect(doc.filePath).toBe(null);
  expect(doc.languageId).toBe('plaintext');
  expect(doc.isDirty).toBe(false);
});

test('editing replaces text, marks the document dirty, and bumps revision', () => {
  const doc = new EditorDocument({ text: 'hello world\nfoo' });

  doc.edit('helloA\nB world\nfoo');
  expect(doc.textBuffer.getLine(1)).toBe('B world');
  expect(doc.revision).toBe(1);
  expect(doc.isDirty).toBe(true);

  doc.edit('hello world\nfoo');
  expect(doc.textBuffer.getText()).toBe('hello world\nfoo');
  expect(doc.revision).toBe(2);
});

test('marking a document saved clears dirty status without changing text or revision', () => {
  const doc = new EditorDocument();
  doc.edit('saved text');

  doc.markSaved();

  expect(doc.isDirty).toBe(false);
  expect(doc.textBuffer.getText()).toBe('saved text');
  expect(doc.revision).toBe(1);
});
