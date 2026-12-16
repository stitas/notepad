import { expect, test } from 'vitest';
import {
  documentEdited,
  documentCreated,
  fileOpened,
  selectActiveDocument,
} from '../../../src/shared/store/editor/editorSlice';
import {
  closeDirtyDocuments,
  closeDocument,
  openDocument,
  saveDocument,
  saveDocumentAs,
} from '../../../src/shared/store/fileThunks';
import type { OpenedFilePayload } from '../../../src/shared/ipc/files';
import { createAppStore } from '../../../src/shared/store/store';
import { EditorDocument } from '../../../src/shared/models/EditorDocument';
import { createFakeFileApi } from '../../helpers/fakeFileApi';

const openedFile: OpenedFilePayload = {
  filePath: '/notes.txt',
  fileName: 'notes.txt',
  encoding: 'utf-8',
  lineEnding: 'lf',
  hasBom: false,
  text: 'hello',
};

const setup = () => {
  const fileApi = createFakeFileApi();
  const store = createAppStore(fileApi);
  return { fileApi, store };
};

// Opens `openedFile`, edits it once and returns its id.
const openEditedDocument = (store: ReturnType<typeof setup>['store']) => {
  store.dispatch(fileOpened(openedFile));
  const documentId = store.getState().editor.activeDocumentId!;
  store.dispatch(documentEdited({ documentId, text: 'edited' }));
  return documentId;
};

// Adds an untitled document (no file path yet) and returns its id.
const addUntitledDocument = (store: ReturnType<typeof setup>['store']) => {
  store.dispatch(documentCreated());
  return store.getState().editor.activeDocumentId!;
};

test('cancelling the open dialog adds no document', async () => {
  const { fileApi, store } = setup();

  const result = await store.dispatch(openDocument()).unwrap();

  expect(result).toBe(false);
  expect(fileApi.openFile).toHaveBeenCalledTimes(1);
  expect(store.getState().editor.documents).toHaveLength(0);
});

test('opening a file adds it as the active document', async () => {
  const { fileApi, store } = setup();
  fileApi.openFile.mockResolvedValue({ ok: true, value: openedFile });

  const result = await store.dispatch(openDocument()).unwrap();

  expect(result).toBe(true);
  const document = selectActiveDocument(store.getState());
  expect(document).toBeInstanceOf(EditorDocument);
  expect(document).toMatchObject({
    filePath: '/notes.txt',
    fileName: 'notes.txt',
    isDirty: false,
  });
  expect(document?.textBuffer.getText()).toBe('hello');
});

test('a failed open rejects with the file error', async () => {
  const { fileApi, store } = setup();
  const error = { code: 'NOT_FOUND', message: '/notes.txt: missing' } as const;
  fileApi.openFile.mockResolvedValue({ ok: false, error });

  const action = await store.dispatch(openDocument());

  expect(openDocument.rejected.match(action)).toBe(true);
  expect(action.payload).toEqual(error);
  expect(store.getState().editor.documents).toHaveLength(0);
});

test('saving a document with a path writes its text and clears the dirty flag', async () => {
  const { fileApi, store } = setup();
  const documentId = openEditedDocument(store);

  const result = await store.dispatch(saveDocument(documentId)).unwrap();

  expect(result).toBe(true);
  expect(fileApi.saveFile).toHaveBeenCalledWith('/notes.txt', 'edited');
  expect(fileApi.saveFileAs).not.toHaveBeenCalled();
  expect(selectActiveDocument(store.getState())?.isDirty).toBe(false);
});

test('a failed save rejects with the file error and keeps the document dirty', async () => {
  const { fileApi, store } = setup();
  const documentId = openEditedDocument(store);
  const error = { code: 'NOT_ALLOWED', message: 'not allowed' } as const;
  fileApi.saveFile.mockResolvedValue({ ok: false, error });

  const action = await store.dispatch(saveDocument(documentId));

  expect(action.payload).toEqual(error);
  expect(selectActiveDocument(store.getState())?.isDirty).toBe(true);
});

test('saving an untitled document asks for a path with Save As', async () => {
  const { fileApi, store } = setup();
  const documentId = addUntitledDocument(store);
  store.dispatch(documentEdited({ documentId, text: 'draft' }));
  fileApi.saveFileAs.mockResolvedValue({
    ok: true,
    value: { filePath: '/draft.txt', fileName: 'draft.txt' },
  });

  const result = await store.dispatch(saveDocument(documentId)).unwrap();

  expect(result).toBe(true);
  expect(fileApi.saveFile).not.toHaveBeenCalled();
  expect(fileApi.saveFileAs).toHaveBeenCalledWith('draft', 'Untitled');
  expect(selectActiveDocument(store.getState())).toMatchObject({
    filePath: '/draft.txt',
    fileName: 'draft.txt',
    isDirty: false,
  });
});

