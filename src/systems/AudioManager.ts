import type { GameSettings } from '../config/settings';

type Effect = 'hit' | 'block' | 'break' | 'dodge' | 'menu' | 'phase';

class AudioManager {
  private context?: AudioContext;
  private musicGain?: GainNode;
  private musicOscillators: OscillatorNode[] = [];
  private settings: GameSettings;

  constructor() {
    this.settings = {
      masterVolume: 0.8,
      musicVolume: 0.35,
      sfxVolume: 0.65,
      screenShake: true,
      visualEffects: true,
      vibration: false,
    };
  }

  setSettings(settings: GameSettings): void {
    this.settings = { ...settings };
    if (this.musicGain && this.context) {
      this.musicGain.gain.setTargetAtTime(
        this.settings.masterVolume * this.settings.musicVolume * 0.035,
        this.context.currentTime,
        0.12,
      );
    }
  }

  startMusic(): void {
    const context = this.getContext();
    if (!context || this.musicOscillators.length > 0) return;
    void context.resume().catch((error: unknown) => {
      console.warn('Unable to resume the audio context.', error);
    });

    this.musicGain = context.createGain();
    this.musicGain.gain.value = this.settings.masterVolume * this.settings.musicVolume * 0.035;
    this.musicGain.connect(context.destination);
    for (const [frequency, type] of [[55, 'triangle'], [82.4, 'sine']] as const) {
      const oscillator = context.createOscillator();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      oscillator.connect(this.musicGain);
      oscillator.start();
      this.musicOscillators.push(oscillator);
    }
  }

  play(effect: Effect): void {
    const context = this.getContext();
    const volume = this.settings.masterVolume * this.settings.sfxVolume;
    if (!context || volume <= 0) return;
    void context.resume().catch((error: unknown) => {
      console.warn('Unable to resume the audio context.', error);
    });

    const presets: Record<Effect, { frequency: number; duration: number; type: OscillatorType }> = {
      hit: { frequency: 92, duration: 0.12, type: 'sawtooth' },
      block: { frequency: 430, duration: 0.16, type: 'square' },
      break: { frequency: 145, duration: 0.36, type: 'triangle' },
      dodge: { frequency: 260, duration: 0.09, type: 'sine' },
      menu: { frequency: 520, duration: 0.07, type: 'square' },
      phase: { frequency: 72, duration: 0.48, type: 'triangle' },
    };
    const preset = presets[effect];
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;
    oscillator.type = preset.type;
    oscillator.frequency.setValueAtTime(preset.frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(35, preset.frequency * 0.55), now + preset.duration);
    gain.gain.setValueAtTime(volume * 0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + preset.duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + preset.duration);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
  }

  private getContext(): AudioContext | undefined {
    if (this.context) return this.context;
    if (typeof window === 'undefined' || typeof window.AudioContext === 'undefined') return undefined;
    try {
      this.context = new window.AudioContext();
      return this.context;
    } catch (error) {
      console.warn('Unable to create the audio context.', error);
      return undefined;
    }
  }
}

export const audioManager = new AudioManager();
