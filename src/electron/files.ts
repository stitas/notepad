import { BrowserWindow, dialog } from 'electron';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { OpenedFilePayload } from '../shared/models/EditorDocument';

export const openFile = async (window: BrowserWindow) => {
  const result = await dialog.showOpenDialog(window, {
    properties: ['openFile'],
  });
  if (result.canceled || result.filePaths.length === 0) return;

  const filePath = result.filePaths[0];
  try {
    const buffer = await readFile(filePath);

    if (buffer.subarray(0, 8000).includes(0)) {
      dialog.showErrorBox(
        'Cannot open file',
        `${path.basename(filePath)} is not a text file.`,
      );
      return;
    }
    
    const content = buffer.toString('utf-8');
    const payload: OpenedFilePayload = {
      filePath,
      fileName: path.basename(filePath),
      encoding: 'utf-8',
      textBuffer: content,
    };
    window.webContents.send('file:opened', payload);
  } catch (error) {
    dialog.showErrorBox('Could not open file', String(error));
  }
};