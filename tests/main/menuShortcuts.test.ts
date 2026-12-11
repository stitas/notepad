import { EventEmitter } from 'node:events';
import type {
  BrowserWindow,
  Input,
  MenuItemConstructorOptions,
} from 'electron';
import { beforeEach, expect, test, vi } from 'vitest';
import { createMenu } from '../../src/main/menu';
import { IpcChannels } from '../../src/shared/ipc/channels';

const menu = vi.hoisted(() => ({
  buildFromTemplate: vi.fn((template: MenuItemConstructorOptions[]) => ({
    template,
  })),
  setApplicationMenu: vi.fn(),
}));

vi.mock('electron', () => ({ Menu: menu }));

beforeEach(() => vi.clearAllMocks());

const isMac = process.platform === 'darwin';

function createWebContents() {
  const webContents = Object.assign(new EventEmitter(), { send: vi.fn() });
  createMenu({ webContents } as unknown as BrowserWindow);
  return webContents;
}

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

test.each([
  { name: 'Ctrl+Z', input: { control: true }, command: 'undo' },
  { name: 'Ctrl+Y', input: { control: true, key: 'y' }, command: 'redo' },
  {
    name: 'Ctrl+Z with Caps Lock',
    input: { control: true, key: 'Z' },
    command: 'undo',
  },
  { name: 'Cmd+Z', input: { meta: true }, command: 'undo' },
  { name: 'Cmd+Y', input: { meta: true, key: 'y' }, command: 'redo' },
])(
  '$name blocks native history and sends exactly one command',
  ({ input, command }) => {
    const webContents = createWebContents();
    const event = { preventDefault: vi.fn() };

    webContents.emit('before-input-event', event, { ...keyDown, ...input });

    expect(event.preventDefault).toHaveBeenCalledOnce();
    expect(webContents.send.mock.calls).toEqual([
      [IpcChannels.MenuCommand, command],
    ]);
  },
);

test('key release does not dispatch a second undo command', () => {
  const webContents = createWebContents();
  const downEvent = { preventDefault: vi.fn() };
  const upEvent = { preventDefault: vi.fn() };

  webContents.emit('before-input-event', downEvent, {
    ...keyDown,
    control: true,
  });
  webContents.emit('before-input-event', upEvent, {
    ...keyDown,
    control: true,
    type: 'keyUp',
  });

  expect(downEvent.preventDefault).toHaveBeenCalledOnce();
  expect(upEvent.preventDefault).not.toHaveBeenCalled();
  expect(webContents.send.mock.calls).toEqual([
    [IpcChannels.MenuCommand, 'undo'],
  ]);
});
