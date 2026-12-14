import { Draft } from 'immer';
import { PayloadAction } from '@reduxjs/toolkit';
import { EditorSessionState } from '../types';

export function handleDocumentClose(
  state: Draft<EditorSessionState>,
  { payload }: PayloadAction<string>,
) {
  const index = state.documents.findIndex((doc) => doc.documentId === payload);

  if (index === -1) {
    return;
  }

  state.documents.splice(index, 1);

  if (state.activeDocumentId === payload) {
    state.activeDocumentId =
      state.documents[Math.min(index, state.documents.length - 1)]
        ?.documentId ?? null;
  }
}
