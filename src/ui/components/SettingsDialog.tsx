import { useState } from 'react';
import {
  FONT_SIZE_MAX,
  FONT_SIZE_MIN,
  TAB_SIZE_MAX,
  TAB_SIZE_MIN,
  validateSetting,
  type ThemeSetting,
} from '../../shared/models/Settings';
import { TOKEN_TYPES, type TokenType } from '../../shared/models/TokenType';
import { useSettings } from '../settings/SettingsContext';
import { ThemeColorMapper } from '../theme/ThemeColorMapper';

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

type SettingsDialogProps = {
  open: boolean;
  onClose: () => void;
};

export default function SettingsDialog({ open, onClose }: SettingsDialogProps) {
  if (!open) return null;

  return (
    <div
      className="modal modal-open"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <div className="modal-box max-w-md">
        <h2 id="settings-title" className="mb-4 text-lg font-semibold">
          Settings
        </h2>
        <SettingsForm />
        <div className="modal-action">
          <button className="btn btn-sm" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
      {/* Clicking the dark background closes the dialog. */}
      <div className="modal-backdrop" onClick={onClose} />
    </div>
  );
}

function SettingsForm() {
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

      <ElementColors />

      {error && <p className="text-sm text-error">{error}</p>}
    </div>
  );
}

type NumberSettingProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  isValid: (value: number) => boolean;
  onValidChange: (value: number) => void;
};

function NumberSetting({
  label,
  value,
  min,
  max,
  isValid,
  onValidChange,
}: NumberSettingProps) {
  const [text, setText] = useState(String(value));
  const valid = isValid(Number(text)) && text.trim() !== '';

  return (
    <label className="flex items-center justify-between gap-4">
      <span>{label}</span>
      <div className="flex w-40 flex-col">
        <input
          type="number"
          className={`input input-sm w-full ${valid ? '' : 'input-error'}`}
          min={min}
          max={max}
          step={1}
          value={text}
          aria-invalid={!valid}
          onChange={(e) => {
            const next = e.target.value;
            setText(next);
            const n = Number(next);
            if (next.trim() !== '' && isValid(n)) onValidChange(n);
          }}
        />
        {!valid && (
          <span className="text-xs text-error">
            Whole number from {min} to {max}
          </span>
        )}
      </div>
    </label>
  );
}

/** "Elements": one color picker per token type (spec: pickColor). */
function ElementColors() {
  const { settings, updateSetting } = useSettings();
  const [openList, setOpenList] = useState(false);

  const theme =
    document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
  const mapper = new ThemeColorMapper(theme, settings.customColors);

  const pickColor = (tokenType: TokenType, color: string) =>
    void updateSetting('customColors', {
      ...settings.customColors,
      [tokenType]: color,
    });

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-4">
        <span>Element colors</span>
        <button
          className="btn btn-primary btn-sm w-40"
          aria-expanded={openList}
          onClick={() => setOpenList(!openList)}
        >
          Elements
        </button>
      </div>

      {openList && (
        <div className="flex flex-col gap-1 rounded-box bg-base-200 p-2">
          {TOKEN_TYPES.map((tokenType) => (
            <label
              key={tokenType}
              className="flex items-center justify-between text-sm"
            >
              <span>{tokenType}</span>
              <input
                type="color"
                aria-label={`${tokenType} color`}
                value={toColorInputValue(mapper.colorFor(tokenType))}
                onChange={(e) => pickColor(tokenType, e.target.value)}
              />
            </label>
          ))}
          <button
            className="btn btn-ghost btn-xs self-end"
            onClick={() => void updateSetting('customColors', {})}
          >
            Reset colors
          </button>
        </div>
      )}
    </div>
  );
}

function toColorInputValue(color: string): string {
  const hex = color.slice(1).toLowerCase();
  if (hex.length === 3 || hex.length === 4) {
    const [r, g, b] = hex;
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return `#${hex.slice(0, 6)}`;
}
