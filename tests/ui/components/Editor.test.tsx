// @vitest-environment jsdom

import { act, StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { MenuCommand } from '../../../src/shared/ipc/menu';
import {
  activeDocumentChanged,
  documentEdited,
  fileOpened,
} from '../../../src/shared/store/editor/editorSlice';
import { reloadPlugins } from '../../../src/shared/store/pluginThunks';
import { createAppStore, type AppStore } from '../../../src/shared/store/store';
import App from '../../../src/ui/App';
import { createFakeFileApi } from '../../helpers/fakeFileApi';

let container: HTMLDivElement;
let root: Root;
let store: AppStore;
let fileApi: ReturnType<typeof createFakeFileApi>;
const menuListeners = new Set<(command: MenuCommand) => void>();

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn();
      disconnect = vi.fn();
    },
  );
  fileApi = createFakeFileApi();
  vi.stubGlobal('api', {
    ...fileApi,
    onMenuCommand: (listener: (command: MenuCommand) => void) => {
      menuListeners.add(listener);
      return () => menuListeners.delete(listener);
    },
    onCloseRequested: () => () => {},
    confirmClose: vi.fn(),
  });
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  store = createAppStore(fileApi);
});

afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
  menuListeners.clear();
  vi.unstubAllGlobals();
});

async function sendMenuCommand(command: MenuCommand) {
  await act(async () => {
    menuListeners.forEach((listener) => listener(command));
  });
}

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

test('the plugin manager menu command opens the dialog with no document open', async () => {
  await renderApp();
  const dialog = container.querySelector('dialog')!;
  const showModal = vi.fn();
  dialog.showModal = showModal;

  await sendMenuCommand('openPluginManager');

  expect(showModal).toHaveBeenCalledOnce();
});

describe('validation', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // Runs `action`, then the validation it schedules.
  async function andValidate(action: () => void) {
    await act(() => {
      action();
      vi.advanceTimersByTime(300);
    });
  }

  // Loads the plugins, renders the app, then opens and validates a file.
  async function openAndValidate(fileName: string, text: string) {
    await store.dispatch(reloadPlugins()).unwrap();
    await renderApp();
    await andValidate(() =>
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
  }

  test('a plugin failure shows a dismissible notification in the editor', async () => {
    store = createAppStore({
      ...fileApi,
      readPlugins: async () => [
        {
          manifest: {
            pluginId: 'example',
            name: 'Example',
            version: '1.0.0',
            languageIds: ['example'],
            fileExtensions: ['.example'],
            entryPoint: 'plugin.js',
          },
          source: `
            export function tokenize() { return []; }
            export function validate() { throw new Error('Invalid plugin result'); }
          `,
        },
      ],
    });
    await openAndValidate('test.example', 'sample');

    const notification = container.querySelector('.alert');
    expect(notification?.textContent).toContain(
      'Validation failed for "test.example". Invalid plugin result',
    );
    await act(() => notification!.querySelector('button')!.click());
    expect(container.querySelector('.alert')).toBeNull();
  });

  test('validation errors are underlined until the code is fixed', async () => {
    await openAndValidate('test.js', 'varr x = 1');

    const underlined = container.querySelectorAll('.decoration-wavy');
    expect([...underlined].map((span) => span.textContent)).toEqual(['varr']);
    expect(container.querySelector('footer')?.textContent).toBe(
      'Syntax errors: 1Punctuation errors: 0',
    );

    const { documentId } = store.getState().editor.documents[0];
    await andValidate(() =>
      store.dispatch(documentEdited({ documentId, text: 'var x = 1' })),
    );

    expect(container.querySelector('.decoration-wavy')).toBeNull();
    expect(container.querySelector('footer')?.textContent).toContain(
      'Syntax errors: 0',
    );
  });

  test('files without a language plugin have no error counters', async () => {
    await openAndValidate('notes.txt', 'varr x = 1');

    expect(container.querySelector('textarea')).not.toBeNull();
    expect(container.querySelector('footer')).toBeNull();
  });
});

function openDocuments() {
  store.dispatch(
    fileOpened({
      filePath: '/first.txt',
      fileName: 'first.txt',
      encoding: 'utf-8',
      lineEnding: 'lf',
      hasBom: false,
      text: 'first',
    }),
  );
  store.dispatch(
    fileOpened({
      filePath: '/second.txt',
      fileName: 'second.txt',
      encoding: 'utf-8',
      lineEnding: 'lf',
      hasBom: false,
      text: 'second',
    }),
  );
}

