import { assert, expect, test, vi } from 'vitest';
import type { OpenedFilePayload } from '../../../src/shared/ipc/files';
import { EditorDocument } from '../../../src/shared/models/EditorDocument';
import { TextBuffer } from '../../../src/shared/models/TextBuffer';
import editorReducer, {
  activeDocumentChanged,
  documentEdited,
  documentSaved,
  documentUndo,
  documentRedo,
  documentMoved,
  documentClosed,
  documentCreated,
  fileOpened,
  selectActiveDocument,
  selectDocuments,
} from '../../../src/shared/store/editor/editorSlice';
import { createAppStore } from '../../../src/shared/store/store';
import { createFakeFileApi } from '../../helpers/fakeFileApi';

const firstFile: OpenedFilePayload = {
  filePath: '/first/notes.txt',
  fileName: 'notes.txt',
  encoding: 'utf-8',
  lineEnding: 'lf',
  hasBom: false,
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

test('a new document is empty, clean, active and has no path', () => {
  const store = createAppStore(createFakeFileApi());
  store.dispatch(fileOpened(firstFile));

  store.dispatch(documentCreated());

  const state = store.getState();
  const document = selectActiveDocument(state);
  expect(selectDocuments(state)).toHaveLength(2);
  expect(document).toBe(selectDocuments(state)[1]);
  expect(document).toMatchObject({
    filePath: null,
    fileName: 'Untitled',
    languageId: 'plaintext',
    isDirty: false,
  });
  expect(document?.textBuffer.getText()).toBe('');
});

test('new documents take the first untitled name that is free', () => {
  const store = createAppStore(createFakeFileApi());
  const names = () =>
    selectDocuments(store.getState()).map((doc) => doc.fileName);
  store.dispatch(documentCreated());
  store.dispatch(documentCreated());
  store.dispatch(documentCreated());
  expect(names()).toEqual(['Untitled', 'Untitled 2', 'Untitled 3']);

  const second = selectDocuments(store.getState())[1];
  store.dispatch(documentClosed(second.documentId));
  store.dispatch(documentCreated());
  expect(names()).toEqual(['Untitled', 'Untitled 3', 'Untitled 2']);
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
  store.dispatch(documentMoved({ documentId: 'missing', direction: 'left' }));
  store.dispatch(documentClosed('missing'));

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

function openFourDocuments() {
  const store = createAppStore(createFakeFileApi());
  for (let index = 0; index < 4; index++) {
    store.dispatch(fileOpened({ ...firstFile, filePath: `/${index}.txt` }));
  }
  return store;
}

test.each([
  { direction: 'left' as const, activeIndex: 1, order: [1, 0, 2, 3] },
  { direction: 'right' as const, activeIndex: 1, order: [0, 2, 1, 3] },
  { direction: 'left' as const, activeIndex: 3, order: [1, 0, 2, 3] },
  { direction: 'right' as const, activeIndex: 3, order: [0, 2, 1, 3] },
])(
  'moving a document $direction swaps only its neighbor with active index $activeIndex',
  ({ direction, activeIndex, order }) => {
    const store = openFourDocuments();
    const documentId = store.getState().editor.documents[1].documentId;
    store.dispatch(documentEdited({ documentId, text: 'unsaved text' }));
    store.dispatch(
      activeDocumentChanged(
        store.getState().editor.documents[activeIndex].documentId,
      ),
    );
    const snapshot = store.getState();
    const { documents, activeDocumentId } = snapshot.editor;

    store.dispatch(documentMoved({ documentId, direction }));

    const state = store.getState();
    order.forEach((originalIndex, index) => {
      expect(state.editor.documents[index]).toBe(documents[originalIndex]);
    });
    expect(state.editor.activeDocumentId).toBe(activeDocumentId);
    expect(selectActiveDocument(state)).toBe(documents[activeIndex]);

    store.dispatch(documentUndo(documentId));
    const moved = store.getState().editor.documents[order.indexOf(1)];
    expect(moved.textBuffer.getText()).toBe(firstFile.text);
    expect(documents[1].textBuffer.getText()).toBe('unsaved text');
  },
);

test.each([
  { index: 0, direction: 'left' as const },
  { index: 3, direction: 'right' as const },
])(
  'moving document $index beyond the $direction boundary does nothing',
  ({ index, direction }) => {
    const store = openFourDocuments();
    const snapshot = store.getState();

    store.dispatch(
      documentMoved({
        documentId: snapshot.editor.documents[index].documentId,
        direction,
      }),
    );

    expect(store.getState()).toBe(snapshot);
  },
);

test.each([
  { closeIndex: 0, activeIndex: 0, nextActiveIndex: 1 },
  { closeIndex: 1, activeIndex: 1, nextActiveIndex: 2 },
  { closeIndex: 2, activeIndex: 2, nextActiveIndex: 3 },
  { closeIndex: 3, activeIndex: 3, nextActiveIndex: 2 },
  { closeIndex: 0, activeIndex: 3, nextActiveIndex: 3 },
  { closeIndex: 1, activeIndex: 3, nextActiveIndex: 3 },
  { closeIndex: 2, activeIndex: 0, nextActiveIndex: 0 },
  { closeIndex: 3, activeIndex: 0, nextActiveIndex: 0 },
])(
  'closing document $closeIndex removes only it and selects document $nextActiveIndex (active index $activeIndex)',
  ({ closeIndex, activeIndex, nextActiveIndex }) => {
    const store = openFourDocuments();
    const { documents } = store.getState().editor;
    store.dispatch(activeDocumentChanged(documents[activeIndex].documentId));
    const snapshot = store.getState();

    store.dispatch(documentClosed(documents[closeIndex].documentId));

    const state = store.getState();
    const remaining = documents.filter((_, index) => index !== closeIndex);
    expect(state.editor.documents).toHaveLength(3);
    remaining.forEach((doc, index) => {
      expect(state.editor.documents[index]).toBe(doc);
    });
    expect(state.editor.activeDocumentId).toBe(
      documents[nextActiveIndex].documentId,
    );
    expect(selectActiveDocument(state)).toBe(documents[nextActiveIndex]);
    expect(snapshot.editor.documents).toBe(documents);
    expect(documents).toHaveLength(4);
  },
);

test('closing the last document clears the active document', () => {
  const store = createAppStore(createFakeFileApi());
  store.dispatch(fileOpened(firstFile));
  const { activeDocumentId } = store.getState().editor;

  store.dispatch(documentClosed(activeDocumentId!));

  expect(selectDocuments(store.getState())).toEqual([]);
  expect(store.getState().editor.activeDocumentId).toBeNull();
  expect(selectActiveDocument(store.getState())).toBeUndefined();
});

test('dirty documents close too; asking first is up to closeDocument', () => {
  const store = openFourDocuments();
  const { documentId } = store.getState().editor.documents[1];
  store.dispatch(documentEdited({ documentId, text: 'unsaved' }));

  store.dispatch(documentClosed(documentId));

  expect(
    store.getState().editor.documents.map((doc) => doc.documentId),
  ).not.toContain(documentId);
  expect(store.getState().editor.documents).toHaveLength(3);
});
