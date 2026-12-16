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
          label: 'New file',
          accelerator: getAccelerator('new'),
          click: () => send('new'),
        },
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
    {
      label: 'View',
      submenu: [
        {
          label: 'Markdown preview',
          accelerator: getAccelerator('togglePreview'),
          click: () => send('togglePreview'),
        },
        { type: 'separator' },
        // The rest is what Electron's own `viewMenu` role contains.
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Plugins',
      click: () => send('openPluginManager'),
    },
    {
      label: 'Settings',
      click: () => send('settings'),
    },
  ]);
  Menu.setApplicationMenu(menu);
};