test('each pane displays its document and focusing a pane selects it for editing', async () => {
  openDocuments();
  const [first, second] = store.getState().editor.documents;
  await renderApp();
  const [firstEditor, secondEditor] = container.querySelectorAll('textarea');
  expect(firstEditor.value).toBe('first');
  expect(secondEditor.value).toBe('second');
  expect(store.getState().editor.activeDocumentId).toBe(second.documentId);

  await act(() => firstEditor.focus());
  expect(store.getState().editor.activeDocumentId).toBe(first.documentId);

  await act(() => {
    const setValue = Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      'value',
    )!.set!;
    setValue.call(firstEditor, 'first edited');
    firstEditor.dispatchEvent(new Event('input', { bubbles: true }));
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

  await act(() => secondEditor.focus());
  expect(store.getState().editor.activeDocumentId).toBe(second.documentId);
  expect(firstEditor.value).toBe('first edited');
  expect(secondEditor.value).toBe('second');
});

test('dispatched edits update the corresponding pane', async () => {
  openDocuments();
  const documentId = store.getState().editor.activeDocumentId!;
  await renderApp();

  await act(() =>
    store.dispatch(documentEdited({ documentId, text: 'updated externally' })),
  );

  const [firstEditor, secondEditor] = container.querySelectorAll('textarea');
  expect(firstEditor.value).toBe('first');
  expect(secondEditor.value).toBe('updated externally');
});

test('the menu open command opens a file through the file API, and subscriptions are cleaned up', async () => {
  fileApi.openFile.mockResolvedValue({
    ok: true,
    value: {
      filePath: '/opened.txt',
      fileName: 'opened.txt',
      encoding: 'utf-8',
      lineEnding: 'lf',
      hasBom: false,
      text: 'opened via IPC',
    },
  });
  await renderApp();
  expect(container.textContent).toContain('Open a file');
  expect(container.querySelector('textarea')).toBeNull();
  expect(menuListeners.size).toBe(1);

  await sendMenuCommand('open');

  expect(fileApi.openFile).toHaveBeenCalledTimes(1);
  expect(store.getState().editor.documents).toHaveLength(1);
  expect(container.querySelector('textarea')!.value).toBe('opened via IPC');
  expect(container.querySelector('[title="/opened.txt"]')!.textContent).toBe(
    'opened.txt',
  );

  await act(() => root.render(null));
  expect(menuListeners.size).toBe(0);
});

test('the Settings menu opens the settings dialog', async () => {
  await renderApp();
  expect(container.querySelector('.modal-open')).toBeNull();

  await sendMenuCommand('settings');

  expect(container.querySelector('.modal-open')).not.toBeNull();
});

test('menu save commands act on the document that is active at that moment', async () => {
  openDocuments();
  const [first] = store.getState().editor.documents;
  await renderApp();

  await sendMenuCommand('save');
  expect(fileApi.saveFile).toHaveBeenLastCalledWith('/second.txt', 'second');

  await act(() => store.dispatch(activeDocumentChanged(first.documentId)));
  await sendMenuCommand('saveAs');
  expect(fileApi.saveFileAs).toHaveBeenLastCalledWith('first', 'first.txt');
});

test('menu save commands do nothing when no document is open', async () => {
  await renderApp();

  await sendMenuCommand('save');
  await sendMenuCommand('saveAs');

  expect(fileApi.saveFile).not.toHaveBeenCalled();
  expect(fileApi.saveFileAs).not.toHaveBeenCalled();
});

test('menu undo and redo act once on the currently active document', async () => {
  openDocuments();
  const [first, second] = store.getState().editor.documents;
  store.dispatch(
    documentEdited({ documentId: first.documentId, text: 'first!' }),
  );
  store.dispatch(
    documentEdited({ documentId: second.documentId, text: 'second!' }),
  );
  store.dispatch(
    documentEdited({ documentId: second.documentId, text: 'second!!' }),
  );
  await renderApp();
  const [firstEditor, secondEditor] = container.querySelectorAll('textarea');

  await sendMenuCommand('undo');
  expect(firstEditor.value).toBe('first!');
  expect(secondEditor.value).toBe('second!');
  expect(store.getState().editor.documents[1].revision).toBe(1);

  await act(() => store.dispatch(activeDocumentChanged(first.documentId)));
  await sendMenuCommand('undo');
  expect(firstEditor.value).toBe('first');
  await sendMenuCommand('redo');
  expect(firstEditor.value).toBe('first!');
  expect(secondEditor.value).toBe('second!');

  await act(() => store.dispatch(activeDocumentChanged(second.documentId)));
  await sendMenuCommand('redo');
  expect(secondEditor.value).toBe('second!!');
  expect(store.getState().editor.documents[1].revision).toBe(2);
});

test('menu undo and redo do nothing when no document is open', async () => {
  await renderApp();
  const snapshot = store.getState();

  await sendMenuCommand('undo');
  await sendMenuCommand('redo');

  expect(store.getState()).toBe(snapshot);
  expect(container.querySelector('textarea')).toBeNull();
});

test('repeated undo after a line deletion does not alternate between deleting and restoring it', async () => {
  const original = 'first\nsecond\nthird';
  const deleted = 'first\nthird';
  store.dispatch(
    fileOpened({
      filePath: '/lines.txt',
      fileName: 'lines.txt',
      encoding: 'utf-8',
      lineEnding: 'lf',
      hasBom: false,
      text: original,
    }),
  );
  await renderApp();
  const textarea = container.querySelector('textarea')!;

  await act(() => {
    const setValue = Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      'value',
    )!.set!;
    setValue.call(textarea, deleted);
    textarea.dispatchEvent(
      new InputEvent('input', {
        bubbles: true,
        inputType: 'deleteContentForward',
      }),
    );
  });
  expect(textarea.value).toBe(deleted);

  for (let i = 0; i < 3; i++) {
    await sendMenuCommand('undo');
    expect(textarea.value).toBe(original);
    expect(store.getState().editor.documents[0].revision).toBe(0);
  }

  await sendMenuCommand('redo');
  expect(textarea.value).toBe(deleted);
  expect(store.getState().editor.documents[0].revision).toBe(1);
});

