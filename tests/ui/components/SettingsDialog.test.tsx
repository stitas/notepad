// @vitest-environment jsdom

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '../../../src/shared/models/Settings';
import SettingsDialog from '../../../src/ui/components/SettingsDialog';
import { SettingsContext } from '../../../src/ui/settings/SettingsContext';

let container: HTMLDivElement;
let root: Root;
const updateSetting = vi.fn(async () => null);
const onClose = vi.fn();

// Renders the dialog with fake settings instead of the real IPC.
function renderDialog(open = true) {
  act(() => {
    root.render(
      <SettingsContext value={{ settings: DEFAULT_SETTINGS, updateSetting }}>
        <SettingsDialog open={open} onClose={onClose} />
      </SettingsContext>,
    );
  });
}

function changeValue(
  element: HTMLInputElement | HTMLSelectElement,
  value: string,
) {
  const prototype = Object.getPrototypeOf(element) as object;
  const setValue = Object.getOwnPropertyDescriptor(prototype, 'value')!.set!;
  act(() => {
    setValue.call(element, value);
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

const getByLabel = <T extends HTMLElement>(label: string) => {
  const span = [...container.querySelectorAll('label span')].find(
    (el) => el.textContent === label,
  );
  return span!.closest('label')!.querySelector('input, select') as T;
};

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  updateSetting.mockClear();
  onClose.mockClear();
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

test('renders nothing when closed', () => {
  renderDialog(false);

  expect(container.querySelector('[role="dialog"]')).toBeNull();
});

test('saves a valid font size', () => {
  renderDialog();

  changeValue(getByLabel<HTMLInputElement>('Font size'), '16');

  expect(updateSetting).toHaveBeenCalledWith('fontSize', 16);
});

test('rejects font size 0 and does not save it', () => {
  renderDialog();
  const input = getByLabel<HTMLInputElement>('Font size');

  changeValue(input, '0');

  expect(updateSetting).not.toHaveBeenCalled();
  expect(input.getAttribute('aria-invalid')).toBe('true');
});

test('changes the theme', () => {
  renderDialog();

  changeValue(getByLabel<HTMLSelectElement>('Mode'), 'light');

  expect(updateSetting).toHaveBeenCalledWith('theme', 'light');
});

test('Elements shows a color picker per token type', () => {
  renderDialog();
  const elementsButton = [...container.querySelectorAll('button')].find(
    (button) => button.textContent === 'Elements',
  )!;

  act(() => elementsButton.click());
  changeValue(
    container.querySelector<HTMLInputElement>('[aria-label="string color"]')!,
    '#ff0000',
  );

  expect(updateSetting).toHaveBeenCalledWith('customColors', {
    string: '#ff0000',
  });
});

test('Escape closes the dialog', () => {
  renderDialog();

  act(() => {
    container
      .querySelector('[role="dialog"]')!
      .dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
      );
  });

  expect(onClose).toHaveBeenCalled();
});
