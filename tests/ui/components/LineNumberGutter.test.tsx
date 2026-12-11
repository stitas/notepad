// @vitest-environment jsdom

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import LineNumberGutter from '../../../src/ui/components/LineNumberGutter';

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

async function renderGutter(lineCount: number) {
  await act(() => root.render(<LineNumberGutter lineCount={lineCount} />));
}

function getLineNumbers() {
  return Array.from(
    container.querySelectorAll('ol > li'),
    (item) => item.textContent,
  );
}

test.each([
  { lineCount: 0, expected: [] },
  { lineCount: 1, expected: ['1'] },
  { lineCount: 4, expected: ['1', '2', '3', '4'] },
  {
    lineCount: 12,
    expected: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'],
  },
])(
  'renders an ordered list for $lineCount lines',
  async ({ lineCount, expected }) => {
    await renderGutter(lineCount);

    expect(container.querySelectorAll('ol')).toHaveLength(1);
    expect(getLineNumbers()).toEqual(expected);
  },
);

test.each([
  { initialCount: 0, nextCount: 3, expected: ['1', '2', '3'] },
  { initialCount: 2, nextCount: 4, expected: ['1', '2', '3', '4'] },
  { initialCount: 4, nextCount: 2, expected: ['1', '2'] },
  { initialCount: 3, nextCount: 0, expected: [] },
])(
  'updates line numbers when lineCount changes from $initialCount to $nextCount',
  async ({ initialCount, nextCount, expected }) => {
    await renderGutter(initialCount);

    await renderGutter(nextCount);

    expect(getLineNumbers()).toEqual(expected);
  },
);
