import { TOKEN_TYPES, type TokenType } from './TokenType';

// User preferences saved in settings.json (spec 7.1).

export type Theme = 'light' | 'dark';
/** 'system' follows the operating system's light/dark mode. */
export type ThemeSetting = Theme | 'system';
export type TokenColors = Partial<Record<TokenType, string>>;

export type Settings = {
  theme: ThemeSetting;
  fontSize: number;
  fontFamily: string;
  tabSize: number;
  /** Underline errors and count them in the footer. */
  validationEnabled: boolean;
  customColors: TokenColors;
  /** Folder the open dialog starts in. Empty means "no folder yet". */
  lastOpenDir: string;
};

export type SettingKey = keyof Settings;

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  fontSize: 14,
  fontFamily: 'monospace',
  tabSize: 4,
  validationEnabled: true,
  customColors: {},
  lastOpenDir: '',
};

export const FONT_SIZE_MIN = 6;
export const FONT_SIZE_MAX = 72;
export const TAB_SIZE_MIN = 1;
export const TAB_SIZE_MAX = 16;

const HEX_COLOR = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const intInRange = (value: unknown, min: number, max: number) =>
  Number.isInteger(value) &&
  (value as number) >= min &&
  (value as number) <= max
    ? (value as number)
    : undefined;

/**
 * One checker per setting. Each returns the value if it is valid,
 * or `undefined` if it is not.
 */
const validators: {
  [K in SettingKey]: (value: unknown) => Settings[K] | undefined;
} = {
  theme: (value) =>
    value === 'light' || value === 'dark' || value === 'system'
      ? value
      : undefined,
  fontSize: (value) => intInRange(value, FONT_SIZE_MIN, FONT_SIZE_MAX),
  fontFamily: (value) =>
    typeof value === 'string' && value.trim() !== '' && value.length <= 100
      ? value.trim()
      : undefined,
  tabSize: (value) => intInRange(value, TAB_SIZE_MIN, TAB_SIZE_MAX),
  validationEnabled: (value) =>
    typeof value === 'boolean' ? value : undefined,
  customColors: (value) => {
    if (!isObject(value)) return undefined;
    // Keep only known token types with a valid hex color; drop the rest.
    const colors: TokenColors = {};
    for (const type of TOKEN_TYPES) {
      const color = value[type];
      if (typeof color === 'string' && HEX_COLOR.test(color)) {
        colors[type] = color;
      }
    }
    return colors;
  },
  lastOpenDir: (value) => (typeof value === 'string' ? value : undefined),
};

export const isSettingKey = (key: unknown): key is SettingKey =>
  typeof key === 'string' && Object.hasOwn(validators, key);

export class InvalidSettingError extends Error {
  constructor(key: string) {
    super(`Invalid value for setting "${key}"`);
    this.name = 'InvalidSettingError';
  }
}

/** Returns `value` if it is valid for `key`, otherwise throws. */
export function validateSetting<K extends SettingKey>(
  key: K,
  value: unknown,
): Settings[K] {
  const valid = validators[key](value);
  if (valid === undefined) throw new InvalidSettingError(key);
  return valid;
}

/**
 * Turns anything (e.g. parsed JSON) into full Settings. A missing or invalid
 * field gets its default value, so a broken file never crashes the app.
 */
export function parseSettings(raw: unknown): Settings {
  const input = isObject(raw) ? raw : {};
  const settings = { ...DEFAULT_SETTINGS };
  for (const key of Object.keys(validators) as SettingKey[]) {
    const value = validators[key](input[key]);
    if (value !== undefined) {
      (settings as Record<SettingKey, unknown>)[key] = value;
    }
  }
  return settings;
}
