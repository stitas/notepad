import type { TokenType } from '../models/TokenType';

export type Theme = 'light' | 'dark';
export type TokenColors = Partial<Record<TokenType, string>>;

export type ThemeSettings = {
  theme?: Theme;
  customColors?: TokenColors;
};

export interface SettingsApi {
  readThemeSettings(): Promise<ThemeSettings>;
}
