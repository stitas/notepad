import { createAsyncThunk } from '@reduxjs/toolkit';
import type { FileApi, FileError } from '../ipc/files';
import { documentSaved, fileOpened } from './editor/editorSlice';
import type { AppDispatch, AppState } from './store';

// File actions that talk to the main process. Each one resolves to `true` when
// it did its job and `false` when the user cancelled a dialog. A failure
// rejects with a FileError.
const createFileThunk = createAsyncThunk.withTypes<{
  state: AppState;
  dispatch: AppDispatch;
  extra: FileApi;
  rejectValue: FileError;
}>();

const findDocument = (state: AppState, documentId: string) =>
  state.editor.documents.find((doc) => doc.documentId === documentId);

const missingDocument = (documentId: string): FileError => ({
  code: 'UNKNOWN',
  message: `Document ${documentId} is not open`,
});

/** Shows the open dialog and adds the chosen file as a tab. */
export const openDocument = createFileThunk(
  'editor/openDocument',
  async (_: void, { dispatch, extra: fileApi, rejectWithValue }) => {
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
    { dispatch, getState, extra: fileApi, rejectWithValue },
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
    { dispatch, getState, extra: fileApi, rejectWithValue },
  ) => {
    const document = findDocument(getState(), documentId);
    if (!document) return rejectWithValue(missingDocument(documentId));
    const { revision, filePath } = document;
    if (filePath === null) {
      const saved = await dispatch(saveDocumentAs(documentId));
      if (saveDocumentAs.fulfilled.match(saved)) return saved.payload;
      return rejectWithValue(
        saved.payload ?? {
          code: 'UNKNOWN',
          message: String(saved.error.message),
        },
      );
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
