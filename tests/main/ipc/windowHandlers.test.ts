import type { BrowserWindow } from 'electron';
import { beforeEach, expect, test, vi } from 'vitest';

const openExternal = vi.hoisted(() => vi.fn(async (_url: string) => {}));

vi.mock('electron', () => ({
  BrowserWindow: {},
  ipcMain: {},
  shell: { openExternal },
}));

const { guardNavigation } =
  await import('../../../src/main/ipc/windowHandlers');

const DEV_URL = 'http://localhost:5173/';
const PACKAGED_URL = 'file:///app/index.html';

type NavigateEvent = { url: string; preventDefault: () => void };

// A guarded window on `appUrl`, with functions that act like its user.
function createWindow(appUrl: string) {
  let onNavigate!: (event: NavigateEvent) => void;
  let onOpen!: (details: { url: string }) => { action: string };
  guardNavigation({
    webContents: {
      getURL: () => appUrl,
      on: (_name: string, listener: typeof onNavigate) => {
        onNavigate = listener;
      },
      setWindowOpenHandler: (handler: typeof onOpen) => {
        onOpen = handler;
      },
    },
  } as unknown as BrowserWindow);

  return {
    /** Returns whether the window stayed on the app's page. */
    click(url: string) {
      const preventDefault = vi.fn();
      onNavigate({ url, preventDefault });
      return preventDefault.mock.calls.length > 0;
    },
    ctrlClick: (url: string) => onOpen({ url }),
  };
}

beforeEach(() => openExternal.mockClear());

test.each([DEV_URL, PACKAGED_URL])(
  'opens web links in the system browser when the app is at %s',
  (appUrl) => {
    const window = createWindow(appUrl);

    expect(window.click('https://example.com/a')).toBe(true);
    expect(window.ctrlClick('http://example.com/b')).toEqual({
      action: 'deny',
    });
    expect(openExternal.mock.calls).toEqual([
      ['https://example.com/a'],
      ['http://example.com/b'],
    ]);
  },
);

test.each([
  [PACKAGED_URL, 'file:///app/other.md'],
  [PACKAGED_URL, 'ms-settings:display'],
  [DEV_URL, `${DEV_URL}other.md`],
])('at %s, blocks %s without opening it', (appUrl, url) => {
  const window = createWindow(appUrl);

  expect(window.click(url)).toBe(true);
  expect(window.ctrlClick(url)).toEqual({ action: 'deny' });
  expect(openExternal).not.toHaveBeenCalled();
});

test('lets the page reload itself', () => {
  expect(createWindow(DEV_URL).click(DEV_URL)).toBe(false);
  expect(openExternal).not.toHaveBeenCalled();
});
