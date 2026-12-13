import { assert, expect, test, vi } from 'vitest';
import { EditorDocument } from '../../../src/shared/models/EditorDocument';
import { TextBuffer } from '../../../src/shared/models/TextBuffer';
import editorReducer, {
  activeDocumentChanged,
  documentEdited,
  documentSaved,
  documentUndo,
  documentRedo,
  fileOpened,
  selectActiveDocument,
  selectDocuments,
} from '../../../src/shared/store/editorSlice';
import { createAppStore } from '../../../src/shared/store/store';
import { createFakeFileApi } from '../../helpers/fakeFileApi';

const firstFile = {
  filePath: '/first/notes.txt',
  fileName: 'notes.txt',
  encoding: 'utf-8',
  text: 'first',
};
const secondFile = {
  ...firstFile,
  filePath: '/second/notes.txt',
  text: 'second',
};

test('reopening a file activates its existing document without losing unsaved edits', () => {
  const store = createAppStore(createFakeFileApi());
  store.dispatch(fileOpened(firstFile));
  const [first] = store.getState().editor.documents;
  store.dispatch(
    documentEdited({ documentId: first.documentId, text: 'unsaved edits' }),
  );
  store.dispatch(fileOpened(secondFile));
  const { documents, activeDocumentId } = store.getState().editor;
  expect(activeDocumentId).toBe(documents[1].documentId);

  store.dispatch(fileOpened({ ...firstFile, text: 'updated on disk' }));

  const state = store.getState();
  expect(state.editor.activeDocumentId).toBe(first.documentId);
  expect(state.editor.documents).toBe(documents);
  expect(state.editor.documents).toHaveLength(2);
  expect(selectActiveDocument(state)?.textBuffer.getText()).toBe(
    'unsaved edits',
  );
  expect(selectActiveDocument(state)).toMatchObject({
    isDirty: true,
    revision: 1,
  });
});

test('editing changes only the requested document and preserves previous snapshots', () => {
  const store = createAppStore(createFakeFileApi());
  store.dispatch(fileOpened(firstFile));
  store.dispatch(fileOpened(secondFile));
  const snapshot = store.getState();
  const [first, second] = snapshot.editor.documents;

  store.dispatch(
    documentEdited({ documentId: first.documentId, text: 'updated\r\ntext' }),
  );

  const state = store.getState();
  const edited = state.editor.documents[0];
  expect(edited).toBeInstanceOf(EditorDocument);
  expect(edited.textBuffer).toBeInstanceOf(TextBuffer);
  expect(edited.textBuffer.getText()).toBe('updated\ntext');
  expect(edited.textBuffer.getLine(1)).toBe('text');
  expect(edited.isDirty).toBe(true);
  expect(edited.revision).toBe(1);
  expect(first.textBuffer.getText()).toBe('first');
  expect(first.isDirty).toBe(false);
  expect(first.revision).toBe(0);
  expect(state.editor.documents[1]).toBe(second);
  expect(state.editor.activeDocumentId).toBe(second.documentId);

  store.dispatch(
    documentEdited({ documentId: first.documentId, text: 'first' }),
  );
  expect(store.getState().editor.documents[0].revision).toBe(2);
});

test('actions targeting missing documents leave state unchanged', () => {
  const store = createAppStore(createFakeFileApi());
  store.dispatch(fileOpened(firstFile));
  const snapshot = store.getState();

  store.dispatch(documentEdited({ documentId: 'missing', text: 'text' }));
  store.dispatch(activeDocumentChanged('missing'));
  store.dispatch(documentUndo('missing'));
  store.dispatch(documentRedo('missing'));

  expect(store.getState()).toBe(snapshot);
});

