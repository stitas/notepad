import type {
  SettingKey,
  Settings,
  Theme,
  TokenColors,
} from '../models/Settings';

export type { Theme, TokenColors };

export type ThemeSettings = {
  theme?: Theme;
  customColors?: TokenColors;
};

export type SettingsResult =
  | { ok: true; settings: Settings }
  | { ok: false; message: string };

export interface SettingsApi {
  readThemeSettings(): Promise<ThemeSettings>;
  getSettings(): Promise<Settings>;
  updateSetting(key: SettingKey, value: unknown): Promise<SettingsResult>;
}
