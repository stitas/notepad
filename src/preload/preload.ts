import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron';
import { IpcChannels } from '../shared/ipc/channels';
import type { FileApi } from '../shared/ipc/files';
import type { MenuCommand } from '../shared/ipc/menu';
import type { PluginApi } from '../shared/ipc/plugins';
import type { SettingsApi } from '../shared/ipc/settings';

const fileApi: FileApi = {
  openFile: () => ipcRenderer.invoke(IpcChannels.OpenFile),
  saveFile: (filePath, text) =>
    ipcRenderer.invoke(IpcChannels.SaveFile, filePath, text),
  saveFileAs: (text, suggestedName) =>
    ipcRenderer.invoke(IpcChannels.SaveFileAs, text, suggestedName),
  confirmUnsavedChanges: (fileName) =>
    ipcRenderer.invoke(IpcChannels.ConfirmUnsavedChanges, fileName),
};

const settingsApi: SettingsApi = {
  readThemeSettings: () => ipcRenderer.invoke(IpcChannels.ReadThemeSettings),
  getSettings: () => ipcRenderer.invoke(IpcChannels.GetSettings),
  updateSetting: (key, value) =>
    ipcRenderer.invoke(IpcChannels.UpdateSetting, key, value),
};

const pluginApi: PluginApi = {
  readPlugins: () => ipcRenderer.invoke(IpcChannels.ReadPlugins),
  openPluginFolder: () => ipcRenderer.invoke(IpcChannels.OpenPluginFolder),
};

const api = {
  ...fileApi,
  ...settingsApi,
  ...pluginApi,
  /** Calls `callback` for each menu click. Returns an unsubscribe function. */
  onMenuCommand: (callback: (command: MenuCommand) => void) => {
    const listener = (_event: IpcRendererEvent, command: MenuCommand) =>
      callback(command);
    ipcRenderer.on(IpcChannels.MenuCommand, listener);
    return () => {
      ipcRenderer.removeListener(IpcChannels.MenuCommand, listener);
    };
  },
  /** Calls `callback` when the user tries to close the window. */
  onCloseRequested: (callback: () => void) => {
    const listener = () => callback();
    ipcRenderer.on(IpcChannels.CloseRequested, listener);
    return () => {
      ipcRenderer.removeListener(IpcChannels.CloseRequested, listener);
    };
  },
  /** Lets the window close; call it once unsaved tabs are dealt with. */
  confirmClose: () => ipcRenderer.send(IpcChannels.ConfirmClose),
};

contextBridge.exposeInMainWorld('api', api);

export type Api = typeof api;
