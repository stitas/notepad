import { configureStore, isPlain } from '@reduxjs/toolkit';
import type { FileApi } from '../ipc/files';
import { EditorDocument } from '../models/EditorDocument';
import { EditCommand } from '../models/EditCommand';
import { TextBuffer } from '../models/TextBuffer';
import { UndoManager } from '../models/UndoManager';
import editorReducer from './editor/editorSlice';
import { registerPlugins } from './plugins';
import previewReducer from './preview/previewSlice';

/**
 * Creates the Redux store. `fileApi` is passed to thunks as their extra
 * argument, so the store never touches `window.api` itself: the UI passes the
 * real API and tests pass a fake.
 */
export function createAppStore(fileApi: FileApi) {
  const store = configureStore({
    reducer: { editor: editorReducer, preview: previewReducer },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        thunk: { extraArgument: fileApi },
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

  registerPlugins(store);
  return store;
}

export type AppStore = ReturnType<typeof createAppStore>;
export type AppState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
