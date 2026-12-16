// @vitest-environment jsdom

import { act, StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { MenuCommand } from '../../../src/shared/ipc/menu';
import {
  activeDocumentChanged,
  documentClosed,
  documentEdited,
  fileOpened,
  selectActiveDocument,
} from '../../../src/shared/store/editor/editorSlice';
import { createAppStore, type AppStore } from '../../../src/shared/store/store';
import App from '../../../src/ui/App';
import { createFakeFileApi } from '../../helpers/fakeFileApi';

let container: HTMLDivElement;
let root: Root;
let store: AppStore;
let sendMenuCommand: (command: MenuCommand) => void;

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    },
  );
  const fileApi = createFakeFileApi();
  vi.stubGlobal('api', {
    ...fileApi,
    onMenuCommand: (listener: typeof sendMenuCommand) => {
      sendMenuCommand = listener;
      return () => {};
    },
    onCloseRequested: () => () => {},
  });
  store = createAppStore(fileApi);
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  await act(() =>
    root.render(
      <StrictMode>
        <Provider store={store}>
          <App />
        </Provider>
      </StrictMode>,
    ),
  );
});

afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

// Opens a file and returns its document id.
async function open(fileName: string, text: string): Promise<string> {
  await act(() =>
    store.dispatch(
      fileOpened({
        filePath: `/${fileName}`,
        fileName,
        encoding: 'utf-8',
        lineEnding: 'lf',
        hasBom: false,
        text,
      }),
    ),
  );
  return store.getState().editor.activeDocumentId!;
}

const toggle = () => act(() => sendMenuCommand('togglePreview'));

const previews = () =>
  [...container.querySelectorAll('[aria-label^="Preview of"]')].map((panel) =>
    panel.getAttribute('aria-label'),
  );

test('Markdown opens as code, and the command shows and hides its preview', async () => {
  await open('notes.md', '# Title');
  expect(container.querySelector('textarea')!.value).toBe('# Title');
  expect(previews()).toEqual([]);

  await toggle();
  expect(previews()).toEqual(['Preview of notes.md']);
  expect(container.querySelector('article h1')!.textContent).toBe('Title');
  expect(container.querySelector('textarea')!.value).toBe('# Title');

  await toggle();
  expect(previews()).toEqual([]);
});

test('the command does nothing for other files or without a file', async () => {
  await toggle();
  await open('data.json', '{}');
  await toggle();

  expect(previews()).toEqual([]);
});

test('editing updates the preview within 300 ms', async () => {
  vi.useFakeTimers();
  const documentId = await open('notes.md', 'old');
  await toggle();
  await act(() => vi.advanceTimersByTime(1000));

  await act(() =>
    store.dispatch(documentEdited({ documentId, text: '**new**' })),
  );
  await act(() => vi.advanceTimersByTime(300));

  expect(container.querySelector('article strong')!.textContent).toBe('new');
});

test('the preview belongs to the active document and closes with it', async () => {
  const first = await open('first.md', '# One');
  await open('second.md', '# Two');
  await act(() => store.dispatch(activeDocumentChanged(first)));

  await toggle();
  expect(previews()).toEqual(['Preview of first.md']);

  await act(() => store.dispatch(documentClosed(first)));
  expect(previews()).toEqual([]);
});

test('clicking a preview makes its document active', async () => {
  const first = await open('first.md', '# One');
  await toggle();
  await open('second.md', '# Two');

  await act(() => {
    container
      .querySelector('article')!
      .dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
  });

  expect(store.getState().editor.activeDocumentId).toBe(first);
});

test('the new command adds an empty document and moves the cursor to it', async () => {
  await open('notes.md', '# Title');

  await act(() => sendMenuCommand('new'));

  const textareas = container.querySelectorAll('textarea');
  expect(textareas).toHaveLength(2);
  expect(textareas[1].value).toBe('');
  expect(document.activeElement).toBe(textareas[1]);
  expect(selectActiveDocument(store.getState())?.fileName).toBe('Untitled');
});