test('a failed Save As of an untitled document rejects with the file error', async () => {
  const { fileApi, store } = setup();
  const documentId = addUntitledDocument(store);
  const error = { code: 'PERMISSION', message: 'denied' } as const;
  fileApi.saveFileAs.mockResolvedValue({ ok: false, error });

  const action = await store.dispatch(saveDocument(documentId));

  expect(saveDocument.rejected.match(action)).toBe(true);
  expect(action.payload).toEqual(error);
});

test('cancelling Save As changes nothing', async () => {
  const { store } = setup();
  const documentId = openEditedDocument(store);
  const before = selectActiveDocument(store.getState());

  const result = await store.dispatch(saveDocumentAs(documentId)).unwrap();

  expect(result).toBe(false);
  expect(selectActiveDocument(store.getState())).toBe(before);
  expect(before?.isDirty).toBe(true);
});

test('Save As gives the document its new path and name', async () => {
  const { fileApi, store } = setup();
  const documentId = openEditedDocument(store);
  fileApi.saveFileAs.mockResolvedValue({
    ok: true,
    value: { filePath: '/copy.md', fileName: 'copy.md' },
  });

  const result = await store.dispatch(saveDocumentAs(documentId)).unwrap();

  expect(result).toBe(true);
  expect(fileApi.saveFileAs).toHaveBeenCalledWith('edited', 'notes.txt');
  expect(selectActiveDocument(store.getState())).toMatchObject({
    filePath: '/copy.md',
    fileName: 'copy.md',
    isDirty: false,
  });
});

test('edits made while a save is running keep the document dirty', async () => {
  const { fileApi, store } = setup();
  const documentId = openEditedDocument(store);
  let finishSave!: () => void;
  fileApi.saveFile.mockImplementation(
    () =>
      new Promise((resolve) => {
        finishSave = () => resolve({ ok: true, value: undefined });
      }),
  );

  const saving = store.dispatch(saveDocument(documentId));
  store.dispatch(documentEdited({ documentId, text: 'typed during save' }));
  finishSave();
  await saving;

  expect(fileApi.saveFile).toHaveBeenCalledWith('/notes.txt', 'edited');
  const document = selectActiveDocument(store.getState());
  expect(document?.isDirty).toBe(true);
  expect(document?.textBuffer.getText()).toBe('typed during save');
});

test('saving a document that is not open rejects', async () => {
  const { fileApi, store } = setup();

  const action = await store.dispatch(saveDocument('missing'));

  expect(saveDocument.rejected.match(action)).toBe(true);
  expect(action.payload).toMatchObject({ code: 'UNKNOWN' });
  expect(fileApi.saveFile).not.toHaveBeenCalled();
});

test('closing a clean document closes it without asking', async () => {
  const { fileApi, store } = setup();
  store.dispatch(fileOpened(openedFile));
  const documentId = store.getState().editor.activeDocumentId!;

  const result = await store.dispatch(closeDocument(documentId)).unwrap();

  expect(result).toBe(true);
  expect(fileApi.confirmUnsavedChanges).not.toHaveBeenCalled();
  expect(store.getState().editor.documents).toHaveLength(0);
});

test('cancelling the unsaved-changes prompt keeps the document open and dirty', async () => {
  const { fileApi, store } = setup();
  const documentId = openEditedDocument(store);

  const result = await store.dispatch(closeDocument(documentId)).unwrap();

  expect(result).toBe(false);
  expect(fileApi.confirmUnsavedChanges).toHaveBeenCalledWith('notes.txt');
  expect(fileApi.saveFile).not.toHaveBeenCalled();
  expect(selectActiveDocument(store.getState())?.isDirty).toBe(true);
});

test("choosing Don't save closes the document without saving", async () => {
  const { fileApi, store } = setup();
  const documentId = openEditedDocument(store);
  fileApi.confirmUnsavedChanges.mockResolvedValue({
    ok: true,
    value: 'discard',
  });

  const result = await store.dispatch(closeDocument(documentId)).unwrap();

  expect(result).toBe(true);
  expect(fileApi.saveFile).not.toHaveBeenCalled();
  expect(store.getState().editor.documents).toHaveLength(0);
});

test('choosing Save saves the document, then closes it', async () => {
  const { fileApi, store } = setup();
  const documentId = openEditedDocument(store);
  fileApi.confirmUnsavedChanges.mockResolvedValue({ ok: true, value: 'save' });

  const result = await store.dispatch(closeDocument(documentId)).unwrap();

  expect(result).toBe(true);
  expect(fileApi.saveFile).toHaveBeenCalledWith('/notes.txt', 'edited');
  expect(store.getState().editor.documents).toHaveLength(0);
});

test('cancelling Save As after choosing Save keeps the document open', async () => {
  const { fileApi, store } = setup();
  const documentId = addUntitledDocument(store);
  store.dispatch(documentEdited({ documentId, text: 'draft' }));
  fileApi.confirmUnsavedChanges.mockResolvedValue({ ok: true, value: 'save' });

  const result = await store.dispatch(closeDocument(documentId)).unwrap();

  expect(result).toBe(false);
  expect(fileApi.saveFileAs).toHaveBeenCalledTimes(1);
  expect(selectActiveDocument(store.getState())?.isDirty).toBe(true);
});

