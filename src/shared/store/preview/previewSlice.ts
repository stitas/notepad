import { createSlice } from '@reduxjs/toolkit';
import { documentClosed, documentSaved } from '../editor/editorSlice';
import {
  handleDocumentClosed,
  handleDocumentSaved,
} from './handlers/previewClosed';
import { handlePreviewToggled } from './handlers/previewToggled';
import type { PreviewState } from './types';

const initialState: PreviewState = {
  openDocumentIds: [],
};

const previewSlice = createSlice({
  name: 'preview',
  initialState,
  reducers: {
    previewToggled: handlePreviewToggled,
  },
  extraReducers: (builder) => {
    builder
      .addCase(documentClosed, handleDocumentClosed)
      .addCase(documentSaved, handleDocumentSaved);
  },
  selectors: {
    selectPreviewDocumentIds: (state) => state.openDocumentIds,
  },
});

export const { previewToggled } = previewSlice.actions;
export const { selectPreviewDocumentIds } = previewSlice.selectors;
export default previewSlice.reducer;
