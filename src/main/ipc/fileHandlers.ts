import { BrowserWindow, dialog, ipcMain } from 'electron';
import path from 'node:path';
import { IpcChannels } from '../../shared/ipc/channels';
import type {
  FileResult,
  OpenedFilePayload,
  SavedFile,
} from '../../shared/ipc/files';
import { FileService, FileServiceError } from '../services/FileService';

// Paths the user picked in an open or save dialog. The UI may only save to
// these, so a compromised renderer cannot write anywhere else on disk.
const allowedPaths = new Set<string>();

/** Lets the UI save to `filePath` later. Call it after a dialog returns a path. */
export const allowPath = (filePath: string) => {
  allowedPaths.add(path.resolve(filePath));
};

const isAllowed = (filePath: string) =>
  allowedPaths.has(path.resolve(filePath));

/** Reads a file the user picked and builds the payload sent to the UI. */
export const readOpenedFile = async (
  fileService: FileService,
  filePath: string,
): Promise<OpenedFilePayload> => {
  const text = await fileService.read(filePath);
  allowPath(filePath);
  return {
    filePath,
    fileName: path.basename(filePath),
    encoding: 'utf-8',
    text,
  };
};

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

export const registerFileHandlers = (fileService: FileService) => {
  ipcMain.handle(IpcChannels.OpenFile, (event) =>
    toResult(async () => {
      const window = BrowserWindow.fromWebContents(event.sender);
      const options: Electron.OpenDialogOptions = { properties: ['openFile'] };
      const result = window
        ? await dialog.showOpenDialog(window, options)
        : await dialog.showOpenDialog(options);
      if (result.canceled || result.filePaths.length === 0) return null;

      return readOpenedFile(fileService, result.filePaths[0]);
    }),
  );

  ipcMain.handle(
    IpcChannels.SaveFile,
    (_event, filePath: string, text: string) =>
      toResult(async () => {
        if (typeof filePath !== 'string' || !isAllowed(filePath)) {
          throw new FileServiceError(
            'NOT_ALLOWED',
            `${filePath}: file was not opened or saved through a dialog`,
          );
        }
        await fileService.write(filePath, String(text));
      }),
  );

  ipcMain.handle(
    IpcChannels.SaveFileAs,
    (event, text: string, suggestedName?: string) =>
      toResult(async (): Promise<SavedFile | null> => {
        const window = BrowserWindow.fromWebContents(event.sender);
        const options: Electron.SaveDialogOptions = {
          defaultPath:
            typeof suggestedName === 'string' ? suggestedName : undefined,
        };
        const result = window
          ? await dialog.showSaveDialog(window, options)
          : await dialog.showSaveDialog(options);
        if (result.canceled || !result.filePath) return null;

        const filePath = result.filePath;
        await fileService.write(filePath, String(text));
        allowPath(filePath);
        return { filePath, fileName: path.basename(filePath) };
      }),
  );
};
