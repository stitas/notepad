import { useEffect } from 'react';
import {
  activeDocumentChanged,
  documentEdited,
  fileOpened,
  selectActiveDocument,
  selectDocuments,
} from '../../shared/store/editorSlice';
import { useAppDispatch, useAppSelector } from './store';

export function useEditorSession() {
  const dispatch = useAppDispatch();
  const documents = useAppSelector(selectDocuments);
  const activeDocument = useAppSelector(selectActiveDocument);

  useEffect(() => {
    return window.api.onFileOpened((file) => dispatch(fileOpened(file)));
  }, []);

  return {
    documents,
    activeDocument,
    setActiveDocument: (documentId: string) =>
      dispatch(activeDocumentChanged(documentId)),
    editDocument: (documentId: string, text: string) =>
      dispatch(documentEdited({ documentId, text })),
  };
}
