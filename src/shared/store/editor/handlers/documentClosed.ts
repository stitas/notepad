import { Draft } from 'immer';
import { PayloadAction } from '@reduxjs/toolkit';
import { EditorSessionState } from '../editorSlice';

export function handleDocumentClose(
  state: Draft<EditorSessionState>,
  { payload }: PayloadAction<string>,
) {
  const index = state.documents.findIndex((doc) => doc.documentId === payload);

  if (index === -1) {
    return;
  }

  const doc = state.documents[index];

  if (doc.isDirty) {
    // TODO implement dialog in issue #12
    return;
  }

  state.documents.splice(index, 1);

  if (state.activeDocumentId === payload) {
    state.activeDocumentId =
      state.documents[Math.min(index, state.documents.length - 1)]
        ?.documentId ?? null;
  }
}
