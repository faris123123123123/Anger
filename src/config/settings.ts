export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  screenShake: boolean;
  visualEffects: boolean;
  vibration: boolean;
}

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.8,
  musicVolume: 0.35,
  sfxVolume: 0.65,
  muted: false,
  screenShake: true,
  visualEffects: true,
  vibration: false,
};

export function sanitizeSettings(value: unknown): GameSettings {
  if (!value || typeof value !== 'object') return { ...DEFAULT_SETTINGS };
  const input = value as Partial<Record<keyof GameSettings, unknown>>;
  const volume = (candidate: unknown, fallback: number) =>
    typeof candidate === 'number' && Number.isFinite(candidate)
      ? Math.max(0, Math.min(1, candidate))
      : fallback;

  return {
    masterVolume: volume(input.masterVolume, DEFAULT_SETTINGS.masterVolume),
    musicVolume: volume(input.musicVolume, DEFAULT_SETTINGS.musicVolume),
    sfxVolume: volume(input.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
    muted: typeof input.muted === 'boolean' ? input.muted : DEFAULT_SETTINGS.muted,
    screenShake:
      typeof input.screenShake === 'boolean' ? input.screenShake : DEFAULT_SETTINGS.screenShake,
    visualEffects:
      typeof input.visualEffects === 'boolean'
        ? input.visualEffects
        : DEFAULT_SETTINGS.visualEffects,
    vibration: typeof input.vibration === 'boolean' ? input.vibration : DEFAULT_SETTINGS.vibration,
  };
}
