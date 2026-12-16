// Types for the file API the preload script exposes on `window.api`.
// Everything here crosses the IPC boundary, so it must stay plain data.

export type LineEnding = 'lf' | 'crlf';

/** UTF-8 byte order mark, as decoded text. */
export const BOM = '\uFEFF';

/** File data sent from the main process to the UI. */
export type OpenedFilePayload = {
  filePath: string;
  fileName: string;
  encoding: string;
  text: string;
  /** Missing means `lf` with no BOM, like a new file. */
  lineEnding?: LineEnding;
  hasBom?: boolean;
};

/** A file written by Save As. */
export type SavedFile = {
  filePath: string;
  fileName: string;
};

export type FileErrorCode =
  | 'NOT_FOUND'
  | 'PERMISSION'
  | 'IS_DIRECTORY'
  | 'NOT_UTF8'
  | 'NOT_ALLOWED'
  | 'INVALID_ARGUMENT'
  | 'UNKNOWN';

export type FileError = {
  code: FileErrorCode;
  message: string;
};

/** The user's answer to the unsaved-changes prompt. */
export type UnsavedChangesChoice = 'save' | 'discard' | 'cancel';

/** File operations never throw across IPC; they return a result instead. */
export type FileResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: FileError };

/**
 * File operations available to the UI. The UI can only save to paths the main
 * process handed out (via openFile or saveFileAs); it never reads or writes
 * arbitrary paths. A `null` value means the user cancelled the dialog.
 */
export interface FileApi {
  openFile(): Promise<FileResult<OpenedFilePayload | null>>;
  saveFile(filePath: string, text: string): Promise<FileResult<void>>;
  saveFileAs(
    text: string,
    suggestedName?: string,
  ): Promise<FileResult<SavedFile | null>>;
  confirmUnsavedChanges(
    fileName: string,
  ): Promise<FileResult<UnsavedChangesChoice>>;
}
