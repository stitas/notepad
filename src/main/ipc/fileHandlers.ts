import { BrowserWindow, dialog, ipcMain } from 'electron';
import path from 'node:path';
import { IpcChannels } from '../../shared/ipc/channels';
import type {
  FileResult,
  OpenedFilePayload,
  SavedFile,
} from '../../shared/ipc/files';
import { showUnsavedChangesDialog } from '../dialogs/unsavedChangesDialog';
import { FileService, FileServiceError } from '../services/FileService';
import type { SettingsManager } from '../services/SettingsManager';

// Paths the user picked in an open or save dialog. The UI may only save to
// these, so a compromised renderer cannot write anywhere else on disk.
const allowedPaths = new Set<string>();

// Lets the UI save to `filePath` later. Call it after a dialog returns a path.
const allowPath = (filePath: string) => {
  allowedPaths.add(path.resolve(filePath));
};

const isAllowed = (filePath: string) =>
  allowedPaths.has(path.resolve(filePath));

// Reads a file the user picked and builds the payload sent to the UI.
const readOpenedFile = async (
  fileService: FileService,
  filePath: string,
): Promise<OpenedFilePayload> => {
  const file = await fileService.read(filePath);
  allowPath(filePath);
  return {
    filePath,
    fileName: path.basename(filePath),
    encoding: 'utf-8',
    ...file,
  };
};

// Arguments from the renderer are untrusted: it may send anything, whatever
// the preload types say. Handlers take them as `unknown` and check them here.
const invalidArgument = (name: string, expected = 'a string') =>
  new FileServiceError('INVALID_ARGUMENT', `${name} must be ${expected}`);

// Runs a file operation and turns any thrown error into a FileResult,
// so handlers never reject across IPC.
const toResult = async <T>(run: () => Promise<T>): Promise<FileResult<T>> => {
  try {
    return { ok: true, value: await run() };
  } catch (error) {
    if (error instanceof FileServiceError) {
      return { ok: false, error: { code: error.code, message: error.message } };
    }
    return { ok: false, error: { code: 'UNKNOWN', message: String(error) } };
  }
};

export const registerFileHandlers = (
  fileService: FileService,
  settings?: SettingsManager,
) => {
  ipcMain.handle(IpcChannels.OpenFile, (event) =>
    toResult(async () => {
      const window = BrowserWindow.fromWebContents(event.sender);
      const options: Electron.OpenDialogOptions = {
        properties: ['openFile'],
        // Start in the folder of the last opened file, if we know it.
        defaultPath: settings?.get().lastOpenDir || undefined,
      };
      const result = window
        ? await dialog.showOpenDialog(window, options)
        : await dialog.showOpenDialog(options);
      if (result.canceled || result.filePaths.length === 0) return null;

      const filePath = result.filePaths[0];
      const opened = await readOpenedFile(fileService, filePath);
      // Saving the folder is a bonus: if it fails, still open the file.
      await settings
        ?.update('lastOpenDir', path.dirname(filePath))
        .catch(() => {});
      return opened;
    }),
  );

  ipcMain.handle(
    IpcChannels.SaveFile,
    (_event, filePath: unknown, text: unknown) =>
      toResult(async () => {
        if (typeof filePath !== 'string') throw invalidArgument('filePath');
        if (typeof text !== 'string') throw invalidArgument('text');
        if (!isAllowed(filePath)) {
          throw new FileServiceError(
            'NOT_ALLOWED',
            `${filePath}: file was not opened or saved through a dialog`,
          );
        }
        await fileService.write(filePath, text);
      }),
  );

  ipcMain.handle(
    IpcChannels.SaveFileAs,
    (event, text: unknown, suggestedName: unknown) =>
      toResult(async (): Promise<SavedFile | null> => {
        if (typeof text !== 'string') throw invalidArgument('text');
        if (suggestedName !== undefined && typeof suggestedName !== 'string') {
          throw invalidArgument('suggestedName', 'a string or undefined');
        }
        const window = BrowserWindow.fromWebContents(event.sender);
        const options: Electron.SaveDialogOptions = {
          defaultPath: suggestedName,
        };
        const result = window
          ? await dialog.showSaveDialog(window, options)
          : await dialog.showSaveDialog(options);
        if (result.canceled || !result.filePath) return null;

        const filePath = result.filePath;
        await fileService.write(filePath, text);
        allowPath(filePath);
        return { filePath, fileName: path.basename(filePath) };
      }),
  );

  ipcMain.handle(
    IpcChannels.ConfirmUnsavedChanges,
    (event, fileName: unknown) =>
      toResult(async () => {
        if (typeof fileName !== 'string') throw invalidArgument('fileName');
        const window = BrowserWindow.fromWebContents(event.sender);
        return showUnsavedChangesDialog(window, fileName);
      }),
  );
};
