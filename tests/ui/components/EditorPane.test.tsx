// @vitest-environment jsdom

import { act, type ComponentProps } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { EditorDocument } from '../../../src/shared/models/EditorDocument';
import EditorPane from '../../../src/ui/components/EditorPane';

let container: HTMLDivElement;
let root: Root;
let props: ComponentProps<typeof EditorPane>;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  props = {
    doc: new EditorDocument({
      filePath: '/notes.txt',
      fileName: 'notes.txt',
      text: 'hello',
    }),
    isActive: false,
    canMoveLeft: true,
    canMoveRight: true,
    onSelect: vi.fn(),
    onChange: vi.fn(),
    onMoveLeft: vi.fn(),
    onMoveRight: vi.fn(),
    onSave: vi.fn(),
    onClose: vi.fn(),
  };
});

afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

async function renderPane(overrides: Partial<typeof props> = {}) {
  await act(() => root.render(<EditorPane {...props} {...overrides} />));
}

function button(label: string) {
  return container.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!;
}

test('shows the file name, full path, text, and unsaved indicator', async () => {
  await renderPane();

  expect(container.querySelector('[title="/notes.txt"]')!.textContent).toBe(
    'notes.txt',
  );
  expect(container.querySelector('textarea')!.value).toBe('hello');

  props.doc.edit('changed');
  await renderPane();

  expect(container.querySelector('[title="/notes.txt"]')!.textContent).toBe(
    '● notes.txt',
  );
  expect(container.querySelector('textarea')!.value).toBe('changed');
});

test('uses the file name as the tooltip when the document has no path', async () => {
  await renderPane({ doc: new EditorDocument({ fileName: 'Untitled' }) });

  expect(container.querySelector('[title="Untitled"]')!.textContent).toBe(
    'Untitled',
  );
});

test.each([true, false])(
  'highlights the header and editor when isActive is %s',
  async (isActive) => {
    await renderPane({ isActive });

    const header = button('Save').parentElement!.parentElement!;
    const editor =
      container.querySelector('textarea')!.parentElement!.parentElement!;
    expect(header.classList.contains('bg-base-300')).toBe(isActive);
    expect(header.classList.contains('bg-base-200')).toBe(!isActive);
    expect(editor.classList.contains('border-primary')).toBe(isActive);
    expect(editor.classList.contains('border-base-300')).toBe(!isActive);
  },
);

test.each([
  { canMoveLeft: false, canMoveRight: false },
  { canMoveLeft: false, canMoveRight: true },
  { canMoveLeft: true, canMoveRight: false },
])(
  'respects movement boundaries: left=$canMoveLeft, right=$canMoveRight',
  async ({ canMoveLeft, canMoveRight }) => {
    await renderPane({ canMoveLeft, canMoveRight });

    expect(button('Move left').disabled).toBe(!canMoveLeft);
    expect(button('Move right').disabled).toBe(!canMoveRight);

    await act(() => {
      button('Move left').click();
      button('Move right').click();
    });

    expect(props.onMoveLeft).toHaveBeenCalledTimes(Number(canMoveLeft));
    expect(props.onMoveRight).toHaveBeenCalledTimes(Number(canMoveRight));
  },
);

test.each([
  { label: 'Move left', callback: 'onMoveLeft' as const },
  { label: 'Move right', callback: 'onMoveRight' as const },
  { label: 'Save', callback: 'onSave' as const },
  { label: 'Close', callback: 'onClose' as const },
])(
  'the $label button calls only its callback once',
  async ({ label, callback }) => {
    await renderPane();

    await act(() => button(label).click());

    for (const name of [
      'onMoveLeft',
      'onMoveRight',
      'onSave',
      'onClose',
    ] as const) {
      expect(props[name]).toHaveBeenCalledTimes(name === callback ? 1 : 0);
    }
  },
);

test('pointer events on the header select the pane', async () => {
  await renderPane();

  await act(() => {
    container
      .querySelector('[title="/notes.txt"]')!
      .dispatchEvent(new Event('pointerdown', { bubbles: true }));
  });

  expect(props.onSelect).toHaveBeenCalledTimes(1);
});

test('focusing the editor or a header button selects the pane', async () => {
  await renderPane();

  await act(() => container.querySelector('textarea')!.focus());
  expect(props.onSelect).toHaveBeenCalledTimes(1);

  await act(() => button('Save').focus());
  expect(props.onSelect).toHaveBeenCalledTimes(2);
});

test('forwards text edits without changing the document prop', async () => {
  await renderPane();
  const textarea = container.querySelector('textarea')!;

  await act(() => {
    const setValue = Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      'value',
    )!.set!;
    setValue.call(textarea, 'edited');
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  });

  expect(props.onChange).toHaveBeenCalledExactlyOnceWith('edited');
  expect(props.doc.textBuffer.getText()).toBe('hello');
});