test('a failed save after choosing Save keeps the document open and rejects', async () => {
  const { fileApi, store } = setup();
  const documentId = openEditedDocument(store);
  const error = { code: 'PERMISSION', message: 'denied' } as const;
  fileApi.confirmUnsavedChanges.mockResolvedValue({ ok: true, value: 'save' });
  fileApi.saveFile.mockResolvedValue({ ok: false, error });

  const action = await store.dispatch(closeDocument(documentId));

  expect(closeDocument.rejected.match(action)).toBe(true);
  expect(action.payload).toEqual(error);
  expect(store.getState().editor.documents).toHaveLength(1);
});

test('edits typed while saving keep the document open', async () => {
  const { fileApi, store } = setup();
  const documentId = openEditedDocument(store);
  fileApi.confirmUnsavedChanges.mockResolvedValue({ ok: true, value: 'save' });
  fileApi.saveFile.mockImplementation(async () => {
    store.dispatch(documentEdited({ documentId, text: 'typed during save' }));
    return { ok: true, value: undefined };
  });

  const result = await store.dispatch(closeDocument(documentId)).unwrap();

  expect(result).toBe(false);
  expect(selectActiveDocument(store.getState())?.isDirty).toBe(true);
});

test('a failed prompt keeps the document open and rejects', async () => {
  const { fileApi, store } = setup();
  const documentId = openEditedDocument(store);
  const error = { code: 'INVALID_ARGUMENT', message: 'bad' } as const;
  fileApi.confirmUnsavedChanges.mockResolvedValue({ ok: false, error });

  const action = await store.dispatch(closeDocument(documentId));

  expect(action.payload).toEqual(error);
  expect(store.getState().editor.documents).toHaveLength(1);
});

// Opens three files, edits the first and the last, and returns their ids.
const openThreeWithTwoDirty = (store: ReturnType<typeof setup>['store']) => {
  const ids = ['/a.txt', '/b.txt', '/c.txt'].map((filePath) => {
    store.dispatch(fileOpened({ ...openedFile, filePath }));
    return store.getState().editor.activeDocumentId!;
  });
  store.dispatch(documentEdited({ documentId: ids[0], text: 'a edited' }));
  store.dispatch(documentEdited({ documentId: ids[2], text: 'c edited' }));
  return ids;
};

const openIds = (store: ReturnType<typeof setup>['store']) =>
  store.getState().editor.documents.map((doc) => doc.documentId);

test('closing the window with no unsaved changes asks nothing', async () => {
  const { fileApi, store } = setup();
  store.dispatch(fileOpened(openedFile));

  const result = await store.dispatch(closeDirtyDocuments()).unwrap();

  expect(result).toBe(true);
  expect(fileApi.confirmUnsavedChanges).not.toHaveBeenCalled();
  expect(store.getState().editor.documents).toHaveLength(1);
});

test('closing the window asks about each dirty document and closes only those', async () => {
  const { fileApi, store } = setup();
  const [first, second, third] = openThreeWithTwoDirty(store);
  const activeWhenAsked: (string | null)[] = [];
  fileApi.confirmUnsavedChanges.mockImplementation(async () => {
    activeWhenAsked.push(store.getState().editor.activeDocumentId);
    return { ok: true, value: 'discard' };
  });

  const result = await store.dispatch(closeDirtyDocuments()).unwrap();

  expect(result).toBe(true);
  expect(activeWhenAsked).toEqual([first, third]);
  expect(openIds(store)).toEqual([second]);
});

test('cancelling one prompt stops closing the window', async () => {
  const { fileApi, store } = setup();
  const [, second, third] = openThreeWithTwoDirty(store);
  fileApi.confirmUnsavedChanges
    .mockResolvedValueOnce({ ok: true, value: 'discard' })
    .mockResolvedValueOnce({ ok: true, value: 'cancel' });

  const result = await store.dispatch(closeDirtyDocuments()).unwrap();

  expect(result).toBe(false);
  expect(fileApi.confirmUnsavedChanges).toHaveBeenCalledTimes(2);
  expect(openIds(store)).toEqual([second, third]);
});

test('a failed save stops closing the window and rejects', async () => {
  const { fileApi, store } = setup();
  openThreeWithTwoDirty(store);
  const error = { code: 'PERMISSION', message: 'denied' } as const;
  fileApi.confirmUnsavedChanges.mockResolvedValue({ ok: true, value: 'save' });
  fileApi.saveFile.mockResolvedValue({ ok: false, error });

  const action = await store.dispatch(closeDirtyDocuments());

  expect(closeDirtyDocuments.rejected.match(action)).toBe(true);
  expect(action.payload).toEqual(error);
  expect(fileApi.confirmUnsavedChanges).toHaveBeenCalledTimes(1);
  expect(store.getState().editor.documents).toHaveLength(3);
});
