import { configureStore, isPlain } from '@reduxjs/toolkit';
import type { FileApi } from '../ipc/files';
import type { PluginApi } from '../ipc/plugins';
import { EditorDocument } from '../models/EditorDocument';
import { EditCommand } from '../models/EditCommand';
import { TextBuffer } from '../models/TextBuffer';
import { UndoManager } from '../models/UndoManager';
import { ValidationService } from '../services/ValidationService';
import editorReducer from './editor/editorSlice';
import { registerValidationListener } from './editor/registerValidationListener';
import { createPluginRuntime } from './pluginThunks';
import pluginsReducer from './plugins/pluginsSlice';
import previewReducer from './preview/previewSlice';

type AppApi = FileApi & Partial<Pick<PluginApi, 'readPlugins'>>;
type ThunkExtra = {
  api: AppApi;
  plugins: ReturnType<typeof createPluginRuntime>;
};

/**
 * Creates the Redux store. The API is passed to thunks as their extra
 * argument, so the store never touches `window.api` itself: the UI passes the
 * real API and tests pass a fake.
 */
export function createAppStore(api: AppApi) {
  const plugins = createPluginRuntime(api);
  const extraArgument: ThunkExtra = { api, plugins };
  const store = configureStore({
    reducer: {
      editor: editorReducer,
      plugins: pluginsReducer,
      preview: previewReducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        thunk: { extraArgument },
        serializableCheck: {
          isSerializable: (value: unknown) =>
            value instanceof EditorDocument ||
            value instanceof TextBuffer ||
            value instanceof EditCommand ||
            value instanceof UndoManager ||
            isPlain(value),
        },
      }),
  });

  registerValidationListener(store, new ValidationService(plugins.manager));
  return store;
}

export type AppStore = ReturnType<typeof createAppStore>;
export type AppState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