test('undo and redo select the text they changed', async () => {
  store.dispatch(
    fileOpened({
      filePath: '/caret.txt',
      fileName: 'caret.txt',
      encoding: 'utf-8',
      lineEnding: 'lf',
      hasBom: false,
      text: 'first\nthird',
    }),
  );
  await renderApp();
  const textarea = container.querySelector('textarea')!;

  await act(() => {
    const setValue = Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      'value',
    )!.set!;
    setValue.call(textarea, 'first\nsecond\nthird');
    textarea.setSelectionRange(13, 13);
    textarea.dispatchEvent(new InputEvent('input', { bubbles: true }));
  });
  expect(textarea.selectionStart).toBe(13);

  await sendMenuCommand('undo');
  expect(textarea.value).toBe('first\nthird');
  expect(textarea.selectionStart).toBe(6);
  expect(textarea.selectionEnd).toBe(6);

  await sendMenuCommand('redo');
  expect(textarea.value).toBe('first\nsecond\nthird');
  expect(textarea.selectionStart).toBe(6);
  expect(textarea.selectionEnd).toBe(13);
});

test('failed file actions show the error message', async () => {
  const alert = vi.fn();
  vi.stubGlobal('alert', alert);
  fileApi.openFile.mockResolvedValue({
    ok: false,
    error: { code: 'NOT_UTF8', message: 'file is not valid UTF-8 text' },
  });
  await renderApp();

  await sendMenuCommand('open');

  expect(alert).toHaveBeenCalledWith('file is not valid UTF-8 text');
  expect(store.getState().editor.documents).toHaveLength(0);
});

describe('Tab key indentation', () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['requestAnimationFrame', 'cancelAnimationFrame'],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test.each([
    {
      name: 'an empty document',
      text: '',
      start: 0,
      end: 0,
      expected: '    ',
    },
    {
      name: 'the start of the text',
      text: 'hello',
      start: 0,
      end: 0,
      expected: '    hello',
    },
    {
      name: 'the middle of the text',
      text: 'hello',
      start: 2,
      end: 2,
      expected: 'he    llo',
    },
    {
      name: 'the end of the text',
      text: 'hello',
      start: 5,
      end: 5,
      expected: 'hello    ',
    },
    {
      name: 'a selected range',
      text: 'hello world',
      start: 2,
      end: 8,
      expected: 'he    rld',
    },
    {
      name: 'the entire selected text',
      text: 'hello',
      start: 0,
      end: 5,
      expected: '    ',
    },
    {
      name: 'a selection spanning multiple lines',
      text: 'first\nsecond\nthird',
      start: 3,
      end: 15,
      expected: 'fir    ird',
    },
  ])(
    'inserts four spaces at $name and places the caret after them',
    async ({ text, start, end, expected }) => {
      store.dispatch(
        fileOpened({
          filePath: '/indent.txt',
          fileName: 'indent.txt',
          encoding: 'utf-8',
          lineEnding: 'lf',
          hasBom: false,
          text,
        }),
      );
      await renderApp();
      const textarea = container.querySelector('textarea')!;
      textarea.focus();
      textarea.setSelectionRange(start, end);
      const event = new KeyboardEvent('keydown', {
        key: 'Tab',
        bubbles: true,
        cancelable: true,
      });

      await act(() => {
        textarea.dispatchEvent(event);
      });

      expect(event.defaultPrevented).toBe(true);
      expect(textarea.value).toBe(expected);
      const [document] = store.getState().editor.documents;
      expect(document.textBuffer.getText()).toBe(expected);
      expect(document).toMatchObject({ isDirty: true, revision: 1 });

      await act(() => vi.advanceTimersToNextFrame());

      expect(textarea.selectionStart).toBe(start + 4);
      expect(textarea.selectionEnd).toBe(start + 4);
      expect(window.document.activeElement).toBe(textarea);
    },
  );
});
