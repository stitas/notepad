import type { Settings } from '../../shared/models/Settings';
import { ThemeColorMapper } from '../theme/ThemeColorMapper';

const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)');

export function applySettings(
  settings: Settings,
  root: HTMLElement = document.documentElement,
): void {
  const theme =
    settings.theme === 'system'
      ? systemDark().matches
        ? 'dark'
        : 'light'
      : settings.theme;
  new ThemeColorMapper(theme, settings.customColors).applyTo(root);

  const family = settings.fontFamily.replaceAll('"', '');
  root.style.setProperty('--editor-font-family', `"${family}", monospace`);
  root.style.setProperty('--editor-font-size', `${settings.fontSize}pt`);
}

export function onSystemThemeChange(callback: () => void): () => void {
  const query = systemDark();
  query.addEventListener('change', callback);
  return () => query.removeEventListener('change', callback);
}
