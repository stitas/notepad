import { vi } from 'vitest';
import type { FileApi } from '../../src/shared/ipc/files';

/** A FileApi whose methods are mocks. By default every dialog is cancelled. */
export const createFakeFileApi = () => ({
  openFile: vi.fn<FileApi['openFile']>(async () => ({ ok: true, value: null })),
  saveFile: vi.fn<FileApi['saveFile']>(async () => ({
    ok: true,
    value: undefined,
  })),
  saveFileAs: vi.fn<FileApi['saveFileAs']>(async () => ({
    ok: true,
    value: null,
  })),
  confirmUnsavedChanges: vi.fn<FileApi['confirmUnsavedChanges']>(async () => ({
    ok: true,
    value: 'cancel',
  })),
});
