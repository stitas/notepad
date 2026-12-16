import type { Draft } from 'immer';
import { isMarkdownFile } from '../../../plugins/markdown/isMarkdownFile';
import type { documentClosed, documentSaved } from '../../editor/editorSlice';
import type { PreviewState } from '../types';

function closePreview(state: Draft<PreviewState>, documentId: string) {
  const index = state.openDocumentIds.indexOf(documentId);
  if (index !== -1) state.openDocumentIds.splice(index, 1);
}

export function handleDocumentClosed(
  state: Draft<PreviewState>,
  { payload }: ReturnType<typeof documentClosed>,
) {
  closePreview(state, payload);
}

// Save As can turn a Markdown file into another type, e.g. notes.txt.
export function handleDocumentSaved(
  state: Draft<PreviewState>,
  { payload }: ReturnType<typeof documentSaved>,
) {
  const { documentId, fileName } = payload;
  if (fileName !== undefined && !isMarkdownFile(fileName)) {
    closePreview(state, documentId);
  }
}
