import { useEffect, useSyncExternalStore } from 'react';
import {
  editorSession,
  EditorSessionState,
} from '../../shared/models/EditorSession';

export function useEditorSession() {
  const state: EditorSessionState = useSyncExternalStore(
    editorSession.subscribe,
    editorSession.getSnapshot,
  );

  useEffect(() => {
    return window.api.onFileOpened((file) => editorSession.open(file));
  }, []);

  const activeDocument = state.documents.find(
    (doc) => doc.documentId === state.activeDocumentId,
  );

  return {
    ...state,
    activeDocument,
    setActiveDocument: (documentId: string) =>
      editorSession.setActive(documentId),
    editDocument: (documentId: string, text: string) =>
      editorSession.edit(documentId, text),
  };
}
