import type { PluginManifest } from '../plugins/LanguagePlugin';

export type PluginScript = {
  manifest: PluginManifest;
  source: string;
};

export interface PluginApi {
  readPlugins(): Promise<PluginScript[]>;
  openPluginFolder(): Promise<void>;
}
