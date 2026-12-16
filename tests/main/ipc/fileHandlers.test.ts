import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { IpcChannels } from '../../../src/shared/ipc/channels';
import type { FileApi } from '../../../src/shared/ipc/files';

// Electron does not run in tests, so the handlers get a fake ipcMain and
// dialog. The real FileService reads and writes a temp folder.
const electron = vi.hoisted(() => ({
  handlers: new Map<string, (event: unknown, ...args: unknown[]) => unknown>(),
  showOpenDialog: vi.fn(),
  showSaveDialog: vi.fn(),
}));

vi.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, handler: (...args: unknown[]) => unknown) =>
      electron.handlers.set(channel, handler),
  },
  dialog: {
    showOpenDialog: electron.showOpenDialog,
    showSaveDialog: electron.showSaveDialog,
  },
  BrowserWindow: { fromWebContents: () => null },
}));

const { registerFileHandlers } =
  await import('../../../src/main/ipc/fileHandlers');
const { FileService } = await import('../../../src/main/services/FileService');

// Calls a handler the way the preload script would.
const invoke = <K extends keyof FileApi>(
  channel: string,
  ...args: Parameters<FileApi[K]>
) =>
  electron.handlers.get(channel)!({ sender: {} }, ...args) as ReturnType<
    FileApi[K]
  >;

let dir: string;

beforeAll(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), 'notepad-file-handlers-'));
  registerFileHandlers(new FileService());
});

afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

beforeEach(() => {
  electron.showOpenDialog.mockReset();
  electron.showSaveDialog.mockReset();
});

test('cancelling the open dialog returns null', async () => {
  electron.showOpenDialog.mockResolvedValue({ canceled: true, filePaths: [] });

  expect(await invoke<'openFile'>(IpcChannels.OpenFile)).toEqual({
    ok: true,
    value: null,
  });
});

test('opening a file returns its text and allows saving to it', async () => {
  const filePath = path.join(dir, 'opened.txt');
  await writeFile(filePath, 'from disk');
  electron.showOpenDialog.mockResolvedValue({
    canceled: false,
    filePaths: [filePath],
  });

  expect(await invoke<'openFile'>(IpcChannels.OpenFile)).toEqual({
    ok: true,
    value: {
      filePath,
      fileName: 'opened.txt',
      encoding: 'utf-8',
      text: 'from disk',
      lineEnding: 'lf',
      hasBom: false,
    },
  });

  expect(
    await invoke<'saveFile'>(IpcChannels.SaveFile, filePath, 'changed'),
  ).toEqual({ ok: true, value: undefined });
  expect(await readFile(filePath, 'utf-8')).toBe('changed');
});

test('a failed open returns the error code instead of throwing', async () => {
  electron.showOpenDialog.mockResolvedValue({
    canceled: false,
    filePaths: [path.join(dir, 'missing.txt')],
  });

  const result = await invoke<'openFile'>(IpcChannels.OpenFile);

  expect(result).toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } });
});

test('saving to a path no dialog returned is refused', async () => {
  const filePath = path.join(dir, 'not-allowed.txt');

  const result = await invoke<'saveFile'>(
    IpcChannels.SaveFile,
    filePath,
    'text',
  );

  expect(result).toMatchObject({ ok: false, error: { code: 'NOT_ALLOWED' } });
  await expect(readFile(filePath)).rejects.toThrow();
});

test('a path that only looks like an allowed one is refused', async () => {
  const filePath = path.join(dir, 'save-as.txt');
  electron.showSaveDialog.mockResolvedValue({ canceled: false, filePath });
  await invoke<'saveFileAs'>(IpcChannels.SaveFileAs, 'first');

  const sibling = path.join(dir, 'save-as.txt.bak');
  const result = await invoke<'saveFile'>(
    IpcChannels.SaveFile,
    sibling,
    'text',
  );

  expect(result).toMatchObject({ ok: false, error: { code: 'NOT_ALLOWED' } });
});

test('cancelling Save As returns null and writes nothing', async () => {
  electron.showSaveDialog.mockResolvedValue({ canceled: true, filePath: '' });

  const result = await invoke<'saveFileAs'>(
    IpcChannels.SaveFileAs,
    'text',
    'draft.txt',
  );

  expect(result).toEqual({ ok: true, value: null });
  expect(electron.showSaveDialog).toHaveBeenCalledWith({
    defaultPath: 'draft.txt',
  });
});

test('Save As writes the file and allows saving to it later', async () => {
  const filePath = path.join(dir, 'nested', '..', 'saved.txt');
  electron.showSaveDialog.mockResolvedValue({ canceled: false, filePath });

  expect(await invoke<'saveFileAs'>(IpcChannels.SaveFileAs, 'first')).toEqual({
    ok: true,
    value: { filePath, fileName: 'saved.txt' },
  });
  expect(await readFile(path.join(dir, 'saved.txt'), 'utf-8')).toBe('first');

  // The same file written by a differently spelled path is still allowed.
  const result = await invoke<'saveFile'>(
    IpcChannels.SaveFile,
    path.join(dir, 'saved.txt'),
    'second',
  );
  expect(result).toEqual({ ok: true, value: undefined });
  expect(await readFile(path.join(dir, 'saved.txt'), 'utf-8')).toBe('second');
});

// Calls a handler with arguments the preload types would not allow, the way
// injected code in the renderer could.
const invokeUntyped = (channel: string, ...args: unknown[]) =>
  electron.handlers.get(channel)!({ sender: {} }, ...args) as Promise<unknown>;

test('saving with arguments that are not strings is refused', async () => {
  const filePath = path.join(dir, 'typed.txt');
  electron.showSaveDialog.mockResolvedValue({ canceled: false, filePath });
  await invoke<'saveFileAs'>(IpcChannels.SaveFileAs, 'original');

  for (const args of [
    [{ path: filePath }, 'text'],
    [filePath, { text: 'object' }],
    [filePath],
  ]) {
    expect(await invokeUntyped(IpcChannels.SaveFile, ...args)).toMatchObject({
      ok: false,
      error: { code: 'INVALID_ARGUMENT' },
    });
  }
  expect(await readFile(filePath, 'utf-8')).toBe('original');
});

test('Save As refuses arguments of the wrong type without showing the dialog', async () => {
  for (const args of [
    [42, 'draft.txt'],
    ['text', { name: 'x' }],
    ['text', null],
  ]) {
    expect(await invokeUntyped(IpcChannels.SaveFileAs, ...args)).toMatchObject({
      ok: false,
      error: { code: 'INVALID_ARGUMENT' },
    });
  }
  expect(electron.showSaveDialog).not.toHaveBeenCalled();
});

test('Save As without a suggested name opens the dialog with no default', async () => {
  electron.showSaveDialog.mockResolvedValue({ canceled: true, filePath: '' });

  expect(await invoke<'saveFileAs'>(IpcChannels.SaveFileAs, 'text')).toEqual({
    ok: true,
    value: null,
  });
  expect(electron.showSaveDialog).toHaveBeenCalledWith({
    defaultPath: undefined,
  });
});
