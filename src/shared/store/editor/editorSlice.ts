import { createSlice } from '@reduxjs/toolkit';
import { handleFileOpened, prepareFileOpened } from './handlers/fileOpened';
import { handleActiveDocumentChanged } from './handlers/activeDocumentChanged';
import { handleDocumentEdited } from './handlers/documentEdited';
import { handleDocumentUndo } from './handlers/documentUndo';
import { handleDocumentRedo } from './handlers/documentRedo';
import { handleDocumentSaved } from './handlers/documentSaved';
import { handleDocumentMove } from './handlers/documentMoved';
import { handleDocumentClose } from './handlers/documentClosed';
import { handleDocumentValidated } from './handlers/documentValidated';
import { EditorSessionState } from './types';

const initialState: EditorSessionState = {
  documents: [],
  activeDocumentId: null,
};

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
    documentValidated: handleDocumentValidated,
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
  documentValidated,
} = editorSlice.actions;
export const { selectDocuments, selectActiveDocument } = editorSlice.selectors;
export default editorSlice.reducer;
