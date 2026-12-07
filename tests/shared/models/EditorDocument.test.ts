import { expect, test } from 'vitest';
import { EditorDocument } from '../../../src/shared/models/EditorDocument';

test('new document has default values', () => {
  const doc = new EditorDocument();
  expect(doc.filePath).toBe(null);
  expect(doc.languageId).toBe('plaintext');
  expect(doc.isDirty).toBe(false);
});

test('insert and delete work across lines and bump revision', () => {
  const doc = new EditorDocument({ text: 'hello world\nfoo' });

  doc.insert({ line: 0, column: 5 }, 'A\nB');
  expect(doc.textBuffer.getText()).toBe('helloA\nB world\nfoo');

  doc.delete({ line: 0, column: 5 }, { line: 1, column: 1 });
  expect(doc.textBuffer.getText()).toBe('hello world\nfoo');

  expect(doc.revision).toBe(2);
  expect(doc.isDirty).toBe(true);
});
