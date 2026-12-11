import type { BrowserWindow } from 'electron';
import type { MenuCommand } from '../../shared/ipc/menu';
import { resolveShortcut } from '../shortcuts';

type CommandHandler = (command: MenuCommand) => void;

export const registerKeyboardShortcuts = (
  window: BrowserWindow,
  send: CommandHandler,
): void => {
  window.webContents.on('before-input-event', (event, input) => {
    const command = resolveShortcut(input);

    if (!command) return;

    event.preventDefault();
    send(command);
  });
};
