import React from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { reloadPlugins } from '../shared/store/pluginThunks';
import { createAppStore } from '../shared/store/store';
import App from './App';
import { applySettings } from './settings/applySettings';
import { SettingsProvider } from './settings/SettingsContext';
import './index.css';

async function start() {
  // Load settings before the first render, so the app does not flash
  // in the wrong theme or font.
  const settings = await window.api.getSettings();
  applySettings(settings);

  const store = createAppStore(window.api);
  void store
    .dispatch(reloadPlugins())
    .unwrap()
    .catch((error) => {
      console.warn('Could not load plugins', error);
    });
  createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <Provider store={store}>
        <SettingsProvider initialSettings={settings}>
          <App />
        </SettingsProvider>
      </Provider>
    </React.StrictMode>,
  );
}

void start();
