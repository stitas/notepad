import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  DEFAULT_SETTINGS,
  type SettingKey,
  type Settings,
} from '../../shared/models/Settings';
import { applySettings, onSystemThemeChange } from './applySettings';

type SettingsContextValue = {
  settings: Settings;
  updateSetting: <K extends SettingKey>(
    key: K,
    value: Settings[K],
  ) => Promise<string | null>;
};

const SettingsContext = createContext<SettingsContextValue>({
  settings: DEFAULT_SETTINGS,
  updateSetting: async () => 'Settings are not available',
});

type SettingsProviderProps = {
  initialSettings: Settings;
  children: ReactNode;
};

export function SettingsProvider({
  initialSettings,
  children,
}: SettingsProviderProps) {
  const [settings, setSettings] = useState(initialSettings);

  useEffect(() => {
    applySettings(settings);
    if (settings.theme !== 'system') return;
    return onSystemThemeChange(() => applySettings(settings));
  }, [settings]);

  const updateSetting = useCallback<SettingsContextValue['updateSetting']>(
    async (key, value) => {
      const result = await window.api.updateSetting(key, value);
      if (!result.ok) return result.message;
      setSettings(result.settings);
      return null;
    },
    [],
  );

  const value = useMemo(
    () => ({ settings, updateSetting }),
    [settings, updateSetting],
  );
  return <SettingsContext value={value}>{children}</SettingsContext>;
}

export function useSettings(): SettingsContextValue {
  return useContext(SettingsContext);
}

export { SettingsContext };
