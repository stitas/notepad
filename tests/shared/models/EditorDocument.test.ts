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

test('undo and redo update the text, revision, and dirty flag after saving', () => {
  const doc = new EditorDocument({ text: 'hello' });
  doc.edit('hello!');
  doc.markSaved(doc.revision);
  expect(doc.isDirty).toBe(false);

  doc.undo();
  expect(doc.textBuffer.getText()).toBe('hello');
  expect(doc).toMatchObject({ revision: 0, isDirty: true });

  doc.markSaved(doc.revision);
  doc.redo();
  expect(doc.textBuffer.getText()).toBe('hello!');
  expect(doc).toMatchObject({ revision: 1, isDirty: true });

  doc.markSaved(0);
  expect(doc.isDirty).toBe(true);
});

test('undo and redo select the text they changed, and edits clear it', () => {
  const doc = new EditorDocument({ text: 'first\nthird' });
  doc.edit('first\nsecond\nthird');
  expect(doc.selection).toBeNull();

  doc.undo();
  expect(doc.selection).toEqual({ start: 6, end: 6 });
  doc.redo();
  expect(doc.selection).toEqual({ start: 6, end: 13 });

  doc.edit('first\nsecond\nthird!');
  expect(doc.selection).toBeNull();
});

test('empty history and unchanged edits do not mark a document dirty', () => {
  const doc = new EditorDocument({ text: 'hello' });

  doc.undo();
  doc.redo();
  doc.edit('hello');

  expect(doc.textBuffer.getText()).toBe('hello');
  expect(doc).toMatchObject({ revision: 0, isDirty: false });
});

test('an unchanged edit after undo preserves redo history', () => {
  const doc = new EditorDocument({ text: 'hello' });
  doc.edit('hello!');
  doc.undo();
  doc.edit('hello');
  expect(doc.revision).toBe(0);

  doc.redo();

  expect(doc.textBuffer.getText()).toBe('hello!');
  expect(doc.revision).toBe(1);
});

test('undo and redo preserve normalized text from a CRLF document', () => {
  const doc = new EditorDocument({ text: 'first\r\nlast' });
  expect(doc.textBuffer.getText()).toBe('first\nlast');

  // Textarea edits use LF even when the file was opened with CRLF.
  doc.edit('first\nlast!');
  expect(doc.textBuffer.getText()).toBe('first\nlast!');
  doc.undo();
  expect(doc.textBuffer.getText()).toBe('first\nlast');
  doc.redo();
  expect(doc.textBuffer.getText()).toBe('first\nlast!');
});

test('unchanged normalized text from a CRLF document preserves redo history', () => {
  const doc = new EditorDocument({ text: 'first\r\nlast' });
  const normalizedText = doc.textBuffer.getText();
  expect(normalizedText).toBe('first\nlast');
  doc.edit(normalizedText);
  expect(doc).toMatchObject({ revision: 0, isDirty: false });

  doc.edit('first\nlast!');
  doc.undo();
  doc.edit(normalizedText);
  expect(doc.revision).toBe(0);

  doc.redo();
  expect(doc.textBuffer.getText()).toBe('first\nlast!');
  expect(doc.revision).toBe(1);
});

test('edits move error underlines along with the text', () => {
  const document = new EditorDocument({ text: 'a = varr' });
  const error = {
    line: 0,
    startCol: 4,
    endCol: 8,
    message: 'Unknown',
    suggestion: '',
    severity: 'error',
    errorType: 'syntax',
  } as const;
  document.errors = [error];

  document.edit('abc = varr');

  expect(document.errors).toEqual([{ ...error, startCol: 6, endCol: 10 }]);
});

test('file text uses the document line ending and BOM', () => {
  expect(new EditorDocument({ text: 'a\nb' }).getFileText()).toBe('a\nb');
  expect(
    new EditorDocument({
      text: 'a\nb',
      lineEnding: 'crlf',
      hasBom: true,
    }).getFileText(),
  ).toBe('\uFEFFa\r\nb');
});
