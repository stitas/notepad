import { BrowserWindow, ipcMain } from 'electron';
import { IpcChannels } from '../../shared/ipc/channels';

// Windows whose UI has dealt with every unsaved tab and may now close.
const closeConfirmed = new WeakSet<BrowserWindow>();

/**
 * Stops `window` from closing until the UI confirms it, so the UI can ask
 * about unsaved tabs first (spec 3.2.1).
 */
export const guardWindowClose = (window: BrowserWindow) => {
  window.on('close', (event) => {
    // A crashed UI can never confirm, so let the window close.
    if (closeConfirmed.has(window) || window.webContents.isCrashed()) return;
    event.preventDefault();
    window.webContents.send(IpcChannels.CloseRequested);
  });
};

export const registerWindowHandlers = () => {
  ipcMain.on(IpcChannels.ConfirmClose, (event) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    if (!window) return;
    closeConfirmed.add(window);
    window.close();
  });
};
