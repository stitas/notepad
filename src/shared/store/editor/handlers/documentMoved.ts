import { Draft } from 'immer';
import { PayloadAction } from '@reduxjs/toolkit';
import { EditorSessionState } from '../editorSlice';

export type MoveDirection = 'left' | 'right';

type DocumentMovedPayload = {
  documentId: string;
  direction: MoveDirection;
};

export function handleDocumentMove(
  state: Draft<EditorSessionState>,
  { payload }: PayloadAction<DocumentMovedPayload>,
) {
  const index = state.documents.findIndex(
    (doc) => doc.documentId === payload.documentId,
  );

  if (index === -1) {
    return;
  }

  const targetIndex = index + (payload.direction === 'right' ? 1 : -1);

  if (targetIndex < 0 || targetIndex >= state.documents.length) {
    return;
  }

  // Switch document places
  const tmpDoc = state.documents[targetIndex];
  state.documents[targetIndex] = state.documents[index];
  state.documents[index] = tmpDoc;
}
