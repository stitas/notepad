import { configureStore, isPlain } from '@reduxjs/toolkit';
import { EditorDocument } from '../models/EditorDocument';
import { TextBuffer } from '../models/TextBuffer';
import editorReducer from './editorSlice';

export function createAppStore() {
  return configureStore({
    reducer: { editor: editorReducer },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        serializableCheck: {
          isSerializable: (value: unknown) =>
            value instanceof EditorDocument ||
            value instanceof TextBuffer ||
            isPlain(value),
        },
      }),
  });
}

export const store = createAppStore();

export type AppStore = ReturnType<typeof createAppStore>;
export type AppState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
