import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Draft } from 'immer';
import {
  EditorDocument,
  type OpenedFilePayload,
} from '../models/EditorDocument';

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
  },
  selectors: {
    selectDocuments: (state) => state.documents,
    selectActiveDocumentId: (state) => state.activeDocumentId,
    selectActiveDocument: (state) =>
      state.documents.find((doc) => doc.documentId === state.activeDocumentId),
  },
});

export const { fileOpened, activeDocumentChanged, documentEdited } =
  editorSlice.actions;
export const { selectDocuments, selectActiveDocumentId, selectActiveDocument } =
  editorSlice.selectors;
export default editorSlice.reducer;
