import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron';
import { IpcChannels } from '../shared/ipc/channels';
import type { FileApi } from '../shared/ipc/files';
import type { MenuCommand } from '../shared/ipc/menu';

const fileApi: FileApi = {
  openFile: () => ipcRenderer.invoke(IpcChannels.OpenFile),
  saveFile: (filePath, text) =>
    ipcRenderer.invoke(IpcChannels.SaveFile, filePath, text),
  saveFileAs: (text, suggestedName) =>
    ipcRenderer.invoke(IpcChannels.SaveFileAs, text, suggestedName),
  confirmUnsavedChanges: (fileName) =>
    ipcRenderer.invoke(IpcChannels.ConfirmUnsavedChanges, fileName),
};

const api = {
  ...fileApi,
  /** Calls `callback` for each menu click. Returns an unsubscribe function. */
  onMenuCommand: (callback: (command: MenuCommand) => void) => {
    const listener = (_event: IpcRendererEvent, command: MenuCommand) =>
      callback(command);
    ipcRenderer.on(IpcChannels.MenuCommand, listener);
    return () => {
      ipcRenderer.removeListener(IpcChannels.MenuCommand, listener);
    };
  },
};

contextBridge.exposeInMainWorld('api', api);

export type Api = typeof api;
