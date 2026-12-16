// @vitest-environment jsdom

import { act, StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import MarkdownPreviewPanel from '../../../src/ui/components/MarkdownPreviewPanel';

let container: HTMLDivElement;
let root: Root;
const onClose = vi.fn();

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  onClose.mockClear();
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const render = (text: string) =>
  act(() =>
    root.render(
      <StrictMode>
        <MarkdownPreviewPanel
          fileName="notes.md"
          text={text}
          onSelect={() => {}}
          onClose={onClose}
        />
      </StrictMode>,
    ),
  );

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

const article = () => container.querySelector('article')!;

test('shows rendered Markdown right away', async () => {
  await render('# Title');

  expect(article().innerHTML).toBe('<h1>Title</h1>\n');
  expect(container.textContent).toContain('Preview: notes.md');
});

test('shows an edit within 300 ms', async () => {
  await render('old');
  await wait(1000);

  await render('new');
  await wait(299);

  expect(article().textContent).toBe('new\n');
});

test('keeps updating during nonstop typing', async () => {
  await render('');
  await wait(1000);

  // One key every 50 ms, so there is never a pause.
  let text = '';
  for (let i = 0; i < 10; i++) {
    text += 'a';
    await render(text);
    await wait(50);
  }

  expect(article().textContent!.trim().length).toBeGreaterThanOrEqual(7);
});

test('does not render scripts', async () => {
  await render('<script>alert(1)</script><img src="x" onerror="alert(1)">');

  expect(article().querySelector('script')).toBeNull();
  expect(article().innerHTML).not.toContain('alert');
});

test.each([
  ['[web](https://example.com)', false],
  ['[empty]()', true],
  ['[**bold** file](other.md)', true],
  ['[section](#section)', true],
])('clicking %s: blocked is %s', async (markdown, blocked) => {
  await render(markdown);
  const link = article().querySelector('a')!;
  const event = new MouseEvent('click', { bubbles: true, cancelable: true });
  let wasBlocked: boolean | undefined;
  // Runs after the panel's handler. Stops jsdom from trying to navigate.
  window.addEventListener(
    'click',
    () => {
      wasBlocked = event.defaultPrevented;
      event.preventDefault();
    },
    { once: true },
  );

  await act(() => {
    (link.firstElementChild ?? link).dispatchEvent(event);
  });

  expect(wasBlocked).toBe(blocked);
});

test('the close button asks to close the preview', async () => {
  await render('text');

  await act(() =>
    container
      .querySelector<HTMLButtonElement>('[aria-label="Close preview"]')!
      .click(),
  );

  expect(onClose).toHaveBeenCalledTimes(1);
});
