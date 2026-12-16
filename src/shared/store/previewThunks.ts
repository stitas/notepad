import { isMarkdownFile } from '../plugins/markdown/isMarkdownFile';
import { selectDocuments } from './editor/editorSlice';
import { previewToggled } from './preview/previewSlice';
import type { AppDispatch, AppState } from './store';

/** Shows or hides a document's preview. Does nothing if it is not Markdown. */
export const togglePreview =
  (documentId: string) =>
  (dispatch: AppDispatch, getState: () => AppState): void => {
    const document = selectDocuments(getState()).find(
      (doc) => doc.documentId === documentId,
    );
    if (document && isMarkdownFile(document.fileName)) {
      dispatch(previewToggled(documentId));
    }
  };
