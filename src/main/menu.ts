import { BrowserWindow, Menu } from 'electron';
import { IpcChannels } from '../shared/ipc/channels';
import type { MenuCommand } from '../shared/ipc/menu';
import { registerKeyboardShortcuts } from './ipc/commandHandler';

export const createMenu = (window: BrowserWindow) => {
  // The menu only tells the UI what was clicked; the UI handles the command.
  const send = (command: MenuCommand) =>
    window.webContents.send(IpcChannels.MenuCommand, command);

  registerKeyboardShortcuts(window, send);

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
    {
      label: 'Edit',
      submenu: [
        {
          label: 'Undo',
          accelerator: 'CmdOrCtrl+Z',
          click: () => send('undo'),
        },
        {
          label: 'Redo',
          accelerator: process.platform === 'darwin' ? 'Cmd+Shift+Z' : 'Ctrl+Y',
          click: () => send('redo'),
        },
      ],
    },
    { role: 'viewMenu' },
  ]);
  Menu.setApplicationMenu(menu);
};
