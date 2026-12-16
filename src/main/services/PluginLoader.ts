import { readdir, realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import type { PluginScript } from '../../shared/ipc/plugins';
import type { PluginManifest } from '../../shared/plugins/LanguagePlugin';
import { FileService } from './FileService';

const fileService = new FileService();

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

const isNonEmptyStringList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.length > 0 && value.every(isNonEmptyString);

const isOutsideFolder = (relativePath: string) =>
  relativePath === '..' ||
  relativePath.startsWith(`..${path.sep}`) ||
  path.isAbsolute(relativePath);

function parseManifest(text: string): PluginManifest {
  const value: unknown = JSON.parse(text);
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('manifest.json must contain an object');

  const { pluginId, name, version, languageIds, fileExtensions, entryPoint } =
    value as Record<string, unknown>;

  if (!isNonEmptyString(pluginId))
    throw new Error('pluginId must be a non-empty string');
  if (!isNonEmptyString(name))
    throw new Error('name must be a non-empty string');
  if (!isNonEmptyString(version))
    throw new Error('version must be a non-empty string');
  if (!isNonEmptyStringList(languageIds))
    throw new Error('languageIds must be a non-empty list of strings');
  if (!isNonEmptyStringList(fileExtensions))
    throw new Error(
      'fileExtensions must be a non-empty list of file extensions',
    );
  if (
    !isNonEmptyString(entryPoint) ||
    path.win32.parse(entryPoint).root ||
    isOutsideFolder(path.normalize(entryPoint))
  )
    throw new Error(
      'entryPoint must be a relative path inside the plugin folder',
    );

  return {
    pluginId: pluginId.trim(),
    name: name.trim(),
    version: version.trim(),
    languageIds: languageIds.map((id) => id.trim()),
    fileExtensions: fileExtensions.map((extension) => extension.trim()),
    entryPoint,
  };
}

async function readPluginFile(
  folder: string,
  fileName: string,
): Promise<string> {
  const file = await realpath(path.join(folder, fileName));
  // Check the resolved path too, since a symlink can point outside the folder.
  if (isOutsideFolder(path.relative(folder, file)))
    throw new Error(`${fileName} points outside the plugin folder`);
  if (!(await stat(file)).isFile())
    throw new Error(`${fileName} must be a file`);
  return (await fileService.read(file)).text;
}

export async function readPlugins(directory: string): Promise<PluginScript[]> {
  const entries = await readdir(directory, { withFileTypes: true }).catch(
    (error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return [];
      throw error;
    },
  );
  const plugins: PluginScript[] = [];

  // Keep the extension priority stable across scans.
  entries.sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    try {
      const folder = await realpath(path.join(directory, entry.name));
      const manifest = parseManifest(
        await readPluginFile(folder, 'manifest.json'),
      );
      const source = await readPluginFile(folder, manifest.entryPoint);
      plugins.push({ manifest, source });
    } catch (error) {
      console.warn(`Skipping plugin folder "${entry.name}":`, error);
    }
  }
  return plugins;
}
