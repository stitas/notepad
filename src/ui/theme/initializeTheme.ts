import { ThemeColorMapper } from './ThemeColorMapper';

export async function initializeTheme(): Promise<void> {
  const settings = await window.api.readThemeSettings().catch(() => undefined);
  const darkMode = window.matchMedia('(prefers-color-scheme: dark)'); // If theme from settings not available take device default

  const applyTheme = () => {
    const mapper = new ThemeColorMapper(
      settings?.theme ?? (darkMode.matches ? 'dark' : 'light'),
      settings?.customColors,
    );
    mapper.applyTo(document.documentElement);
  };

  applyTheme();
  darkMode.addEventListener('change', applyTheme);
}
