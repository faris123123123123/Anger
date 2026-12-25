import { CONTROL_ACTIONS, DEFAULT_CONTROLS, isValidBindings, normalizeBinding } from '../config/controls';
import type { ControlAction, ControlBindings } from '../config/controls';
import { DEFAULT_SETTINGS, sanitizeSettings } from '../config/settings';
import type { GameSettings } from '../config/settings';

const CONTROLS_KEY = 'anger-controls';
const SETTINGS_KEY = 'anger-settings';

function readStoredValue(key: string): unknown {
  try {
    const value = window.localStorage.getItem(key);
    return value ? JSON.parse(value) as unknown : undefined;
  } catch (error) {
    console.warn(`Unable to read ${key} from local storage.`, error);
    return undefined;
  }
}

function writeStoredValue(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn(`Unable to save ${key} to local storage.`, error);
    return false;
  }
}

class SettingsManager {
  private controls: ControlBindings;
  private gameSettings: GameSettings;

  constructor() {
    const savedControls = readStoredValue(CONTROLS_KEY);
    const savedSettings = readStoredValue(SETTINGS_KEY);
    this.controls = isValidBindings(savedControls)
      ? { ...savedControls }
      : { ...DEFAULT_CONTROLS };
    this.gameSettings = sanitizeSettings(savedSettings ?? DEFAULT_SETTINGS);
  }

  getControls(): ControlBindings {
    return { ...this.controls };
  }

  getSettings(): GameSettings {
    return { ...this.gameSettings };
  }

  setBinding(action: ControlAction, value: string): boolean {
    const binding = normalizeBinding(value);
    if (!binding) return false;
    const collision = CONTROL_ACTIONS.some(
      (candidate) => candidate !== action && this.controls[candidate] === binding,
    );
    if (collision) return false;

    const previous = this.controls;
    this.controls = { ...previous, [action]: binding };
    if (writeStoredValue(CONTROLS_KEY, this.controls)) return true;
    this.controls = previous;
    return false;
  }

  resetControls(): boolean {
    this.controls = { ...DEFAULT_CONTROLS };
    return writeStoredValue(CONTROLS_KEY, this.controls);
  }

  updateSettings(settings: GameSettings): boolean {
    this.gameSettings = sanitizeSettings(settings);
    return writeStoredValue(SETTINGS_KEY, this.gameSettings);
  }
}

export const settingsManager = new SettingsManager();
