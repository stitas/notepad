import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron';
import type { OpenedFilePayload } from '../shared/models/EditorDocument';

const api = {
  onFileOpened: (callback: (file: OpenedFilePayload) => void) => {
    const listener = (_event: IpcRendererEvent, file: OpenedFilePayload) =>
      callback(file);
    ipcRenderer.on('file:opened', listener);
    return () => {
      ipcRenderer.removeListener('file:opened', listener);
    };
  },
};

contextBridge.exposeInMainWorld('api', api);

export type Api = typeof api;
