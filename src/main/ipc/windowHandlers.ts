import { BrowserWindow, ipcMain, shell } from 'electron';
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

// Opens `url` in the system browser if it is a web link outside the app.
// Other schemes (file:, custom app links) could start programs, so they are
// ignored.
const openExternalLink = (url: string, appUrl: string) => {
  if (!URL.canParse(url)) return;
  const { protocol, origin } = new URL(url);
  if (protocol !== 'http:' && protocol !== 'https:') return;
  // The dev server is http too; its own pages are not external.
  if (origin === new URL(appUrl).origin) return;

  shell.openExternal(url).catch((error) => {
    console.warn(`Could not open ${url}`, error);
  });
};

/**
 * Keeps `window` on the app's page. Following a link, e.g. in the Markdown
 * preview, would replace the UI and lose unsaved text.
 */
export const guardNavigation = (window: BrowserWindow) => {
  const { webContents } = window;

  webContents.on('will-navigate', (event) => {
    const appUrl = webContents.getURL();
    // Vite reloads the page in development.
    if (event.url === appUrl) return;
    event.preventDefault();
    openExternalLink(event.url, appUrl);
  });

  // Ctrl+click and middle click ask for a new window instead.
  webContents.setWindowOpenHandler(({ url }) => {
    openExternalLink(url, webContents.getURL());
    return { action: 'deny' };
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
