import { BrowserWindow, dialog } from 'electron';
import { IpcChannels } from '../shared/ipc/channels';
import { readOpenedFile } from './ipc/fileHandlers';
import type { FileService } from './services/FileService';

export const openFile = async (
  window: BrowserWindow,
  fileService: FileService,
) => {
  const result = await dialog.showOpenDialog(window, {
    properties: ['openFile'],
  });
  if (result.canceled || result.filePaths.length === 0) return;

  try {
    const payload = await readOpenedFile(fileService, result.filePaths[0]);
    window.webContents.send(IpcChannels.FileOpened, payload);
  } catch (error) {
    dialog.showErrorBox(
      'Could not open file',
      error instanceof Error ? error.message : String(error),
    );
  }
};
