import { useEffect } from 'react';
import type { FileError } from '../../shared/ipc/files';
import type { MenuCommand } from '../../shared/ipc/menu';
import {
  activeDocumentChanged,
  documentCreated,
  documentEdited,
  documentUndo,
  documentRedo,
  selectActiveDocument,
  selectDocuments,
  documentMoved,
} from '../../shared/store/editor/editorSlice';
import {
  closeDirtyDocuments,
  closeDocument,
  openDocument,
  saveDocument,
  saveDocumentAs,
} from '../../shared/store/fileThunks';
import { selectPreviewDocumentIds } from '../../shared/store/preview/previewSlice';
import { togglePreview } from '../../shared/store/previewThunks';
import { useAppDispatch, useAppSelector, useAppStore } from './store';
import { MoveDirection } from '../../shared/store/editor/handlers/documentMoved';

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

export function useEditorSession(
  openPluginManager: () => void,
  openSettings: () => void,
) {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const documents = useAppSelector(selectDocuments);
  const activeDocument = useAppSelector(selectActiveDocument);
  const previewDocumentIds = useAppSelector(selectPreviewDocumentIds);

  // Files
  const create = () => dispatch(documentCreated());
  const open = () => runFileAction(dispatch(openDocument()));
  const save = (documentId: string) =>
    runFileAction(dispatch(saveDocument(documentId)));
  const saveAs = (documentId: string) =>
    runFileAction(dispatch(saveDocumentAs(documentId)));

  // Edit
  const undo = (documentId: string) => dispatch(documentUndo(documentId));
  const redo = (documentId: string) => dispatch(documentRedo(documentId));

  // View
  const toggleDocumentPreview = (documentId: string) =>
    dispatch(togglePreview(documentId));

  // Tabs
  const move = (documentId: string, direction: MoveDirection) =>
    dispatch(documentMoved({ documentId, direction }));
  const close = (documentId: string) =>
    runFileAction(dispatch(closeDocument(documentId)));

  // Runs `action` on the document that is active now, not when the effect ran.
  const withActiveDocument = (action: (documentId: string) => unknown) => {
    const documentId = store.getState().editor.activeDocumentId;
    if (documentId) void action(documentId);
  };

  useEffect(() => {
    return window.api.onMenuCommand((command: MenuCommand) => {
      switch (command) {
        case 'new':
          create();
          break;
        case 'open':
          void open();
          break;
        case 'save':
          withActiveDocument(save);
          break;
        case 'saveAs':
          withActiveDocument(saveAs);
          break;
        case 'togglePreview':
          withActiveDocument(toggleDocumentPreview);
          break;
        case 'undo':
          withActiveDocument(undo);
          break;
        case 'redo':
          withActiveDocument(redo);
          break;
        case 'openPluginManager':
          openPluginManager();
          break;
        case 'settings':
          openSettings();
          break;
        default: {
          // Fails to compile when a MenuCommand has no case above.
          const unhandled: never = command;
          console.warn('Unknown menu command', unhandled);
        }
      }
    });
  }, []);

  useEffect(() => {
    // Ignores repeated close clicks while the prompts are still open.
    let closing = false;
    return window.api.onCloseRequested(async () => {
      if (closing) return;
      closing = true;
      const canClose = await runFileAction(dispatch(closeDirtyDocuments()));
      closing = false;
      if (canClose) window.api.confirmClose();
    });
  }, []);

  return {
    documents,
    previewDocumentIds,
    togglePreview: toggleDocumentPreview,
    activeDocument,
    setActiveDocument: (documentId: string) =>
      dispatch(activeDocumentChanged(documentId)),
    editDocument: (documentId: string, text: string) =>
      dispatch(documentEdited({ documentId, text })),
    openDocument: open,
    saveDocument: save,
    saveDocumentAs: saveAs,
    moveDocument: move,
    closeDocument: close,
  };
}
