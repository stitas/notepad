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

export type MoveDirection = 'left' | 'right';

type FileOpenedPayload = OpenedFilePayload & { documentId: string };
type DocumentEditedPayload = { documentId: string; text: string };
type DocumentSavedPayload = {
  documentId: string;
  revision: number;
  /** Set when the file got a new path (Save As). */
  filePath?: string;
  fileName?: string;
};
type DocumentMovedPayload = {
  documentId: string;
  direction: MoveDirection;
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

function handleDocumentMove(
  state: Draft<EditorSessionState>,
  { payload }: PayloadAction<DocumentMovedPayload>,
) {
  const index = state.documents.findIndex(
    (doc) => doc.documentId === payload.documentId,
  );

  if (index === -1) {
    return;
  }

  const targetIndex = index + (payload.direction === 'right' ? 1 : -1);

  if (targetIndex < 0 || targetIndex >= state.documents.length) {
    return;
  }

  // Switch document places
  const tmpDoc = state.documents[targetIndex];
  state.documents[targetIndex] = state.documents[index];
  state.documents[index] = tmpDoc;
}

function handleDocumentClose(
  state: Draft<EditorSessionState>,
  { payload }: PayloadAction<string>,
) {
  const index = state.documents.findIndex((doc) => doc.documentId === payload);

  if (index === -1) {
    return;
  }

  const doc = state.documents[index];

  if (doc.isDirty) {
    // TODO implement dialog in issue #12
    return;
  }

  state.documents.splice(index, 1);

  if (state.activeDocumentId === payload) {
    state.activeDocumentId =
      state.documents[Math.min(index, state.documents.length - 1)]
        ?.documentId ?? null;
  }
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
    documentMoved: handleDocumentMove,
    documentClosed: handleDocumentClose,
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
  documentMoved,
  documentClosed,
} = editorSlice.actions;
export const { selectDocuments, selectActiveDocument } = editorSlice.selectors;
export default editorSlice.reducer;
