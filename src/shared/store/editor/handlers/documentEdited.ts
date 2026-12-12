import { Draft } from 'immer';
import { PayloadAction } from '@reduxjs/toolkit';
import { EditorSessionState } from '../types';

type DocumentEditedPayload = { documentId: string; text: string };

export function handleDocumentEdited(
  state: Draft<EditorSessionState>,
  { payload }: PayloadAction<DocumentEditedPayload>,
) {
  const document = state.documents.find(
    (doc) => doc.documentId === payload.documentId,
  );
  document?.edit(payload.text);
}
