// @vitest-environment jsdom

import { act, StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { OpenedFilePayload } from '../../../src/shared/models/EditorDocument';
import {
  documentEdited,
  fileOpened,
} from '../../../src/shared/store/editorSlice';
import { createAppStore, type AppStore } from '../../../src/shared/store/store';
import App from '../../../src/ui/App';

let container: HTMLDivElement;
let root: Root;
let store: AppStore;
const fileListeners = new Set<(file: OpenedFilePayload) => void>();

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('api', {
    onFileOpened: (listener: (file: OpenedFilePayload) => void) => {
      fileListeners.add(listener);
      return () => fileListeners.delete(listener);
    },
  });
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  store = createAppStore();
});

afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
  fileListeners.clear();
  vi.unstubAllGlobals();
});

async function renderApp() {
  await act(() =>
    root.render(
      <StrictMode>
        <Provider store={store}>
          <App />
        </Provider>
      </StrictMode>,
    ),
  );
}

function openDocuments() {
  store.dispatch(
    fileOpened({
      filePath: '/first.txt',
      fileName: 'first.txt',
      encoding: 'utf-8',
      text: 'first',
    }),
  );
  store.dispatch(
    fileOpened({
      filePath: '/second.txt',
      fileName: 'second.txt',
      encoding: 'utf-8',
      text: 'second',
    }),
  );
}

test('switching tabs displays their own text and edits only the selected document', async () => {
  openDocuments();
  const [first, second] = store.getState().editor.documents;
  await renderApp();
  const textarea = container.querySelector('textarea')!;
  const tabs = container.querySelectorAll<HTMLButtonElement>('[role="tab"]');
  expect(textarea.value).toBe('second');

  await act(() => tabs[0].click());
  expect(textarea.value).toBe('first');

  await act(() => {
    const setValue = Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      'value',
    )!.set!;
    setValue.call(textarea, 'first edited');
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  });
  expect(store.getState().editor.documents[0]).toMatchObject({
    documentId: first.documentId,
    isDirty: true,
    revision: 1,
  });
  expect(store.getState().editor.documents[0].textBuffer.getText()).toBe(
    'first edited',
  );
  expect(store.getState().editor.documents[1]).toBe(second);

  await act(() => tabs[1].click());
  expect(textarea.value).toBe('second');
  await act(() => tabs[0].click());
  expect(textarea.value).toBe('first edited');
});

test('dispatched edits update the displayed text', async () => {
  openDocuments();
  const documentId = store.getState().editor.activeDocumentId!;
  await renderApp();

  await act(() =>
    store.dispatch(documentEdited({ documentId, text: 'updated externally' })),
  );

  expect(container.querySelector('textarea')!.value).toBe('updated externally');
});

test('file-open events populate Redux state and the editor, and subscriptions are cleaned up', async () => {
  await renderApp();
  expect(container.textContent).toContain('Open a file');
  expect(container.querySelector('textarea')).toBeNull();
  expect(fileListeners.size).toBe(1);

  await act(() => {
    fileListeners.forEach((listener) =>
      listener({
        filePath: '/opened.txt',
        fileName: 'opened.txt',
        encoding: 'utf-8',
        text: 'opened via IPC',
      }),
    );
  });

  expect(store.getState().editor.documents).toHaveLength(1);
  expect(container.querySelector('textarea')!.value).toBe('opened via IPC');
  expect(container.querySelector('[role="tab"]')!.textContent).toBe(
    'opened.txt',
  );

  await act(() => root.render(null));
  expect(fileListeners.size).toBe(0);
});
