import { createAsyncThunk } from '@reduxjs/toolkit';
import type { PluginApi, PluginScript } from '../ipc/plugins';
import type { LanguagePlugin } from '../plugins/LanguagePlugin';
import { JsPlugin } from '../plugins/javascript/JsPlugin';
import { JsonPlugin } from '../plugins/json/JsonPlugin';
import { MarkdownPlugin } from '../plugins/markdown/MarkdownPlugin';
import { PluginManager } from '../plugins/PluginManager';
import { loadThirdPartyPlugin } from '../plugins/ThirdPartyPlugin';
import { pluginsChanged } from './plugins/pluginsSlice';
import type { AppDispatch, AppState } from './store';

const PLUGIN_LOAD_TIMEOUT_MS = 7000;

const createPluginThunk = createAsyncThunk.withTypes<{
  state: AppState;
  dispatch: AppDispatch;
  extra: { plugins: ReturnType<typeof createPluginRuntime> };
}>();

function withTimeout<T>(promise: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error('Plugin load timed out')),
      PLUGIN_LOAD_TIMEOUT_MS,
    );
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function getPluginStatuses(manager: PluginManager) {
  return manager.list().map((plugin) => {
    const manifest = plugin.getManifest();
    return { manifest, enabled: manager.isEnabled(manifest.pluginId) };
  });
}

export function createPluginRuntime(
  pluginApi: Partial<Pick<PluginApi, 'readPlugins'>>,
) {
  const manager = new PluginManager();

  async function loadPlugins(onReloaded: () => void) {
    const bundled = [new JsonPlugin(), new MarkdownPlugin(), new JsPlugin()];
    let scripts: PluginScript[];
    try {
      scripts = (await pluginApi.readPlugins?.()) ?? [];
    } catch (error) {
      // On startup, bundled plugins are still available if discovery fails.
      if (manager.list().length === 0) {
        manager.replaceAll(bundled);
        onReloaded();
      }
      throw error;
    }

    const nextPlugins: LanguagePlugin[] = [...bundled];
    const pluginIds = new Set(
      bundled.map((plugin) => plugin.getManifest().pluginId),
    );

    for (const script of scripts) {
      const { pluginId, entryPoint } = script.manifest;
      if (pluginIds.has(pluginId)) {
        console.warn(`Skipping plugin "${pluginId}": duplicate pluginId`);
        continue;
      }

      try {
        nextPlugins.push(await withTimeout(loadThirdPartyPlugin(script)));
        pluginIds.add(pluginId);
      } catch (error) {
        console.warn(
          `Skipping plugin "${pluginId}": could not load ${entryPoint}`,
          error,
        );
      }
    }

    // Keep the old plugins available until their replacements have loaded.
    manager.replaceAll(nextPlugins);
    onReloaded();
  }

  let pendingReload: Promise<void> | undefined;
  return {
    manager,
    reload(onReloaded: () => void) {
      pendingReload ??= loadPlugins(onReloaded).finally(() => {
        pendingReload = undefined;
      });
      return pendingReload;
    },
  };
}

export const reloadPlugins = createPluginThunk(
  'plugins/reloadPlugins',
  (_: void, { dispatch, extra: { plugins } }) =>
    plugins.reload(() => {
      dispatch(pluginsChanged(getPluginStatuses(plugins.manager)));
    }),
);

export const setPluginEnabled = createPluginThunk(
  'plugins/setPluginEnabled',
  (
    { pluginId, enabled }: { pluginId: string; enabled: boolean },
    {
      dispatch,
      extra: {
        plugins: { manager },
      },
    },
  ) => {
    manager.setEnabled(pluginId, enabled);
    dispatch(pluginsChanged(getPluginStatuses(manager)));
  },
);