test('plain file-open actions replay with stable identities and real class instances', () => {
  const originalAction = fileOpened(firstFile);
  const action = JSON.parse(JSON.stringify(originalAction));
  expect(action).toEqual(originalAction);
  expect(Object.getPrototypeOf(action.payload)).toBe(Object.prototype);

  const first = editorReducer(undefined, action);
  const replayed = editorReducer(undefined, action);

  expect(replayed).toEqual(first);
  const document = selectActiveDocument({ editor: replayed });
  assert(document);
  expect(document).toBeInstanceOf(EditorDocument);
  expect(document.textBuffer).toBeInstanceOf(TextBuffer);
  expect(document.textBuffer.getText()).toBe('first');
});

test('selectors return the document instances stored in Redux', () => {
  const store = createAppStore(createFakeFileApi());
  expect(selectDocuments(store.getState())).toEqual([]);
  expect(selectActiveDocument(store.getState())).toBeUndefined();

  store.dispatch(fileOpened({ ...firstFile, text: 'first\nsecond' }));
  const state = store.getState();
  const [document] = selectDocuments(state);

  expect(document).toBe(state.editor.documents[0]);
  expect(document).toBeInstanceOf(EditorDocument);
  expect(document.textBuffer).toBeInstanceOf(TextBuffer);
  expect(document.textBuffer.getLine(1)).toBe('second');
  expect(selectActiveDocument(state)).toBe(document);
  expect(selectDocuments(state)).toBe(state.editor.documents);
});

test('unchanged documents stay stable and updated documents retain methods', () => {
  const store = createAppStore(createFakeFileApi());
  store.dispatch(fileOpened(firstFile));
  store.dispatch(fileOpened(secondFile));
  const documents = selectDocuments(store.getState());
  const [first, second] = documents;
  expect(selectActiveDocument(store.getState())).toBe(second);

  store.dispatch(activeDocumentChanged(first.documentId));
  expect(selectDocuments(store.getState())).toBe(documents);
  expect(selectActiveDocument(store.getState())).toBe(first);

  store.dispatch(
    documentEdited({ documentId: second.documentId, text: 'changed' }),
  );
  expect(selectActiveDocument(store.getState())).toBe(first);
  const updatedDocuments = selectDocuments(store.getState());
  expect(updatedDocuments[0]).toBe(first);
  expect(updatedDocuments[1]).not.toBe(second);
  expect(updatedDocuments[1].textBuffer.getText()).toBe('changed');
  expect(second.textBuffer.getText()).toBe('second');

  store.dispatch(
    documentEdited({ documentId: first.documentId, text: 'edited\nline' }),
  );
  const edited = selectActiveDocument(store.getState());
  assert(edited);
  expect(edited).toBeInstanceOf(EditorDocument);
  expect(edited.textBuffer).toBeInstanceOf(TextBuffer);
  expect(edited).not.toBe(first);
  expect(edited.textBuffer.getLine(1)).toBe('line');
  expect(edited.isDirty).toBe(true);
  expect(edited.revision).toBe(1);
  expect(first.textBuffer.getText()).toBe('first');
  expect(first.isDirty).toBe(false);
});

test('stored documents and buffers reject direct mutation outside reducers', () => {
  const store = createAppStore(createFakeFileApi());
  store.dispatch(fileOpened(firstFile));
  const document = selectActiveDocument(store.getState());
  assert(document);

  expect(() => document.edit('outside reducer')).toThrow(TypeError);
  expect(() => document.textBuffer.setText('outside reducer')).toThrow(
    TypeError,
  );
  expect(document.textBuffer.getText()).toBe('first');
  expect(document.revision).toBe(0);
});

test('middleware accepts domain classes and still flags unsupported values', () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    const store = createAppStore(createFakeFileApi());
    store.dispatch(fileOpened(firstFile));
    const documentId = store.getState().editor.activeDocumentId!;
    store.dispatch(documentEdited({ documentId, text: 'edited' }));
    store.dispatch(documentUndo(documentId));
    store.dispatch(documentRedo(documentId));
    expect(error).not.toHaveBeenCalled();

    store.dispatch({ type: 'test/nonserializable', payload: new Date(0) });
    expect(error).toHaveBeenCalledTimes(1);
    expect(error.mock.calls[0][0]).toContain('non-serializable');
    expect(error.mock.calls[0][0]).toContain('payload');
    expect(error.mock.calls[0][1]).toBeInstanceOf(Date);
  } finally {
    error.mockRestore();
  }
});

