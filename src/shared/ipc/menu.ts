/** Commands from the File menu. */
export type FileCommand = 'open' | 'save' | 'saveAs';

/** Commands from the Edit menu. */
export type EditCommand = 'undo' | 'redo';

/** Commands from the Settings menu. */
export type AppCommand = 'settings';

/**
 * Commands the native menu sends to the UI. The UI decides what to do.
 */
export type MenuCommand = FileCommand | EditCommand | AppCommand;
