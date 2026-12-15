import type { Input } from 'electron';
import type { MenuCommand } from '../shared/ipc/menu';

type Shortcut = {
  key: string;
  modifier: string;
  shift: boolean;
};

const isMac = process.platform === 'darwin';

const shortcuts: Record<MenuCommand, Shortcut> = {
  open: { key: 'O', modifier: 'CmdOrCtrl', shift: false },
  save: { key: 'S', modifier: 'CmdOrCtrl', shift: false },
  saveAs: { key: 'S', modifier: 'CmdOrCtrl', shift: true },
  togglePreview: { key: 'V', modifier: 'CmdOrCtrl', shift: true },
  undo: { key: 'Z', modifier: 'CmdOrCtrl', shift: false },
  redo: { key: isMac ? 'Z' : 'Y', modifier: 'CmdOrCtrl', shift: isMac },
};

export const getAccelerator = (command: MenuCommand): string => {
  const shortcut = shortcuts[command];
  return [
    shortcut.modifier,
    ...(shortcut.shift ? ['Shift'] : []),
    shortcut.key,
  ].join('+');
};

export const resolveShortcut = (input: Input): MenuCommand | undefined => {
  // Ignore key releases, composition, and unsupported modifier combinations.
  if (
    input.type !== 'keyDown' ||
    input.isComposing ||
    input.alt ||
    !(isMac ? input.meta && !input.control : input.control && !input.meta)
  ) {
    return undefined;
  }

  return (Object.keys(shortcuts) as MenuCommand[]).find((command) => {
    const shortcut = shortcuts[command];
    return (
      shortcut.key.toLowerCase() === input.key.toLowerCase() &&
      shortcut.shift === input.shift
    );
  });
};
