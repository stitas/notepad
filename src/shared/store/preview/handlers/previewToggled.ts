import type { PayloadAction } from '@reduxjs/toolkit';
import type { Draft } from 'immer';
import type { PreviewState } from '../types';

export function handlePreviewToggled(
  state: Draft<PreviewState>,
  { payload }: PayloadAction<string>,
) {
  const index = state.openDocumentIds.indexOf(payload);
  if (index === -1) state.openDocumentIds.push(payload);
  else state.openDocumentIds.splice(index, 1);
}
