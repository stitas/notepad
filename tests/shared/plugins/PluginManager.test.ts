import { expect, test } from 'vitest';
import type { LanguagePlugin } from '../../../src/shared/plugins/LanguagePlugin';
import { PluginManager } from '../../../src/shared/plugins/PluginManager';

const fakePlugin = (
  pluginId: string,
  fileExtensions: string[],
): LanguagePlugin => ({
  getManifest: () => ({
    pluginId,
    name: `${pluginId} plugin`,
    version: '1.0.0',
    languageIds: [pluginId],
    fileExtensions,
    entryPoint: 'index.js',
  }),
  tokenize: () => [],
  validate: () => [],
});

test('finds a registered plugin by extension', () => {
  const manager = new PluginManager();
  const json = fakePlugin('json', ['.json']);
  manager.registerPlugin(json);

  expect(manager.getPluginForFile('data.json')).toBe(json);
  expect(manager.getPluginForFile('data.JSON')).toBe(json);
  expect(manager.list()).toEqual([json]);
});

test('returns no plugin when the file has no registered extension', () => {
  const manager = new PluginManager();
  manager.registerPlugin(fakePlugin('json', ['.json']));

  expect(manager.getPluginForFile('notes.txt')).toBeUndefined();
  expect(manager.getPluginForFile('Makefile')).toBeUndefined();
  expect(manager.getPluginForFile('.json')).toBeUndefined();
});

test('uses the final extension of a file name', () => {
  const manager = new PluginManager();
  const js = fakePlugin('js', ['.js', '.mjs']);
  manager.registerPlugin(js);

  expect(manager.getPluginForFile('app.min.MJS')).toBe(js);
});

test('a disabled plugin is not used', () => {
  const manager = new PluginManager();
  const json = fakePlugin('json', ['.json']);
  manager.registerPlugin(json);
  manager.setEnabled('json', false);

  expect(manager.isEnabled('json')).toBe(false);
  expect(manager.getPluginForFile('data.json')).toBeUndefined();

  manager.setEnabled('json', true);
  expect(manager.getPluginForFile('data.json')).toBe(json);
});

test('the plugin registered last wins an extension', () => {
  const manager = new PluginManager();
  manager.registerPlugin(fakePlugin('bundled-js', ['.js']));
  const custom = fakePlugin('custom-js', ['.js']);
  manager.registerPlugin(custom);

  expect(manager.getPluginForFile('app.js')).toBe(custom);
});

test('registering the same id twice or toggling an unknown id throws', () => {
  const manager = new PluginManager();
  manager.registerPlugin(fakePlugin('json', ['.json']));

  expect(() => manager.registerPlugin(fakePlugin('json', ['.json']))).toThrow();
  expect(() => manager.setEnabled('missing', false)).toThrow();
});

test('replacing plugins rebuilds the extension index and preserves disabled ids', () => {
  const manager = new PluginManager();
  manager.registerPlugin(fakePlugin('custom', ['.old']));
  manager.setEnabled('custom', false);

  const replacement = fakePlugin('custom', ['.new']);
  manager.replaceAll([replacement]);
  expect(manager.list()).toEqual([replacement]);
  expect(manager.isEnabled('custom')).toBe(false);
  expect(manager.getPluginForFile('example.new')).toBeUndefined();

  manager.setEnabled('custom', true);
  expect(manager.getPluginForFile('example.old')).toBeUndefined();
  expect(manager.getPluginForFile('example.new')).toBe(replacement);
});
