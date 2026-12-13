import { expect, test } from 'vitest';
import type { LanguagePlugin } from '../../../src/shared/plugins/LanguagePlugin';
import { PluginManager } from '../../../src/shared/plugins/PluginManager';

const fakePlugin = (
  pluginId: string,
  fileExtensions: string[],
  languageIds = [pluginId],
): LanguagePlugin => ({
  getManifest: () => ({
    pluginId,
    name: `${pluginId} plugin`,
    version: '1.0.0',
    languageIds,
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

  expect(manager.getPluginForExtension('.json')).toBe(json);
  expect(manager.getPluginForExtension('JSON')).toBe(json);
  expect(manager.list()).toEqual([json]);
});

test('unknown extensions return no plugin and plaintext', () => {
  const manager = new PluginManager();
  manager.registerPlugin(fakePlugin('json', ['.json']));

  expect(manager.getPluginForExtension('.xyz')).toBeUndefined();
  expect(manager.getLanguageIdForFile('notes.txt')).toBe('plaintext');
  expect(manager.getLanguageIdForFile('Makefile')).toBe('plaintext');
  expect(manager.getLanguageIdForFile('.gitignore')).toBe('plaintext');
});

test('gives the language id for a file name', () => {
  const manager = new PluginManager();
  manager.registerPlugin(fakePlugin('js', ['.js', '.mjs'], ['javascript']));

  expect(manager.getLanguageIdForFile('app.min.MJS')).toBe('javascript');
});

test('a disabled plugin is not used', () => {
  const manager = new PluginManager();
  manager.registerPlugin(fakePlugin('json', ['.json']));
  manager.setEnabled('json', false);

  expect(manager.isEnabled('json')).toBe(false);
  expect(manager.getPluginForExtension('.json')).toBeUndefined();
  expect(manager.getLanguageIdForFile('data.json')).toBe('plaintext');

  manager.setEnabled('json', true);
  expect(manager.getPluginForExtension('.json')).toBeDefined();
});

test('the plugin registered last wins an extension', () => {
  const manager = new PluginManager();
  manager.registerPlugin(fakePlugin('bundled-js', ['.js']));
  const custom = fakePlugin('custom-js', ['.js']);
  manager.registerPlugin(custom);

  expect(manager.getPluginForExtension('.js')).toBe(custom);
});

test('registering the same id twice or toggling an unknown id throws', () => {
  const manager = new PluginManager();
  manager.registerPlugin(fakePlugin('json', ['.json']));

  expect(() => manager.registerPlugin(fakePlugin('json', ['.json']))).toThrow();
  expect(() => manager.setEnabled('missing', false)).toThrow();
});
