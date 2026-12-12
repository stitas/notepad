import { Draft } from 'immer';
import { PayloadAction } from '@reduxjs/toolkit';
import { EditorSessionState } from '../editorSlice';

export function handleActiveDocumentChanged(
  state: Draft<EditorSessionState>,
  { payload }: PayloadAction<string>,
) {
  if (state.documents.some((doc) => doc.documentId === payload)) {
    state.activeDocumentId = payload;
  }
}
