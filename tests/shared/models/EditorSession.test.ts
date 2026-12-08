import { expect, test, vi } from 'vitest';
import { EditorSession } from '../../../src/shared/models/EditorSession';

test('reopening a file activates its existing document without losing unsaved edits', () => {
  const session = new EditorSession();
  const file = {
    filePath: '/first/notes.txt',
    fileName: 'notes.txt',
    encoding: 'utf-8',
    text: 'first',
  };
  session.open(file);
  const [first] = session.getSnapshot().documents;
  session.edit(first.documentId, 'unsaved edits');

  session.open({
    filePath: '/second/notes.txt',
    fileName: 'notes.txt',
    encoding: 'utf-8',
    text: 'second',
  });
  const { documents, activeDocumentId } = session.getSnapshot();
  expect(activeDocumentId).toBe(documents[1].documentId);
  const listener = vi.fn();
  session.subscribe(listener);

  session.open({ ...file, text: 'updated on disk' });

  expect(session.getSnapshot().activeDocumentId).toBe(first.documentId);
  expect(session.getSnapshot().documents).toBe(documents);
  expect(session.getSnapshot().documents).toHaveLength(2);
  expect(session.getSnapshot().documents[0]).toBe(first);
  expect(first.textBuffer.getText()).toBe('unsaved edits');
  expect(first.isDirty).toBe(true);
  expect(first.revision).toBe(1);
  expect(listener).toHaveBeenCalledTimes(1);
});

test('editing targets the requested document and notifies session subscribers', () => {
  const session = new EditorSession();
  session.open({
    filePath: '/first.txt',
    fileName: 'first.txt',
    encoding: 'utf-8',
    text: 'first',
  });
  session.open({
    filePath: '/second.txt',
    fileName: 'second.txt',
    encoding: 'utf-8',
    text: 'second',
  });
  const snapshot = session.getSnapshot();
  const [first, second] = snapshot.documents;
  const listener = vi.fn(() => {
    expect(session.getSnapshot().documents[0].textBuffer.getText()).toBe(
      'updated\ntext',
    );
  });
  const unsubscribe = session.subscribe(listener);

  session.edit(first.documentId, 'updated\ntext');

  expect(first.textBuffer.getLine(1)).toBe('text');
  expect(first.isDirty).toBe(true);
  expect(first.revision).toBe(1);
  expect(second.textBuffer.getText()).toBe('second');
  expect(second.revision).toBe(0);
  expect(session.getSnapshot().activeDocumentId).toBe(second.documentId);
  expect(session.getSnapshot()).not.toBe(snapshot);
  expect(session.getSnapshot().documents).not.toBe(snapshot.documents);
  expect(listener).toHaveBeenCalledTimes(1);

  unsubscribe();
  session.edit(first.documentId, 'another edit');
  expect(listener).toHaveBeenCalledTimes(1);
});

test('editing a missing document leaves the session unchanged', () => {
  const session = new EditorSession();
  const snapshot = session.getSnapshot();
  const listener = vi.fn();
  session.subscribe(listener);

  expect(() => session.edit('missing', 'text')).not.toThrow();
  expect(session.getSnapshot()).toBe(snapshot);
  expect(listener).not.toHaveBeenCalled();
});
