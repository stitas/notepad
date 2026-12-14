import React from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { reloadPlugins } from '../shared/store/pluginThunks';
import { createAppStore } from '../shared/store/store';
import App from './App';
import { initializeTheme } from './theme/initializeTheme';
import './index.css';

async function start() {
  await initializeTheme();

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
        <App />
      </Provider>
    </React.StrictMode>,
  );
}

void start();
