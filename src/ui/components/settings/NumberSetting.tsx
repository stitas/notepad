import { useState } from 'react';

type NumberSettingProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  isValid: (value: number) => boolean;
  onValidChange: (value: number) => void;
};

export default function NumberSetting({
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
