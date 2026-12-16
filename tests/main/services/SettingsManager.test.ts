import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { SettingsManager } from '../../../src/main/services/SettingsManager';
import {
  DEFAULT_SETTINGS,
  InvalidSettingError,
} from '../../../src/shared/models/Settings';

let dir: string;
let file: string;

beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), 'notepad-settings-'));
  file = path.join(dir, 'settings.json');
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

test('uses defaults when settings.json is missing', async () => {
  const manager = new SettingsManager(file);

  expect(await manager.load()).toEqual(DEFAULT_SETTINGS);
});

test('uses defaults when settings.json is not valid JSON', async () => {
  await writeFile(file, '{ this is not json');
  const manager = new SettingsManager(file);

  expect(await manager.load()).toEqual(DEFAULT_SETTINGS);
});

test('update saves the file, and a new manager loads it back', async () => {
  await new SettingsManager(file).update('fontSize', 20);

  const saved = JSON.parse(await readFile(file, 'utf8'));
  expect(saved.fontSize).toBe(20);
  expect((await new SettingsManager(file).load()).fontSize).toBe(20);
});

test('update rejects an invalid value and keeps the old one', async () => {
  const manager = new SettingsManager(file);

  await expect(manager.update('fontSize', 0)).rejects.toBeInstanceOf(
    InvalidSettingError,
  );
  expect(manager.get().fontSize).toBe(DEFAULT_SETTINGS.fontSize);
});

test('save creates the folder if it does not exist', async () => {
  const nested = path.join(dir, 'new-folder', 'settings.json');

  await new SettingsManager(nested).update('theme', 'dark');

  expect(JSON.parse(await readFile(nested, 'utf8')).theme).toBe('dark');
});

test('fast updates in a row all end up in the file', async () => {
  const manager = new SettingsManager(file);

  await Promise.all([
    manager.update('fontSize', 10),
    manager.update('tabSize', 2),
    manager.update('fontSize', 11),
  ]);

  const saved = JSON.parse(await readFile(file, 'utf8'));
  expect(saved.fontSize).toBe(11);
  expect(saved.tabSize).toBe(2);
});
