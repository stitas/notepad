import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { readPlugins } from '../../../src/main/services/PluginLoader';

const manifest = {
  pluginId: 'example',
  name: 'Example',
  version: '1.0.0',
  languageIds: ['example'],
  fileExtensions: ['.example'],
  entryPoint: 'plugin.js',
};
const source = 'export function tokenize() { return []; }';
let directory: string;

beforeEach(async () => {
  directory = await mkdtemp(path.join(os.tmpdir(), 'notepad-plugins-'));
});

afterEach(async () => {
  vi.restoreAllMocks();
  await rm(directory, { recursive: true, force: true });
});

async function writePlugin(name: string, value: unknown, script?: string) {
  const folder = path.join(directory, name);
  await mkdir(folder);
  await writeFile(path.join(folder, 'manifest.json'), JSON.stringify(value));
  if (script !== undefined)
    await writeFile(path.join(folder, 'plugin.js'), script);
}

test('a missing plugins directory starts with no third-party plugins', async () => {
  expect(await readPlugins(path.join(directory, 'missing'))).toEqual([]);
});

test('a filename starting with two dots is allowed inside the plugin folder', async () => {
  const hiddenEntry = { ...manifest, entryPoint: '..plugin.js' };
  await writePlugin('valid', hiddenEntry);
  await writeFile(
    path.join(directory, 'valid', hiddenEntry.entryPoint),
    source,
  );

  expect(await readPlugins(directory)).toEqual([
    { manifest: hiddenEntry, source },
  ]);
});

test('skips bad manifests and missing scripts while loading valid neighbors', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  await mkdir(path.join(directory, 'no-manifest'));
  await writePlugin('invalid-version', { ...manifest, version: 1 }, source);
  await writePlugin(
    'invalid-extensions',
    { ...manifest, fileExtensions: [] },
    source,
  );
  await writePlugin('escaping-entry', {
    ...manifest,
    entryPoint: '../plugin.js',
  });
  await writePlugin('missing-script', manifest);
  await writePlugin('valid', manifest, source);

  expect(await readPlugins(directory)).toEqual([{ manifest, source }]);
  expect(
    warn.mock.calls.map(([folder, error]) => [folder, error.message]),
  ).toEqual([
    [
      'Skipping plugin folder "escaping-entry":',
      expect.stringContaining('entryPoint'),
    ],
    [
      'Skipping plugin folder "invalid-extensions":',
      expect.stringContaining('fileExtensions'),
    ],
    [
      'Skipping plugin folder "invalid-version":',
      expect.stringContaining('version'),
    ],
    [
      'Skipping plugin folder "missing-script":',
      expect.stringContaining('plugin.js'),
    ],
    [
      'Skipping plugin folder "no-manifest":',
      expect.stringContaining('manifest.json'),
    ],
  ]);
});
