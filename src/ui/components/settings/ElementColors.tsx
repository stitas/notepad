import { useState } from 'react';
import { TOKEN_TYPES, type TokenType } from '../../../shared/models/TokenType';
import { useSettings } from '../../settings/SettingsContext';
import { ThemeColorMapper } from '../../theme/ThemeColorMapper';

/** "Elements": one color picker per token type (spec: pickColor). */
export default function ElementColors() {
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
