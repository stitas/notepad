import { useState, type Ref } from 'react';
import {
  reloadPlugins,
  setPluginEnabled,
} from '../../shared/store/pluginThunks';
import { selectPlugins } from '../../shared/store/plugins/pluginsSlice';
import { useAppDispatch, useAppSelector } from '../hooks/store';

export default function PluginDialog({ ref }: { ref: Ref<HTMLDialogElement> }) {
  const plugins = useAppSelector(selectPlugins);
  const dispatch = useAppDispatch();
  const [reloading, setReloading] = useState(false);
  const [error, setError] = useState('');

  async function run(action: 'reload' | 'openFolder') {
    const isReload = action === 'reload';
    setError('');
    if (isReload) setReloading(true);
    try {
      if (isReload) await dispatch(reloadPlugins()).unwrap();
      else await window.api.openPluginFolder();
    } catch (error) {
      setError((error as { message?: string })?.message ?? String(error));
    } finally {
      if (isReload) setReloading(false);
    }
  }

  return (
    <dialog ref={ref} className="modal">
      <div className="modal-box flex max-h-[85vh] w-11/12 max-w-md flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Plugin Manager</h2>
          <form method="dialog">
            <button type="submit" className="btn btn-ghost btn-sm">
              Close
            </button>
          </form>
        </div>
        <ul className="min-h-0 divide-y divide-base-300 overflow-y-auto">
          {plugins.map(({ manifest, enabled }) => (
            <li key={manifest.pluginId}>
              <label className="flex cursor-pointer items-center justify-between gap-4 py-2">
                <span className="min-w-0 wrap-anywhere">
                  {manifest.name}
                  <span className="ml-2 text-sm opacity-60">
                    {manifest.version}
                  </span>
                </span>
                <input
                  className="toggle toggle-sm toggle-primary shrink-0"
                  type="checkbox"
                  checked={enabled}
                  onChange={(event) =>
                    dispatch(
                      setPluginEnabled({
                        pluginId: manifest.pluginId,
                        enabled: event.target.checked,
                      }),
                    )
                  }
                />
              </label>
            </li>
          ))}
        </ul>
        {error && <p className="text-sm wrap-break-word text-error">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => void run('openFolder')}
          >
            Open folder
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={reloading}
            onClick={() => void run('reload')}
          >
            {reloading ? 'Reloading…' : 'Reload all plugins'}
          </button>
        </div>
      </div>
      <form method="dialog" className="modal-backdrop">
        <button type="submit">Close</button>
      </form>
    </dialog>
  );
}
