import { BrowserWindow, Menu } from 'electron';
import { IpcChannels } from '../shared/ipc/channels';
import type { MenuCommand } from '../shared/ipc/menu';
import { registerKeyboardShortcuts } from './ipc/commandHandlers';
import { getAccelerator } from './shortcuts';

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
          accelerator: getAccelerator('open'),
          click: () => send('open'),
        },
        {
          label: 'Save',
          accelerator: getAccelerator('save'),
          click: () => send('save'),
        },
        {
          label: 'Save as...',
          accelerator: getAccelerator('saveAs'),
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
          accelerator: getAccelerator('undo'),
          click: () => send('undo'),
        },
        {
          label: 'Redo',
          accelerator: getAccelerator('redo'),
          click: () => send('redo'),
        },
      ],
    },
    { role: 'viewMenu' },
    {
      label: 'Plugins',
      submenu: [
        {
          label: 'Plugin Manager...',
          click: () => send('openPluginManager'),
        },
      ],
    },
  ]);
  Menu.setApplicationMenu(menu);
};