test('saving the latest revision clears the dirty flag', () => {
  const store = createAppStore(createFakeFileApi());
  store.dispatch(fileOpened(firstFile));
  const { documentId } = store.getState().editor.documents[0];
  store.dispatch(documentEdited({ documentId, text: 'edited' }));

  store.dispatch(documentSaved({ documentId, revision: 1 }));

  expect(selectActiveDocument(store.getState())).toMatchObject({
    isDirty: false,
    revision: 1,
    filePath: '/first/notes.txt',
    fileName: 'notes.txt',
  });
});

test('saving an older revision keeps the document dirty but updates its path', () => {
  const store = createAppStore(createFakeFileApi());
  store.dispatch(fileOpened(firstFile));
  const { documentId } = store.getState().editor.documents[0];
  store.dispatch(documentEdited({ documentId, text: 'saved text' }));
  store.dispatch(documentEdited({ documentId, text: 'typed during save' }));

  store.dispatch(
    documentSaved({
      documentId,
      revision: 1,
      filePath: '/moved/renamed.txt',
      fileName: 'renamed.txt',
    }),
  );

  const document = selectActiveDocument(store.getState());
  expect(document).toBeInstanceOf(EditorDocument);
  expect(document).toMatchObject({
    isDirty: true,
    revision: 2,
    filePath: '/moved/renamed.txt',
    fileName: 'renamed.txt',
  });
});

test('saving a missing document leaves state unchanged', () => {
  const store = createAppStore(createFakeFileApi());
  store.dispatch(fileOpened(firstFile));
  const snapshot = store.getState();

  store.dispatch(documentSaved({ documentId: 'missing', revision: 0 }));

  expect(store.getState()).toBe(snapshot);
});

test('documents keep independent undo history without mutating Redux snapshots', () => {
  const store = createAppStore(createFakeFileApi());
  store.dispatch(fileOpened(firstFile));
  store.dispatch(fileOpened(secondFile));
  const [first, second] = store.getState().editor.documents;
  store.dispatch(
    documentEdited({ documentId: first.documentId, text: 'first!' }),
  );
  store.dispatch(
    documentEdited({ documentId: second.documentId, text: 'second!' }),
  );
  const edited = store.getState();

  store.dispatch(documentUndo(first.documentId));

  const undone = store.getState();
  expect(undone.editor.documents[0].textBuffer.getText()).toBe('first');
  expect(undone.editor.documents[0]).toMatchObject({
    revision: 0,
    isDirty: false,
  });
  expect(undone.editor.documents[1]).toBe(edited.editor.documents[1]);
  expect(undone.editor.activeDocumentId).toBe(second.documentId);
  expect(edited.editor.documents[0].textBuffer.getText()).toBe('first!');

  store.dispatch(documentUndo(second.documentId));
  store.dispatch(documentRedo(first.documentId));

  const redone = store.getState();
  expect(redone.editor.documents[0].textBuffer.getText()).toBe('first!');
  expect(redone.editor.documents[1].textBuffer.getText()).toBe('second');
  expect(undone.editor.documents[0].textBuffer.getText()).toBe('first');
  expect(undone.editor.documents[1].textBuffer.getText()).toBe('second!');
});

test('undo and redo without available history preserve the Redux state', () => {
  const store = createAppStore(createFakeFileApi());
  store.dispatch(fileOpened(firstFile));
  const snapshot = store.getState();
  const documentId = snapshot.editor.activeDocumentId!;

  store.dispatch(documentUndo(documentId));
  store.dispatch(documentRedo(documentId));
  store.dispatch(documentEdited({ documentId, text: firstFile.text }));

  expect(store.getState()).toBe(snapshot);
});
