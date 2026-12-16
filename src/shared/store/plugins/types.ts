import type { PluginManifest } from '../../plugins/LanguagePlugin';

export type PluginStatus = {
  manifest: PluginManifest;
  enabled: boolean;
};
