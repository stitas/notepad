import { ipcMain } from 'electron';
import { IpcChannels } from '../../shared/ipc/channels';
import type { SettingsResult, ThemeSettings } from '../../shared/ipc/settings';
import { isSettingKey } from '../../shared/models/Settings';
import type { SettingsManager } from '../services/SettingsManager';

export function registerSettingsHandlers(settings: SettingsManager): void {
  ipcMain.handle(IpcChannels.ReadThemeSettings, (): ThemeSettings => {
    const { theme, customColors } = settings.get();
    return {
      // 'system' means: let the UI follow the OS setting.
      theme: theme === 'system' ? undefined : theme,
      customColors,
    };
  });

  ipcMain.handle(IpcChannels.GetSettings, () => settings.get());

  // Arguments from the renderer are untrusted, so check them here.
  ipcMain.handle(
    IpcChannels.UpdateSetting,
    async (_event, key: unknown, value: unknown): Promise<SettingsResult> => {
      if (!isSettingKey(key)) {
        return { ok: false, message: `Unknown setting "${String(key)}"` };
      }
      try {
        return { ok: true, settings: await settings.update(key, value) };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return { ok: false, message };
      }
    },
  );
}
