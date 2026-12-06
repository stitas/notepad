import { app, BrowserWindow, dialog, Menu } from 'electron';
import path from 'node:path';
import started from 'electron-squirrel-startup';
import { readFile } from 'node:fs/promises';
import type { OpenedFilePayload } from '../shared/models/EditorDocument';

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (started) {
  app.quit();
}

const openFile = async (window: BrowserWindow) => {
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

const createMenu = (window: BrowserWindow) => {
  const menu = Menu.buildFromTemplate([
    {
      label: 'File',
      submenu: [
        {
          label: 'Open file...',
          accelerator: 'CmdOrCtrl+O',
          click: () => void openFile(window),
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

const createWindow = () => {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });

  // and load the index.html of the app.
  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
    );
  }

  createMenu(mainWindow);
};

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  createWindow();

  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and import them here.
