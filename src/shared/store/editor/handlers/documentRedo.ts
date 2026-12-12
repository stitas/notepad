import { Draft } from 'immer';
import { PayloadAction } from '@reduxjs/toolkit';
import { EditorSessionState } from '../types';

export function handleDocumentRedo(
  state: Draft<EditorSessionState>,
  { payload }: PayloadAction<string>,
) {
  state.documents.find((doc) => doc.documentId === payload)?.redo();
}
