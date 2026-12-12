import { Draft } from 'immer';
import { PayloadAction } from '@reduxjs/toolkit';
import { EditorSessionState } from '../editorSlice';

type DocumentSavedPayload = {
  documentId: string;
  revision: number;
  /** Set when the file got a new path (Save As). */
  filePath?: string;
  fileName?: string;
};

export function handleDocumentSaved(
  state: Draft<EditorSessionState>,
  { payload }: PayloadAction<DocumentSavedPayload>,
) {
  const document = state.documents.find(
    (doc) => doc.documentId === payload.documentId,
  );
  document?.markSaved(payload.revision, payload.filePath, payload.fileName);
}
