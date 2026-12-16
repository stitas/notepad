import { app, ipcMain, shell } from 'electron';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { IpcChannels } from '../../shared/ipc/channels';
import { readPlugins } from '../services/PluginLoader';

export function registerPluginHandlers(): void {
  const directory = path.join(app.getPath('userData'), 'plugins');
  ipcMain.handle(IpcChannels.ReadPlugins, () => readPlugins(directory));
  ipcMain.handle(IpcChannels.OpenPluginFolder, async () => {
    await mkdir(directory, { recursive: true });
    const error = await shell.openPath(directory);
    if (error) throw new Error(error);
  });
}
