// IPC channel names shared by the main process and the preload script.
// Always use these constants instead of writing channel names as strings.
export const IpcChannels = {
  /** main -> renderer: a file was opened; payload is OpenedFilePayload. */
  FileOpened: 'file:opened',
} as const;

export type IpcChannel = (typeof IpcChannels)[keyof typeof IpcChannels];
