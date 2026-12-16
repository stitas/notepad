import { createAsyncThunk } from '@reduxjs/toolkit';
import type { FileApi, FileError } from '../ipc/files';
import {
  activeDocumentChanged,
  documentClosed,
  documentSaved,
  fileOpened,
} from './editor/editorSlice';
import type { AppDispatch, AppState } from './store';

// File actions that talk to the main process. Each one resolves to `true` when
// it did its job and `false` when the user cancelled a dialog. A failure
// rejects with a FileError.
const createFileThunk = createAsyncThunk.withTypes<{
  state: AppState;
  dispatch: AppDispatch;
  extra: { api: FileApi };
  rejectValue: FileError;
}>();

const findDocument = (state: AppState, documentId: string) =>
  state.editor.documents.find((doc) => doc.documentId === documentId);

const missingDocument = (documentId: string): FileError => ({
  code: 'UNKNOWN',
  message: `Document ${documentId} is not open`,
});

// The FileError of a rejected file thunk, or an UNKNOWN one if it threw.
const errorOf = (action: {
  payload?: FileError;
  error: { message?: string };
}): FileError =>
  action.payload ?? { code: 'UNKNOWN', message: String(action.error.message) };

/** Shows the open dialog and adds the chosen file as a tab. */
export const openDocument = createFileThunk(
  'editor/openDocument',
  async (_: void, { dispatch, extra: { api: fileApi }, rejectWithValue }) => {
    const result = await fileApi.openFile();
    if (!result.ok) return rejectWithValue(result.error);
    if (!result.value) return false;

    dispatch(fileOpened(result.value));
    return true;
  },
);

/** Shows the save dialog and writes the document to the chosen path. */
export const saveDocumentAs = createFileThunk(
  'editor/saveDocumentAs',
  async (
    documentId: string,
    { dispatch, getState, extra: { api: fileApi }, rejectWithValue },
  ) => {
    const document = findDocument(getState(), documentId);
    if (!document) return rejectWithValue(missingDocument(documentId));
    const { revision, fileName } = document;

    const result = await fileApi.saveFileAs(
      document.textBuffer.getText(),
      fileName,
    );
    if (!result.ok) return rejectWithValue(result.error);
    if (!result.value) return false;

    dispatch(documentSaved({ documentId, revision, ...result.value }));
    return true;
  },
);

/** Saves the document to its file, or asks for one if it has none yet. */
export const saveDocument = createFileThunk(
  'editor/saveDocument',
  async (
    documentId: string,
    { dispatch, getState, extra: { api: fileApi }, rejectWithValue },
  ) => {
    const document = findDocument(getState(), documentId);
    if (!document) return rejectWithValue(missingDocument(documentId));
    const { revision, filePath } = document;
    if (filePath === null) {
      const saved = await dispatch(saveDocumentAs(documentId));
      if (saveDocumentAs.fulfilled.match(saved)) return saved.payload;
      return rejectWithValue(errorOf(saved));
    }

    const result = await fileApi.saveFile(
      filePath,
      document.textBuffer.getText(),
    );
    if (!result.ok) return rejectWithValue(result.error);

    dispatch(documentSaved({ documentId, revision }));
    return true;
  },
);

/**
 * Closes the tab. If it has unsaved changes, asks first whether to save them
 * (spec 3.2.1). Resolves to `false` when the tab stays open.
 */
export const closeDocument = createFileThunk(
  'editor/closeDocument',
  async (
    documentId: string,
    { dispatch, getState, extra: { api: fileApi }, rejectWithValue },
  ) => {
    const document = findDocument(getState(), documentId);
    if (!document) return rejectWithValue(missingDocument(documentId));

    if (document.isDirty) {
      const choice = await fileApi.confirmUnsavedChanges(document.fileName);
      if (!choice.ok) return rejectWithValue(choice.error);
      if (choice.value === 'cancel') return false;

      if (choice.value === 'save') {
        const saved = await dispatch(saveDocument(documentId));
        if (saveDocument.rejected.match(saved)) {
          return rejectWithValue(errorOf(saved));
        }
        if (!saved.payload) return false;
        // Edits typed while the file was being written are still unsaved.
        if (findDocument(getState(), documentId)?.isDirty) return false;
      }
    }

    dispatch(documentClosed(documentId));
    return true;
  },
);

/**
 * Closes every tab with unsaved changes, showing each one before asking about
 * it. Resolves to `false` as soon as one stays open. Used before the window
 * closes; clean tabs are left alone.
 */
export const closeDirtyDocuments = createFileThunk(
  'editor/closeDirtyDocuments',
  async (_: void, { dispatch, getState, rejectWithValue }) => {
    const dirtyIds = getState()
      .editor.documents.filter((doc) => doc.isDirty)
      .map((doc) => doc.documentId);

    for (const documentId of dirtyIds) {
      dispatch(activeDocumentChanged(documentId));
      const closed = await dispatch(closeDocument(documentId));
      if (closeDocument.rejected.match(closed)) {
        return rejectWithValue(errorOf(closed));
      }
      if (!closed.payload) return false;
    }
    return true;
  },
);
