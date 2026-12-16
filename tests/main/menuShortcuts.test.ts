import { EventEmitter } from 'node:events';
import type {
  BrowserWindow,
  Input,
  MenuItem,
  MenuItemConstructorOptions,
} from 'electron';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { IpcChannels } from '../../src/shared/ipc/channels';

const menu = vi.hoisted(() => ({
  buildFromTemplate: vi.fn((template: MenuItemConstructorOptions[]) => ({
    template,
  })),
  setApplicationMenu: vi.fn(),
}));

vi.mock('electron', () => ({ Menu: menu }));

const keyDown: Input = {
  type: 'keyDown',
  key: 'z',
  code: 'KeyZ',
  isAutoRepeat: false,
  isComposing: false,
  shift: false,
  control: false,
  alt: false,
  meta: false,
  location: 0,
  modifiers: [],
};

afterEach(() => vi.unstubAllGlobals());

describe.each(['darwin', 'win32', 'linux'])('%s shortcuts', (platform) => {
  const isMac = platform === 'darwin';
  const primaryModifier = { control: !isMac, meta: isMac };
  let createMenu: typeof import('../../src/main/menu').createMenu;

  beforeEach(async () => {
    vi.clearAllMocks();
    vi.resetModules();
    vi.stubGlobal('process', { ...process, platform });
    ({ createMenu } = await import('../../src/main/menu'));
  });

  function createWebContents() {
    const webContents = Object.assign(new EventEmitter(), { send: vi.fn() });
    createMenu({ webContents } as unknown as BrowserWindow);
    return webContents;
  }

  test('menus show the platform shortcuts', () => {
    createWebContents();
    const template = menu.buildFromTemplate.mock.calls[0][0];
    const items = template.flatMap((item) =>
      Array.isArray(item.submenu) ? item.submenu : [],
    );

    expect(
      Object.fromEntries(
        items
          .filter((item) => item.accelerator)
          .map((item) => [item.label, item.accelerator]),
      ),
    ).toEqual({
      'New file': 'CmdOrCtrl+N',
      'Open file...': 'CmdOrCtrl+O',
      Save: 'CmdOrCtrl+S',
      'Save as...': 'CmdOrCtrl+Shift+S',
      'Markdown preview': 'CmdOrCtrl+Shift+V',
      Undo: 'CmdOrCtrl+Z',
      Redo: isMac ? 'CmdOrCtrl+Shift+Z' : 'CmdOrCtrl+Y',
    });
  });

  test('clicking the top-level Plugins item opens Plugin Manager directly', () => {
    const webContents = createWebContents();
    const template = menu.buildFromTemplate.mock.calls[0][0];
    const plugins = template.find((item) => item.label === 'Plugins');
    expect(plugins?.submenu).toBeUndefined();
    plugins?.click?.(plugins as unknown as MenuItem, undefined, {});

    expect(webContents.send.mock.calls).toEqual([
      [IpcChannels.MenuCommand, 'openPluginManager'],
    ]);
  });

  test.each([
    { name: 'new', input: { key: 'n' }, command: 'new' },
    { name: 'open', input: { key: 'o' }, command: 'open' },
    { name: 'save', input: { key: 's' }, command: 'save' },
    {
      name: 'save as',
      input: { key: 's', shift: true },
      command: 'saveAs',
    },
    {
      name: 'Markdown preview',
      input: { key: 'v', shift: true },
      command: 'togglePreview',
    },
    { name: 'undo', input: {}, command: 'undo' },
    { name: 'undo with Caps Lock', input: { key: 'Z' }, command: 'undo' },
    {
      name: 'redo',
      input: { key: isMac ? 'z' : 'y', shift: isMac },
      command: 'redo',
    },
  ])(
    '$name prevents default handling and sends exactly one command',
    ({ input, command }) => {
      const webContents = createWebContents();
      const event = { preventDefault: vi.fn() };

      webContents.emit('before-input-event', event, {
        ...keyDown,
        ...primaryModifier,
        ...input,
      });

      expect(event.preventDefault).toHaveBeenCalledOnce();
      expect(webContents.send.mock.calls).toEqual([
        [IpcChannels.MenuCommand, command],
      ]);
    },
  );

  test.each([
    { name: 'key release', input: { type: 'keyUp' } },
    { name: 'composition', input: { isComposing: true } },
    { name: 'Alt modifier', input: { alt: true } },
    { name: 'both primary modifiers', input: { control: true, meta: true } },
    { name: 'no modifier', input: { control: false, meta: false } },
    {
      name: 'wrong platform modifier',
      input: { control: isMac, meta: !isMac },
    },
    {
      name: 'other platform redo',
      input: { key: isMac ? 'y' : 'z', shift: !isMac },
    },
    { name: 'unregistered shortcut', input: { key: 'p' } },
    { name: 'paste', input: { key: 'v' } },
    { name: 'open with extra Shift', input: { key: 'o', shift: true } },
  ])('$name is left untouched', ({ input }) => {
    const webContents = createWebContents();
    const event = { preventDefault: vi.fn() };

    webContents.emit('before-input-event', event, {
      ...keyDown,
      ...primaryModifier,
      ...input,
    });

    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(webContents.send).not.toHaveBeenCalled();
  });

  test('key release does not dispatch a second undo command', () => {
    const webContents = createWebContents();
    const downEvent = { preventDefault: vi.fn() };
    const upEvent = { preventDefault: vi.fn() };

    webContents.emit('before-input-event', downEvent, {
      ...keyDown,
      ...primaryModifier,
    });
    webContents.emit('before-input-event', upEvent, {
      ...keyDown,
      ...primaryModifier,
      type: 'keyUp',
    });

    expect(downEvent.preventDefault).toHaveBeenCalledOnce();
    expect(upEvent.preventDefault).not.toHaveBeenCalled();
    expect(webContents.send.mock.calls).toEqual([
      [IpcChannels.MenuCommand, 'undo'],
    ]);
  });
});
