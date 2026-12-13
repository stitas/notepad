import React from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { createAppStore } from '../shared/store/store';
import App from './App';
import { initializeTheme } from './theme/initializeTheme';
import './index.css';

async function start() {
  await initializeTheme();

  const store = createAppStore(window.api);
  createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <Provider store={store}>
        <App />
      </Provider>
    </React.StrictMode>,
  );
}

void start();
