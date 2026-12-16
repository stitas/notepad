import { beforeEach, expect, test } from 'vitest';
import {
  documentClosed,
  documentSaved,
  fileOpened,
} from '../../../src/shared/store/editor/editorSlice';
import { selectPreviewDocumentIds } from '../../../src/shared/store/preview/previewSlice';
import { togglePreview } from '../../../src/shared/store/previewThunks';
import { createAppStore, type AppStore } from '../../../src/shared/store/store';
import { createFakeFileApi } from '../../helpers/fakeFileApi';

let store: AppStore;

beforeEach(() => {
  store = createAppStore(createFakeFileApi());
});

// Opens a file and returns its document id.
function open(fileName: string): string {
  const filePath = `/${fileName}`;
  store.dispatch(
    fileOpened({
      filePath,
      fileName,
      encoding: 'utf-8',
      lineEnding: 'lf',
      hasBom: false,
      text: '# Title',
    }),
  );
  return store.getState().editor.activeDocumentId!;
}

const toggle = (documentId: string) =>
  store.dispatch(togglePreview(documentId));

const previews = () => selectPreviewDocumentIds(store.getState());

test('a Markdown file opens without a preview', () => {
  open('notes.md');

  expect(previews()).toEqual([]);
});

test('toggling shows and hides the preview of that document only', () => {
  const first = open('first.md');
  const second = open('SECOND.MARKDOWN');

  toggle(first);
  toggle(second);
  expect(previews()).toEqual([first, second]);

  toggle(first);
  expect(previews()).toEqual([second]);
});

test('files that are not Markdown have no preview', () => {
  toggle(open('data.json'));
  toggle(open('md'));
  toggle('not-open');

  expect(previews()).toEqual([]);
});

test('closing a document closes its preview', () => {
  const first = open('first.md');
  const second = open('second.md');
  toggle(first);
  toggle(second);

  store.dispatch(documentClosed(first));

  expect(previews()).toEqual([second]);
});

test('the preview closes only when Save As changes the file type', () => {
  const documentId = open('notes.md');
  toggle(documentId);

  store.dispatch(documentSaved({ documentId, revision: 0 }));
  store.dispatch(
    documentSaved({
      documentId,
      revision: 0,
      filePath: '/renamed.md',
      fileName: 'renamed.md',
    }),
  );
  expect(previews()).toEqual([documentId]);

  store.dispatch(
    documentSaved({
      documentId,
      revision: 0,
      filePath: '/notes.txt',
      fileName: 'notes.txt',
    }),
  );
  expect(previews()).toEqual([]);
});
