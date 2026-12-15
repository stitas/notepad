import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  DEFAULT_SETTINGS,
  parseSettings,
  validateSetting,
  type SettingKey,
  type Settings,
} from '../../shared/models/Settings';

/** Thrown by `update` when a value is not allowed. */
export class InvalidSettingError extends Error {
  constructor(key: string) {
    super(`Invalid value for setting "${key}"`);
    this.name = 'InvalidSettingError';
  }
}

/** Reads and writes settings.json. Runs in the main process only. */
export class SettingsManager {
  private current: Settings = { ...DEFAULT_SETTINGS };
  // The last write. Each new write waits for it, so writes never overlap.
  private writing: Promise<void> = Promise.resolve();

  constructor(private readonly filePath: string) {}

  /** The settings in memory right now. */
  get(): Settings {
    return this.current;
  }

  /** Reads settings.json. Uses defaults if it is missing or broken. */
  async load(): Promise<Settings> {
    try {
      const text = await readFile(this.filePath, 'utf8');
      this.current = parseSettings(JSON.parse(text));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        console.warn('Could not read settings.json, using defaults:', error);
      }
      this.current = { ...DEFAULT_SETTINGS };
    }
    return this.current;
  }

  /** Writes the current settings to settings.json. */
  save(): Promise<void> {
    const json = `${JSON.stringify(this.current, null, 2)}\n`;
    this.writing = this.writing
      .catch(() => {}) // a failed earlier write must not block this one
      .then(() => this.write(json));
    return this.writing;
  }

  private async write(json: string): Promise<void> {
    await mkdir(path.dirname(this.filePath), { recursive: true });
    await writeFile(this.filePath, json, 'utf8');
  }

  /** Changes one setting and saves the file. Throws if the value is invalid. */
  async update<K extends SettingKey>(
    key: K,
    value: unknown,
  ): Promise<Settings> {
    const valid = validateSetting(key, value);
    if (valid === undefined) throw new InvalidSettingError(key);

    this.current = { ...this.current, [key]: valid };
    await this.save();
    return this.current;
  }
}
