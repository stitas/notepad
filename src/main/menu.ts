import { BrowserWindow, Menu } from 'electron';
import { openFile } from './files';
import type { FileService } from './services/FileService';

export const createMenu = (window: BrowserWindow, fileService: FileService) => {
  const menu = Menu.buildFromTemplate([
    {
      label: 'File',
      submenu: [
        {
          label: 'Open file...',
          accelerator: 'CmdOrCtrl+O',
          click: () => void openFile(window, fileService),
        },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    { role: 'editMenu' },
    { role: 'viewMenu' },
  ]);
  Menu.setApplicationMenu(menu);
};
