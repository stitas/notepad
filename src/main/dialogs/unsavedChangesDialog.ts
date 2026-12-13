import { BrowserWindow, dialog } from 'electron';
import type { UnsavedChangesChoice } from '../../shared/ipc/files';

// Button order matters: the index the dialog returns maps to this list.
const buttons: { label: string; result: UnsavedChangesChoice }[] = [
  { label: 'Save', result: 'save' },
  { label: "Don't save", result: 'discard' },
  { label: 'Cancel', result: 'cancel' },
];
const cancelId = buttons.findIndex((button) => button.result === 'cancel');

/** Asks whether to save `fileName` before closing it (spec 3.2.1). */
export const showUnsavedChangesDialog = async (
  window: BrowserWindow | null,
  fileName: string,
): Promise<UnsavedChangesChoice> => {
  const options: Electron.MessageBoxOptions = {
    type: 'warning',
    message: `Save changes to ${fileName} before closing?`,
    detail: "Your changes will be lost if you don't save them.",
    buttons: buttons.map((button) => button.label),
    defaultId: 0,
    // Esc and closing the dialog count as Cancel.
    cancelId,
    noLink: true,
  };
  const { response } = window
    ? await dialog.showMessageBox(window, options)
    : await dialog.showMessageBox(options);
  return buttons[response]?.result ?? 'cancel';
};
