import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Draft } from 'immer';
import type { OpenedFilePayload } from '../ipc/files';
import { EditorDocument } from '../models/EditorDocument';

export interface EditorSessionState {
  documents: EditorDocument[];
  activeDocumentId: string | null;
}

const initialState: EditorSessionState = {
  documents: [],
  activeDocumentId: null,
};

type FileOpenedPayload = OpenedFilePayload & { documentId: string };
type DocumentEditedPayload = { documentId: string; text: string };
type DocumentSavedPayload = {
  documentId: string;
  revision: number;
  /** Set when the file got a new path (Save As). */
  filePath?: string;
  fileName?: string;
};

function prepareFileOpened(file: OpenedFilePayload) {
  return { payload: { ...file, documentId: crypto.randomUUID() } };
}

function handleFileOpened(
  state: Draft<EditorSessionState>,
  { payload }: PayloadAction<FileOpenedPayload>,
) {
  const existingDocument = state.documents.find(
    (doc) => doc.filePath === payload.filePath,
  );
  if (existingDocument) {
    state.activeDocumentId = existingDocument.documentId;
    return;
  }

  state.documents.push(new EditorDocument(payload));
  state.activeDocumentId = payload.documentId;
}

function handleActiveDocumentChanged(
  state: Draft<EditorSessionState>,
  { payload }: PayloadAction<string>,
) {
  if (state.documents.some((doc) => doc.documentId === payload)) {
    state.activeDocumentId = payload;
  }
}

function handleDocumentEdited(
  state: Draft<EditorSessionState>,
  { payload }: PayloadAction<DocumentEditedPayload>,
) {
  const document = state.documents.find(
    (doc) => doc.documentId === payload.documentId,
  );
  document?.edit(payload.text);
}

function handleDocumentUndo(
  state: Draft<EditorSessionState>,
  { payload }: PayloadAction<string>,
) {
  state.documents.find((doc) => doc.documentId === payload)?.undo();
}

function handleDocumentRedo(
  state: Draft<EditorSessionState>,
  { payload }: PayloadAction<string>,
) {
  state.documents.find((doc) => doc.documentId === payload)?.redo();
}

function handleDocumentSaved(
  state: Draft<EditorSessionState>,
  { payload }: PayloadAction<DocumentSavedPayload>,
) {
  const document = state.documents.find(
    (doc) => doc.documentId === payload.documentId,
  );
  document?.markSaved(payload.revision, payload.filePath, payload.fileName);
}

const editorSlice = createSlice({
  name: 'editor',
  initialState,
  reducers: {
    fileOpened: {
      prepare: prepareFileOpened,
      reducer: handleFileOpened,
    },
    activeDocumentChanged: handleActiveDocumentChanged,
    documentEdited: handleDocumentEdited,
    documentUndo: handleDocumentUndo,
    documentRedo: handleDocumentRedo,
    documentSaved: handleDocumentSaved,
  },
  selectors: {
    selectDocuments: (state) => state.documents,
    selectActiveDocument: (state) =>
      state.documents.find((doc) => doc.documentId === state.activeDocumentId),
  },
});

export const {
  fileOpened,
  activeDocumentChanged,
  documentEdited,
  documentUndo,
  documentRedo,
  documentSaved,
} = editorSlice.actions;
export const { selectDocuments, selectActiveDocument } = editorSlice.selectors;
export default editorSlice.reducer;
