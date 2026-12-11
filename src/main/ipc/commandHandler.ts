import type { BrowserWindow, Input } from 'electron';
import type { MenuCommand } from '../../shared/ipc/menu';

type CommandHandler = (command: MenuCommand) => void;

const resolveShortcut = (input: Input): MenuCommand | undefined => {
  const isKeyDown = input.type === 'keyDown';

  if (!isKeyDown || input.isComposing || input.alt) {
    return undefined;
  }

  const key = input.key.toLowerCase();
  const hasModifier = input.control || input.meta;

  if (key === 'z' && hasModifier && !input.shift) return 'undo';
  if (key === 'y'&& hasModifier && !input.shift) return 'redo';

  return undefined;
};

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