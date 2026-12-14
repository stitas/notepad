import { createSlice } from '@reduxjs/toolkit';
import { handlePluginsChanged } from './handlers/pluginsChanged';
import type { PluginStatus } from './types';

const initialState: PluginStatus[] = [];

const pluginsSlice = createSlice({
  name: 'plugins',
  initialState,
  reducers: {
    pluginsChanged: handlePluginsChanged,
  },
  selectors: {
    selectPlugins: (state) => state,
  },
});

export const { pluginsChanged } = pluginsSlice.actions;
export const { selectPlugins } = pluginsSlice.selectors;
export default pluginsSlice.reducer;
