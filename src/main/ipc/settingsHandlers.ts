import { app, ipcMain } from 'electron';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { IpcChannels } from '../../shared/ipc/channels';
import type { ThemeSettings, TokenColors } from '../../shared/ipc/settings';
import { TOKEN_TYPES } from '../../shared/models/TokenType';

const HEX_COLOR = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

function readCustomColors(value: unknown): TokenColors | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;

  const entries = value as Record<string, unknown>;
  const colors: TokenColors = {};
  for (const type of TOKEN_TYPES) {
    const color = entries[type];
    if (typeof color === 'string' && HEX_COLOR.test(color))
      colors[type] = color;
  }
  return colors;
}

async function readThemeSettings(): Promise<ThemeSettings> {
  try {
    const file = path.join(app.getPath('userData'), 'settings.json');
    const settings: unknown = JSON.parse(await readFile(file, 'utf8'));
    if (!settings || typeof settings !== 'object' || Array.isArray(settings))
      return {};

    const { theme, customColors } = settings as Record<string, unknown>;
    return {
      theme: theme === 'light' || theme === 'dark' ? theme : undefined,
      customColors: readCustomColors(customColors),
    };
  } catch {
    return {};
  }
}

export function registerSettingsHandlers(): void {
  ipcMain.handle(IpcChannels.ReadThemeSettings, readThemeSettings);
}
