// IPC channel names shared by the main process and the preload script.
// Always use these constants instead of writing channel names as strings.
export const IpcChannels = {
  /** main -> renderer: a menu item was clicked; payload is a MenuCommand. */
  MenuCommand: 'menu:command',
  /** renderer -> main (invoke): show the open dialog and read the chosen file. */
  OpenFile: 'file:open',
  /** renderer -> main (invoke): write text to a path main already handed out. */
  SaveFile: 'file:save',
  /** renderer -> main (invoke): show the save dialog and write text there. */
  SaveFileAs: 'file:save-as',
  /** renderer -> main (invoke): ask whether to save a file before closing it. */
  ConfirmUnsavedChanges: 'file:confirm-unsaved-changes',
  /** main -> renderer: the user tried to close the window. */
  CloseRequested: 'window:close-requested',
  /** renderer -> main (send): unsaved tabs are dealt with; close the window. */
  ConfirmClose: 'window:confirm-close',
  /** renderer -> main (invoke): read theme preferences from settings.json. */
  ReadThemeSettings: 'settings:read-theme',
  /** renderer -> main (invoke): read all settings. */
  GetSettings: 'settings:get',
  /** renderer -> main (invoke): change one setting and save settings.json. */
  UpdateSetting: 'settings:update',
  /** renderer -> main (invoke): discover plugin manifests and scripts. */
  ReadPlugins: 'plugins:read',
  /** renderer -> main (invoke): show the plugins folder in the file manager. */
  OpenPluginFolder: 'plugins:open-folder',
} as const;

export type IpcChannel = (typeof IpcChannels)[keyof typeof IpcChannels];
