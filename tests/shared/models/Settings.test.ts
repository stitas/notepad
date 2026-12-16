import { expect, test } from 'vitest';
import {
  DEFAULT_SETTINGS,
  InvalidSettingError,
  parseSettings,
  validateSetting,
} from '../../../src/shared/models/Settings';

test('uses defaults for anything that is not an object', () => {
  expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
  expect(parseSettings('hello')).toEqual(DEFAULT_SETTINGS);
  expect(parseSettings([1, 2])).toEqual(DEFAULT_SETTINGS);
});

test('keeps valid fields and replaces invalid ones with defaults', () => {
  const settings = parseSettings({
    theme: 'light',
    fontSize: 0,
    fontFamily: 'Consolas',
    tabSize: '4',
    validationEnabled: false,
    customColors: { string: '#ff0000', key: 'red', unknownType: '#000' },
    lastOpenDir: 'C:/notes',
  });

  expect(settings).toEqual({
    theme: 'light',
    fontSize: DEFAULT_SETTINGS.fontSize,
    fontFamily: 'Consolas',
    tabSize: DEFAULT_SETTINGS.tabSize,
    validationEnabled: false,
    customColors: { string: '#ff0000' },
    lastOpenDir: 'C:/notes',
  });
});

test('rejects out of range numbers', () => {
  expect(() => validateSetting('fontSize', 0)).toThrow(InvalidSettingError);
  expect(() => validateSetting('fontSize', 12.5)).toThrow(InvalidSettingError);
  expect(validateSetting('fontSize', 12)).toBe(12);
  expect(() => validateSetting('tabSize', 17)).toThrow(InvalidSettingError);
});
