import { useState } from 'react';
import {
  FONT_SIZE_MAX,
  FONT_SIZE_MIN,
  TAB_SIZE_MAX,
  TAB_SIZE_MIN,
  validateSetting,
  type ThemeSetting,
} from '../../../shared/models/Settings';
import { useSettings } from '../../settings/SettingsContext';
import ElementColors from './ElementColors';
import NumberSetting from './NumberSetting';

const FONT_FAMILIES = [
  'monospace',
  'Consolas',
  'Courier New',
  'Cascadia Code',
  'Lucida Console',
  'Arial',
  'Segoe UI',
  'Verdana',
  'Georgia',
  'Times New Roman',
];

// validateSetting throws for a bad value; here we only need yes or no.
function isValidSetting(key: 'fontSize' | 'tabSize', value: number): boolean {
  try {
    validateSetting(key, value);
    return true;
  } catch {
    return false;
  }
}

export default function SettingsForm() {
  const { settings, updateSetting } = useSettings();
  const [error, setError] = useState<string | null>(null);

  const save: typeof updateSetting = async (key, value) => {
    const message = await updateSetting(key, value);
    setError(message);
    return message;
  };

  const fontFamilies = FONT_FAMILIES.includes(settings.fontFamily)
    ? FONT_FAMILIES
    : [settings.fontFamily, ...FONT_FAMILIES];

  return (
    <div className="flex flex-col gap-3">
      <label className="flex items-center justify-between gap-4">
        <span>Mode</span>
        <select
          className="select select-sm w-40"
          value={settings.theme}
          onChange={(e) => void save('theme', e.target.value as ThemeSetting)}
        >
          <option value="system">System</option>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </label>

      <label className="flex items-center justify-between gap-4">
        <span>Font</span>
        <select
          className="select select-sm w-40"
          value={settings.fontFamily}
          onChange={(e) => void save('fontFamily', e.target.value)}
        >
          {fontFamilies.map((family) => (
            <option key={family} value={family} style={{ fontFamily: family }}>
              {family}
            </option>
          ))}
        </select>
      </label>

      <NumberSetting
        label="Font size"
        value={settings.fontSize}
        min={FONT_SIZE_MIN}
        max={FONT_SIZE_MAX}
        isValid={(n) => isValidSetting('fontSize', n)}
        onValidChange={(n) => void save('fontSize', n)}
      />

      <NumberSetting
        label="Tab size"
        value={settings.tabSize}
        min={TAB_SIZE_MIN}
        max={TAB_SIZE_MAX}
        isValid={(n) => isValidSetting('tabSize', n)}
        onValidChange={(n) => void save('tabSize', n)}
      />

      <label className="flex items-center justify-between gap-4">
        <span>Validation</span>
        <input
          type="checkbox"
          className="toggle toggle-sm"
          checked={settings.validationEnabled}
          onChange={(e) => void save('validationEnabled', e.target.checked)}
        />
      </label>

      <ElementColors />

      {error && <p className="text-sm text-error">{error}</p>}
    </div>
  );
}
