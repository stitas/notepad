import { afterEach, expect, test, vi } from 'vitest';
import {
  fileOpened,
  selectActiveDocument,
} from '../../../src/shared/store/editor/editorSlice';
import { selectPlugins } from '../../../src/shared/store/plugins/pluginsSlice';
import {
  reloadPlugins,
  setPluginEnabled,
} from '../../../src/shared/store/pluginThunks';
import { createAppStore } from '../../../src/shared/store/store';
import { createFakeFileApi } from '../../helpers/fakeFileApi';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test('reload publishes bundled and third-party plugins together and updates open documents', async () => {
  vi.useFakeTimers();
  const token = { line: 0, startCol: 0, endCol: 3, tokenType: 'keyword' };
  const readPlugins = vi.fn(async () => [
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
        export function tokenize() { return [${JSON.stringify(token)}]; }
        export function validate() { return []; }
      `,
    },
  ]);
  const store = createAppStore({ ...createFakeFileApi(), readPlugins });
  store.dispatch(
    fileOpened({
      filePath: '/test.example',
      fileName: 'test.example',
      encoding: 'utf-8',
      lineEnding: 'lf',
      hasBom: false,
      text: 'abc',
    }),
  );

  const firstReload = store.dispatch(reloadPlugins()).unwrap();
  const secondReload = store.dispatch(reloadPlugins()).unwrap();
  expect(selectPlugins(store.getState())).toEqual([]);
  await Promise.all([firstReload, secondReload]);
  expect(readPlugins).toHaveBeenCalledOnce();
  expect(
    selectPlugins(store.getState()).map(({ manifest }) => manifest.pluginId),
  ).toEqual(['json', 'markdown', 'javascript', 'example']);
  vi.runAllTimers();
  expect(selectActiveDocument(store.getState())?.tokens).toEqual([token]);

  await store
    .dispatch(setPluginEnabled({ pluginId: 'example', enabled: false }))
    .unwrap();
  vi.runAllTimers();
  expect(selectActiveDocument(store.getState())?.tokens).toEqual([]);
  expect(selectPlugins(store.getState())).toContainEqual({
    manifest: expect.objectContaining({ pluginId: 'example' }),
    enabled: false,
  });
});

test('reload skips a plugin that times out and loads the next plugin', async () => {
  vi.useFakeTimers();
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const exports = `
    export function tokenize() { return []; }
    export function validate() { return []; }
  `;
  const readPlugins = async () =>
    ['pending', 'ready'].map((pluginId) => ({
      manifest: {
        pluginId,
        name: pluginId,
        version: '1.0.0',
        languageIds: [pluginId],
        fileExtensions: [`.${pluginId}`],
        entryPoint: 'plugin.js',
      },
      source:
        pluginId === 'pending'
          ? `${exports}\nawait new Promise(() => {});`
          : exports,
    }));
  const store = createAppStore({ ...createFakeFileApi(), readPlugins });

  const reload = store.dispatch(reloadPlugins()).unwrap();
  await vi.advanceTimersByTimeAsync(6999);
  expect(warn).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  await reload;

  expect(warn).toHaveBeenCalledExactlyOnceWith(
    'Skipping plugin "pending": could not load plugin.js',
    expect.objectContaining({ message: 'Plugin load timed out' }),
  );
  expect(
    selectPlugins(store.getState()).map(({ manifest }) => manifest.pluginId),
  ).toEqual(['json', 'markdown', 'javascript', 'ready']);
});

test('a failed startup scan still loads the bundled plugins', async () => {
  const error = new Error('Could not read the plugins folder');
  const readPlugins = vi.fn().mockRejectedValue(error);
  const store = createAppStore({ ...createFakeFileApi(), readPlugins });

  await expect(store.dispatch(reloadPlugins()).unwrap()).rejects.toMatchObject({
    message: error.message,
  });
  expect(
    selectPlugins(store.getState()).map(({ manifest }) => manifest.pluginId),
  ).toEqual(['json', 'markdown', 'javascript']);
});
