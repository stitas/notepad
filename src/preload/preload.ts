import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron';
import { IpcChannels } from '../shared/ipc/channels';
import type { OpenedFilePayload } from '../shared/models/EditorDocument';

const api = {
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
