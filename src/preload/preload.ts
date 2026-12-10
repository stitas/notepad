import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron';
import { IpcChannels } from '../shared/ipc/channels';
import type { FileApi, OpenedFilePayload } from '../shared/ipc/files';

const fileApi: FileApi = {
  openFile: () => ipcRenderer.invoke(IpcChannels.OpenFile),
  saveFile: (filePath, text) =>
    ipcRenderer.invoke(IpcChannels.SaveFile, filePath, text),
  saveFileAs: (text, suggestedName) =>
    ipcRenderer.invoke(IpcChannels.SaveFileAs, text, suggestedName),
};

const api = {
  ...fileApi,
  onFileOpened: (callback: (file: OpenedFilePayload) => void) => {
    const listener = (_event: IpcRendererEvent, file: OpenedFilePayload) =>
      callback(file);
    ipcRenderer.on(IpcChannels.FileOpened, listener);
    return () => {
      ipcRenderer.removeListener(IpcChannels.FileOpened, listener);
    };
  },
};

contextBridge.exposeInMainWorld('api', api);

export type Api = typeof api;
