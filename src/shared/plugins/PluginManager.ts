import type { LanguagePlugin } from './LanguagePlugin';

const normalizeExtension = (extension: string) => {
  const lower = extension.trim().toLowerCase();
  return lower.startsWith('.') ? lower : `.${lower}`;
};

// Keeps the registered language plugins and finds one for a file (spec 5.4, 7.4).
export class PluginManager {
  private loaded = new Map<string, LanguagePlugin>();
  private extensionIndex = new Map<string, string>();
  private readonly disabled = new Set<string>();

  private registerPlugin(plugin: LanguagePlugin): void {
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

  replaceAll(plugins: LanguagePlugin[]): void {
    // Keep the current registry if building the replacement fails.
    const tmp = new PluginManager();
    for (const plugin of plugins) {
      tmp.registerPlugin(plugin);
    }
    this.loaded = tmp.loaded;
    this.extensionIndex = tmp.extensionIndex;
  }

  getPluginForFile(fileName: string): LanguagePlugin | undefined {
    const dot = fileName.lastIndexOf('.');
    if (dot <= 0) return undefined;
    const extension = fileName.slice(dot);

    const pluginId = this.extensionIndex.get(normalizeExtension(extension));
    if (pluginId === undefined || this.disabled.has(pluginId)) return undefined;
    return this.loaded.get(pluginId);
  }

  list(): LanguagePlugin[] {
    return [...this.loaded.values()];
  }

  setEnabled(pluginId: string, enabled: boolean): void {
    if (!this.loaded.has(pluginId)) {
      throw new Error(`Plugin "${pluginId}" is not registered`);
    }
    if (enabled) {
      this.disabled.delete(pluginId);
    } else {
      this.disabled.add(pluginId);
    }
  }

  isEnabled(pluginId: string): boolean {
    return this.loaded.has(pluginId) && !this.disabled.has(pluginId);
  }
}
