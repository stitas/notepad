import { Draft } from 'immer';
import { PayloadAction } from '@reduxjs/toolkit';
import { EditorSessionState } from '../types';

export function handleActiveDocumentChanged(
  state: Draft<EditorSessionState>,
  { payload }: PayloadAction<string>,
) {
  if (state.documents.some((doc) => doc.documentId === payload)) {
    state.activeDocumentId = payload;
  }
}
