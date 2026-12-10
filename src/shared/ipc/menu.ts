/** Commands from the File menu. */
export type FileCommand = 'open' | 'save' | 'saveAs';

/**
 * Commands the native menu sends to the UI. The UI decides what to do.
 * Add an `EditCommand` ('undo' | 'redo') here with undo/redo (#7).
 */
export type MenuCommand = FileCommand;
