import { useEffect } from 'react';
import {
  activeDocumentChanged,
  documentEdited,
  fileOpened,
  selectActiveDocument,
  selectActiveDocumentId,
  selectDocuments,
} from '../../shared/store/editorSlice';
import { useAppDispatch, useAppSelector } from './store';

export function useEditorSession() {
  const dispatch = useAppDispatch();
  const documents = useAppSelector(selectDocuments);
  const activeDocumentId = useAppSelector(selectActiveDocumentId);
  const activeDocument = useAppSelector(selectActiveDocument);

  useEffect(() => {
    return window.api.onFileOpened((file) => dispatch(fileOpened(file)));
  }, []);

  return {
    documents,
    activeDocumentId,
    activeDocument,
    setActiveDocument: (documentId: string) =>
      dispatch(activeDocumentChanged(documentId)),
    editDocument: (documentId: string, text: string) =>
      dispatch(documentEdited({ documentId, text })),
  };
}
