import { useEffect } from 'react';
import type { FileError } from '../../shared/ipc/files';
import type { MenuCommand } from '../../shared/ipc/menu';
import {
  activeDocumentChanged,
  documentEdited,
  selectActiveDocument,
  selectDocuments,
} from '../../shared/store/editorSlice';
import {
  openDocument,
  saveDocument,
  saveDocumentAs,
} from '../../shared/store/fileThunks';
import { useAppDispatch, useAppSelector, useAppStore } from './store';

// Placeholder until the app has a proper notification UI.
const showFileError = (error: Pick<FileError, 'message'>) => {
  window.alert(error.message);
};

// Runs a file thunk and shows its error if it fails. Resolves to true when the
// action finished, false when the user cancelled or it failed.
const runFileAction = (action: { unwrap(): Promise<boolean> }) =>
  action.unwrap().catch((error: Pick<FileError, 'message'>) => {
    showFileError(error);
    return false;
  });

export function useEditorSession() {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const documents = useAppSelector(selectDocuments);
  const activeDocument = useAppSelector(selectActiveDocument);

  const open = () => runFileAction(dispatch(openDocument()));
  const save = (documentId: string) =>
    runFileAction(dispatch(saveDocument(documentId)));
  const saveAs = (documentId: string) =>
    runFileAction(dispatch(saveDocumentAs(documentId)));

  useEffect(() => {
    return window.api.onMenuCommand((command: MenuCommand) => {
      if (command === 'open') {
        void open();
        return;
      }
      // Read the active document now, not from when the effect ran.
      const documentId = store.getState().editor.activeDocumentId;
      if (!documentId) return;
      void (command === 'save' ? save(documentId) : saveAs(documentId));
    });
  }, []);

  return {
    documents,
    activeDocument,
    setActiveDocument: (documentId: string) =>
      dispatch(activeDocumentChanged(documentId)),
    editDocument: (documentId: string, text: string) =>
      dispatch(documentEdited({ documentId, text })),
    openDocument: open,
    saveDocument: save,
    saveDocumentAs: saveAs,
  };
}
