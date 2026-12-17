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

test('numbers every line and follows line count changes', async () => {
  await renderGutter(3);
  expect(getLineNumbers()).toEqual(['1', '2', '3']);

  await renderGutter(1);
  expect(getLineNumbers()).toEqual(['1']);

  await renderGutter(0);
  expect(getLineNumbers()).toEqual([]);
});
