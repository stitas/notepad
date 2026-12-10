// IPC channel names shared by the main process and the preload script.
// Always use these constants instead of writing channel names as strings.
export const IpcChannels = {
  /** main -> renderer: a file was opened; payload is OpenedFilePayload. */
  FileOpened: 'file:opened',
  /** renderer -> main (invoke): show the open dialog and read the chosen file. */
  OpenFile: 'file:open',
  /** renderer -> main (invoke): write text to a path main already handed out. */
  SaveFile: 'file:save',
  /** renderer -> main (invoke): show the save dialog and write text there. */
  SaveFileAs: 'file:save-as',
} as const;

export type IpcChannel = (typeof IpcChannels)[keyof typeof IpcChannels];
