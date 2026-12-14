import type { PayloadAction } from '@reduxjs/toolkit';
import type { PluginStatus } from '../types';

export function handlePluginsChanged(
  _state: PluginStatus[],
  { payload }: PayloadAction<PluginStatus[]>,
) {
  return payload;
}
