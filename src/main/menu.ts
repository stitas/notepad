import { BrowserWindow, Menu } from 'electron';
import { IpcChannels } from '../shared/ipc/channels';
import type { MenuCommand } from '../shared/ipc/menu';

export const createMenu = (window: BrowserWindow) => {
  // The menu only tells the UI what was clicked; the UI does the file work.
  const send = (command: MenuCommand) =>
    window.webContents.send(IpcChannels.MenuCommand, command);

  const menu = Menu.buildFromTemplate([
    {
      label: 'File',
      submenu: [
        {
          label: 'Open file...',
          accelerator: 'CmdOrCtrl+O',
          click: () => send('open'),
        },
        {
          label: 'Save',
          accelerator: 'CmdOrCtrl+S',
          click: () => send('save'),
        },
        {
          label: 'Save as...',
          accelerator: 'CmdOrCtrl+Shift+S',
          click: () => send('saveAs'),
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
