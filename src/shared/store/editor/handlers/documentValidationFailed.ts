import type { PayloadAction } from '@reduxjs/toolkit';
import type { Draft } from 'immer';
import type { EditorSessionState } from '../types';

export function handleDocumentValidationFailed(
  state: Draft<EditorSessionState>,
  { payload }: PayloadAction<{ documentId: string; reason: string }>,
) {
  const { documentId, reason } = payload;
  const document = state.documents.find((doc) => doc.documentId === documentId);
  if (document) {
    state.validationNotification = `Validation failed for "${document.fileName}". ${reason}`;
  }
}

export function handleValidationNotificationDismissed(
  state: Draft<EditorSessionState>,
) {
  state.validationNotification = null;
}
