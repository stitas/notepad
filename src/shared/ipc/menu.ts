/** Commands from the File menu. */
type FileCommand = 'new' | 'open' | 'save' | 'saveAs';

/** Commands from the Edit menu. */
type EditCommand = 'undo' | 'redo';

/** Commands from the Plugin menu. */
type PluginCommand = 'openPluginManager';

/** Commands from the View menu. */
export type ViewCommand = 'togglePreview';

/** Commands from the Settings menu. */
type SettingsCommand = 'settings';

/**
 * Commands the native menu sends to the UI. The UI decides what to do.
 */
export type MenuCommand =
  | FileCommand
  | EditCommand
  | PluginCommand
  | ViewCommand
  | SettingsCommand;
