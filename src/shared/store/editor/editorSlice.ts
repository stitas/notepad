import { createSlice } from '@reduxjs/toolkit';
import { handleFileOpened, prepareFileOpened } from './handlers/fileOpened';
import {
  handleDocumentCreated,
  prepareDocumentCreated,
} from './handlers/documentCreated';
import { handleActiveDocumentChanged } from './handlers/activeDocumentChanged';
import { handleDocumentEdited } from './handlers/documentEdited';
import { handleDocumentUndo } from './handlers/documentUndo';
import { handleDocumentRedo } from './handlers/documentRedo';
import { handleDocumentSaved } from './handlers/documentSaved';
import { handleDocumentMove } from './handlers/documentMoved';
import { handleDocumentClose } from './handlers/documentClosed';
import { handleDocumentValidated } from './handlers/documentValidated';
import {
  handleDocumentValidationFailed,
  handleValidationNotificationDismissed,
} from './handlers/documentValidationFailed';
import { EditorSessionState } from './types';

const initialState: EditorSessionState = {
  documents: [],
  activeDocumentId: null,
  validationNotification: null,
};

const editorSlice = createSlice({
  name: 'editor',
  initialState,
  reducers: {
    fileOpened: {
      prepare: prepareFileOpened,
      reducer: handleFileOpened,
    },
    documentCreated: {
      prepare: prepareDocumentCreated,
      reducer: handleDocumentCreated,
    },
    activeDocumentChanged: handleActiveDocumentChanged,
    documentEdited: handleDocumentEdited,
    documentUndo: handleDocumentUndo,
    documentRedo: handleDocumentRedo,
    documentSaved: handleDocumentSaved,
    documentMoved: handleDocumentMove,
    documentClosed: handleDocumentClose,
    documentValidated: handleDocumentValidated,
    documentValidationFailed: handleDocumentValidationFailed,
    validationNotificationDismissed: handleValidationNotificationDismissed,
  },
  selectors: {
    selectDocuments: (state) => state.documents,
    selectActiveDocument: (state) =>
      state.documents.find((doc) => doc.documentId === state.activeDocumentId),
    selectValidationNotification: (state) => state.validationNotification,
  },
});

export const {
  fileOpened,
  documentCreated,
  activeDocumentChanged,
  documentEdited,
  documentUndo,
  documentRedo,
  documentSaved,
  documentMoved,
  documentClosed,
  documentValidated,
  documentValidationFailed,
  validationNotificationDismissed,
} = editorSlice.actions;
export const {
  selectDocuments,
  selectActiveDocument,
  selectValidationNotification,
} = editorSlice.selectors;
export default editorSlice.reducer;
