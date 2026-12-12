import { Draft } from 'immer';
import { OpenedFilePayload } from '../../../ipc/files';
import { PayloadAction } from '@reduxjs/toolkit';
import { EditorDocument } from '../../../models/EditorDocument';
import { EditorSessionState } from '../editorSlice';

type FileOpenedPayload = OpenedFilePayload & { documentId: string };

export function prepareFileOpened(file: OpenedFilePayload) {
  return { payload: { ...file, documentId: crypto.randomUUID() } };
}

export function handleFileOpened(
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
