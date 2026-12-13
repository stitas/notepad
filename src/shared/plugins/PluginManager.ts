import type { LanguagePlugin } from './LanguagePlugin';

export const PLAINTEXT_LANGUAGE_ID = 'plaintext';

const normalizeExtension = (extension: string) => {
  const lower = extension.trim().toLowerCase();
  return lower.startsWith('.') ? lower : `.${lower}`;
};

// Keeps the registered language plugins and finds one for a file (spec 5.4, 7.4).
export class PluginManager {
  private readonly loaded = new Map<string, LanguagePlugin>();
  private readonly extensionIndex = new Map<string, string>();
  private readonly disabled = new Set<string>();

  registerPlugin(plugin: LanguagePlugin): void {
    const manifest = plugin.getManifest();
    if (this.loaded.has(manifest.pluginId)) {
      throw new Error(`Plugin "${manifest.pluginId}" is already registered`);
    }

    this.loaded.set(manifest.pluginId, plugin);
    // If two plugins claim the same extension, the one registered last wins.
    for (const extension of manifest.fileExtensions) {
      this.extensionIndex.set(normalizeExtension(extension), manifest.pluginId);
    }
  }

  // Returns the enabled plugin for `extension`, or undefined if there is none.
  getPluginForExtension(extension: string): LanguagePlugin | undefined {
    const pluginId = this.extensionIndex.get(normalizeExtension(extension));
    if (pluginId === undefined || this.disabled.has(pluginId)) return undefined;
    return this.loaded.get(pluginId);
  }

  getPluginForFile(fileName: string): LanguagePlugin | undefined {
    const dot = fileName.lastIndexOf('.');
    if (dot <= 0) return undefined;

    return this.getPluginForExtension(fileName.slice(dot));
  }

  getLanguageIdForFile(fileName: string): string {
    const plugin = this.getPluginForFile(fileName);
    return plugin?.getManifest().languageIds[0] ?? PLAINTEXT_LANGUAGE_ID;
  }

  list(): LanguagePlugin[] {
    return [...this.loaded.values()];
  }

  setEnabled(pluginId: string, flag: boolean): void {
    if (!this.loaded.has(pluginId)) {
      throw new Error(`Plugin "${pluginId}" is not registered`);
    }
    if (flag) {
      this.disabled.delete(pluginId);
    } else {
      this.disabled.add(pluginId);
    }
  }

  isEnabled(pluginId: string): boolean {
    return this.loaded.has(pluginId) && !this.disabled.has(pluginId);
  }
}
