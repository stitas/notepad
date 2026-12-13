import type { DiagnosticError } from '../models/DiagnosticError';
import type { Token } from '../models/Token';

// Contents of a plugin's manifest.json (spec 7.4).
export type PluginManifest = {
  pluginId: string;
  name: string;
  version: string;
  languageIds: string[];
  fileExtensions: string[];
  entryPoint: string;
};

export interface LanguagePlugin {
  getManifest(): PluginManifest;
  tokenize(text: string): Token[];
  validate(text: string): DiagnosticError[];
}
