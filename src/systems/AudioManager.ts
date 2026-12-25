import Phaser from 'phaser';
import { DEFAULT_SETTINGS } from '../config/settings';
import type { GameSettings } from '../config/settings';

export type SFXKey =
  | 'uiHover'
  | 'uiClick'
  | 'uiOpen'
  | 'uiBack'
  | 'playerFootstep'
  | 'playerLightAttack'
  | 'playerHeavyAttack'
  | 'playerHitConfirm'
  | 'playerDamage'
  | 'playerHeavyDamage'
  | 'playerLowHealth'
  | 'playerDodge'
  | 'shieldRaise'
  | 'shieldBlock'
  | 'shieldPerfectBlock'
  | 'shieldFail'
  | 'shieldBreak'
  | 'shieldRecover'
  | 'counterOpportunity'
  | 'staminaLow'
  | 'staminaExhausted'
  | 'staminaRecovery'
  | 'bossFootstep'
  | 'bossBreath'
  | 'bossTelegraphOverhead'
  | 'bossTelegraphSweep'
  | 'bossTelegraphRising'
  | 'bossAttackOverhead'
  | 'bossAttackSweep'
  | 'bossAttackRising'
  | 'bossAttackHit'
  | 'bossBlocked'
  | 'bossHitConfirm'
  | 'bossStagger'
  | 'bossPhaseTransition'
  | 'bossDefeat'
  | 'gameOver'
  | 'pause'
  | 'resume'
  | 'restart'
  | 'returnToMenu';

export type MusicMode = 'menu' | 'boss';

export const SFX_ASSETS: Partial<Record<SFXKey, string | string[]>> = {};

interface ToneRecipe {
  frequency: number;
  endFrequency?: number;
  duration: number;
  gain: number;
  type: OscillatorType;
  delay?: number;
  attack?: number;
}

interface NoiseRecipe {
  duration: number;
  gain: number;
  filter: BiquadFilterType;
  frequency: number;
  endFrequency?: number;
  delay?: number;
}

interface SoundRecipe {
  tones?: ToneRecipe[];
  noise?: NoiseRecipe[];
  cooldown?: number;
}

const SOUND_BANK: Record<SFXKey, SoundRecipe> = {
  uiHover: {
    tones: [{ frequency: 940, duration: 0.025, gain: 0.035, type: 'sine' }],
    cooldown: 0.045,
  },
  uiClick: {
    tones: [{ frequency: 310, endFrequency: 150, duration: 0.055, gain: 0.13, type: 'triangle' }],
    noise: [{ duration: 0.035, gain: 0.1, filter: 'highpass', frequency: 900 }],
    cooldown: 0.035,
  },
  uiOpen: {
    tones: [{ frequency: 110, endFrequency: 220, duration: 0.2, gain: 0.16, type: 'triangle' }],
    noise: [{ duration: 0.12, gain: 0.07, filter: 'lowpass', frequency: 520, endFrequency: 1100 }],
  },
  uiBack: {
    tones: [{ frequency: 220, endFrequency: 90, duration: 0.16, gain: 0.12, type: 'triangle' }],
    noise: [{ duration: 0.1, gain: 0.045, filter: 'lowpass', frequency: 700, endFrequency: 260 }],
  },
  playerFootstep: {
    tones: [{ frequency: 78, endFrequency: 48, duration: 0.07, gain: 0.24, type: 'sine' }],
    noise: [{ duration: 0.055, gain: 0.15, filter: 'lowpass', frequency: 420 }],
    cooldown: 0.12,
  },
  playerLightAttack: {
    tones: [{ frequency: 260, endFrequency: 125, duration: 0.12, gain: 0.12, type: 'triangle' }],
    noise: [{ duration: 0.11, gain: 0.2, filter: 'bandpass', frequency: 1800, endFrequency: 700 }],
  },
  playerHeavyAttack: {
    tones: [{ frequency: 115, endFrequency: 54, duration: 0.24, gain: 0.23, type: 'sawtooth' }],
    noise: [{ duration: 0.22, gain: 0.25, filter: 'lowpass', frequency: 1300, endFrequency: 360 }],
  },
  playerHitConfirm: {
    tones: [
      { frequency: 105, endFrequency: 62, duration: 0.14, gain: 0.28, type: 'triangle' },
      { frequency: 720, endFrequency: 330, duration: 0.075, gain: 0.08, type: 'square' },
    ],
    noise: [{ duration: 0.09, gain: 0.22, filter: 'bandpass', frequency: 1200 }],
    cooldown: 0.045,
  },
  playerDamage: {
    tones: [{ frequency: 88, endFrequency: 42, duration: 0.21, gain: 0.32, type: 'sawtooth' }],
    noise: [{ duration: 0.18, gain: 0.2, filter: 'lowpass', frequency: 760 }],
    cooldown: 0.22,
  },
  playerHeavyDamage: {
    tones: [{ frequency: 62, endFrequency: 30, duration: 0.31, gain: 0.36, type: 'sawtooth' }],
    noise: [{ duration: 0.26, gain: 0.23, filter: 'lowpass', frequency: 620, endFrequency: 120 }],
    cooldown: 0.25,
  },
  playerLowHealth: {
    tones: [{ frequency: 72, endFrequency: 58, duration: 0.28, gain: 0.19, type: 'triangle' }],
    noise: [{ duration: 0.2, gain: 0.08, filter: 'lowpass', frequency: 260 }],
    cooldown: 1,
  },
  playerDodge: {
    noise: [{ duration: 0.16, gain: 0.22, filter: 'bandpass', frequency: 2200, endFrequency: 650 }],
    tones: [{ frequency: 360, endFrequency: 190, duration: 0.09, gain: 0.06, type: 'sine' }],
    cooldown: 0.08,
  },
  shieldRaise: {
    tones: [
      { frequency: 510, endFrequency: 760, duration: 0.075, gain: 0.12, type: 'triangle' },
      { frequency: 1040, endFrequency: 680, duration: 0.11, gain: 0.06, type: 'sine', delay: 0.02 },
    ],
    noise: [{ duration: 0.075, gain: 0.12, filter: 'bandpass', frequency: 1800, endFrequency: 900 }],
    cooldown: 0.08,
  },
  shieldBlock: {
    tones: [
      { frequency: 190, endFrequency: 78, duration: 0.2, gain: 0.3, type: 'triangle' },
      { frequency: 680, endFrequency: 350, duration: 0.16, gain: 0.13, type: 'square' },
      { frequency: 1280, endFrequency: 720, duration: 0.11, gain: 0.07, type: 'sine' },
    ],
    noise: [{ duration: 0.17, gain: 0.25, filter: 'bandpass', frequency: 1500 }],
    cooldown: 0.12,
  },
  shieldPerfectBlock: {
    tones: [
      { frequency: 230, endFrequency: 90, duration: 0.27, gain: 0.32, type: 'triangle' },
      { frequency: 880, endFrequency: 1320, duration: 0.22, gain: 0.14, type: 'square' },
      { frequency: 1760, endFrequency: 1240, duration: 0.28, gain: 0.08, type: 'sine', delay: 0.015 },
    ],
    noise: [{ duration: 0.22, gain: 0.2, filter: 'bandpass', frequency: 2100, endFrequency: 1250 }],
    cooldown: 0.16,
  },
  shieldFail: {
    tones: [{ frequency: 110, endFrequency: 54, duration: 0.18, gain: 0.26, type: 'sawtooth' }],
    noise: [{ duration: 0.15, gain: 0.18, filter: 'lowpass', frequency: 650 }],
    cooldown: 0.18,
  },
  shieldBreak: {
    tones: [
      { frequency: 330, endFrequency: 48, duration: 0.42, gain: 0.23, type: 'sawtooth' },
      { frequency: 1180, endFrequency: 240, duration: 0.32, gain: 0.1, type: 'square', delay: 0.025 },
    ],
    noise: [{ duration: 0.42, gain: 0.28, filter: 'bandpass', frequency: 1850, endFrequency: 280 }],
  },
  shieldRecover: {
    tones: [{ frequency: 420, endFrequency: 820, duration: 0.18, gain: 0.09, type: 'sine' }],
    noise: [{ duration: 0.1, gain: 0.045, filter: 'highpass', frequency: 1600 }],
  },
  counterOpportunity: {
    tones: [
      { frequency: 580, endFrequency: 920, duration: 0.13, gain: 0.12, type: 'triangle' },
      { frequency: 1160, endFrequency: 1380, duration: 0.18, gain: 0.055, type: 'sine', delay: 0.045 },
    ],
  },
  staminaLow: {
    tones: [
      { frequency: 180, endFrequency: 138, duration: 0.2, gain: 0.17, type: 'triangle' },
      { frequency: 180, endFrequency: 138, duration: 0.2, gain: 0.17, type: 'triangle', delay: 0.27 },
    ],
    cooldown: 1,
  },
  staminaExhausted: {
    tones: [{ frequency: 160, endFrequency: 42, duration: 0.38, gain: 0.24, type: 'sawtooth' }],
    noise: [{ duration: 0.32, gain: 0.14, filter: 'lowpass', frequency: 540, endFrequency: 120 }],
    cooldown: 0.5,
  },
  staminaRecovery: {
    tones: [{ frequency: 340, endFrequency: 610, duration: 0.22, gain: 0.08, type: 'sine' }],
    cooldown: 0.5,
  },
  bossFootstep: {
    tones: [{ frequency: 48, endFrequency: 32, duration: 0.15, gain: 0.32, type: 'sine' }],
    noise: [{ duration: 0.12, gain: 0.2, filter: 'lowpass', frequency: 260 }],
    cooldown: 0.2,
  },
  bossBreath: {
    tones: [{ frequency: 57, endFrequency: 45, duration: 0.6, gain: 0.09, type: 'triangle' }],
    noise: [{ duration: 0.48, gain: 0.07, filter: 'lowpass', frequency: 310, endFrequency: 180 }],
    cooldown: 2,
  },
  bossTelegraphOverhead: {
    tones: [{ frequency: 72, endFrequency: 110, duration: 0.31, gain: 0.22, type: 'triangle' }],
    noise: [{ duration: 0.25, gain: 0.16, filter: 'lowpass', frequency: 420, endFrequency: 1100 }],
  },
  bossTelegraphSweep: {
    tones: [{ frequency: 95, endFrequency: 62, duration: 0.24, gain: 0.18, type: 'sawtooth' }],
    noise: [{ duration: 0.23, gain: 0.22, filter: 'bandpass', frequency: 500, endFrequency: 1800 }],
  },
  bossTelegraphRising: {
    tones: [
      { frequency: 58, endFrequency: 165, duration: 0.34, gain: 0.2, type: 'triangle' },
      { frequency: 116, endFrequency: 330, duration: 0.26, gain: 0.08, type: 'sine', delay: 0.06 },
    ],
    noise: [{ duration: 0.3, gain: 0.15, filter: 'bandpass', frequency: 320, endFrequency: 1500 }],
  },
  bossAttackOverhead: {
    tones: [{ frequency: 110, endFrequency: 42, duration: 0.23, gain: 0.3, type: 'sawtooth' }],
    noise: [{ duration: 0.21, gain: 0.26, filter: 'lowpass', frequency: 1400, endFrequency: 280 }],
  },
  bossAttackSweep: {
    tones: [{ frequency: 76, endFrequency: 54, duration: 0.2, gain: 0.24, type: 'triangle' }],
    noise: [{ duration: 0.19, gain: 0.28, filter: 'bandpass', frequency: 2100, endFrequency: 380 }],
  },
  bossAttackRising: {
    tones: [
      { frequency: 68, endFrequency: 164, duration: 0.22, gain: 0.28, type: 'sawtooth' },
      { frequency: 136, endFrequency: 272, duration: 0.16, gain: 0.1, type: 'triangle', delay: 0.025 },
    ],
    noise: [{ duration: 0.2, gain: 0.25, filter: 'lowpass', frequency: 420, endFrequency: 1800 }],
  },
  bossAttackHit: {
    tones: [{ frequency: 54, endFrequency: 27, duration: 0.28, gain: 0.38, type: 'sawtooth' }],
    noise: [{ duration: 0.24, gain: 0.26, filter: 'lowpass', frequency: 680, endFrequency: 120 }],
    cooldown: 0.2,
  },
  bossBlocked: {
    tones: [
      { frequency: 72, endFrequency: 42, duration: 0.24, gain: 0.24, type: 'triangle' },
      { frequency: 430, endFrequency: 190, duration: 0.15, gain: 0.09, type: 'square' },
    ],
    noise: [{ duration: 0.16, gain: 0.18, filter: 'lowpass', frequency: 900 }],
    cooldown: 0.12,
  },
  bossHitConfirm: {
    tones: [{ frequency: 65, endFrequency: 34, duration: 0.25, gain: 0.36, type: 'sawtooth' }],
    noise: [{ duration: 0.2, gain: 0.28, filter: 'lowpass', frequency: 820 }],
    cooldown: 0.12,
  },
  bossStagger: {
    tones: [
      { frequency: 72, endFrequency: 42, duration: 0.4, gain: 0.28, type: 'triangle' },
      { frequency: 155, endFrequency: 68, duration: 0.27, gain: 0.12, type: 'sawtooth', delay: 0.045 },
    ],
    noise: [{ duration: 0.34, gain: 0.2, filter: 'lowpass', frequency: 700, endFrequency: 190 }],
  },
  bossPhaseTransition: {
    tones: [
      { frequency: 48, endFrequency: 36, duration: 0.8, gain: 0.32, type: 'sawtooth' },
      { frequency: 73, endFrequency: 110, duration: 0.56, gain: 0.17, type: 'triangle', delay: 0.1 },
      { frequency: 146, endFrequency: 220, duration: 0.48, gain: 0.08, type: 'sine', delay: 0.16 },
    ],
    noise: [{ duration: 0.6, gain: 0.2, filter: 'lowpass', frequency: 280, endFrequency: 1300 }],
    cooldown: 0.6,
  },
  bossDefeat: {
    tones: [
      { frequency: 82, endFrequency: 28, duration: 1.05, gain: 0.34, type: 'sawtooth' },
      { frequency: 164, endFrequency: 41, duration: 0.78, gain: 0.16, type: 'triangle', delay: 0.08 },
    ],
    noise: [{ duration: 0.8, gain: 0.24, filter: 'lowpass', frequency: 920, endFrequency: 90 }],
  },
  gameOver: {
    tones: [
      { frequency: 110, endFrequency: 36, duration: 0.82, gain: 0.28, type: 'triangle' },
      { frequency: 165, endFrequency: 55, duration: 0.62, gain: 0.1, type: 'sine', delay: 0.12 },
    ],
    noise: [{ duration: 0.55, gain: 0.16, filter: 'lowpass', frequency: 480, endFrequency: 100 }],
  },
  pause: {
    tones: [{ frequency: 260, endFrequency: 175, duration: 0.12, gain: 0.09, type: 'triangle' }],
  },
  resume: {
    tones: [{ frequency: 175, endFrequency: 310, duration: 0.14, gain: 0.09, type: 'triangle' }],
  },
  restart: {
    tones: [{ frequency: 90, endFrequency: 240, duration: 0.22, gain: 0.14, type: 'triangle' }],
    noise: [{ duration: 0.14, gain: 0.08, filter: 'lowpass', frequency: 380, endFrequency: 1200 }],
  },
  returnToMenu: {
    tones: [{ frequency: 210, endFrequency: 72, duration: 0.24, gain: 0.11, type: 'triangle' }],
    noise: [{ duration: 0.16, gain: 0.06, filter: 'lowpass', frequency: 800, endFrequency: 220 }],
  },
};

const MAX_ACTIVE_SOURCES = 28;

class AudioManager {
  private context?: AudioContext;
  private masterGain?: GainNode;
  private musicGain?: GainNode;
  private sfxGain?: GainNode;
  private noiseBuffer?: AudioBuffer;
  private musicVoices: Array<{ oscillator: OscillatorNode; gain: GainNode }> = [];
  private readonly activeSources = new Set<AudioScheduledSourceNode>();
  private readonly lastPlayed = new Map<SFXKey, number>();
  private readonly boundScenes = new WeakSet<Phaser.Scene>();
  private assetScene?: Phaser.Scene;
  private settings: GameSettings = { ...DEFAULT_SETTINGS };
  private musicMode: MusicMode = 'menu';
  private bossIntensity = 1;
  private musicPaused = false;
  private unlocked = false;
  private suspendedForVisibility = false;
  private suspendedForPage = false;
  private contextWarningShown = false;

  constructor() {
    if (typeof window === 'undefined') return;
    window.addEventListener('pointerdown', this.onUserGesture, true);
    window.addEventListener('keydown', this.onUserGesture, true);
    window.addEventListener('pagehide', this.onPageHide);
    window.addEventListener('pageshow', this.onPageShow);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  setSettings(settings: GameSettings): void {
    this.settings = { ...settings };
    this.updateMix();
  }

  bindScene(scene: Phaser.Scene): void {
    this.assetScene = scene;
    if (this.boundScenes.has(scene)) return;
    this.boundScenes.add(scene);

    const onHover = (): void => {
      this.playSFX('uiHover', { volume: 0.45 });
    };
    const onClick = (_pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.GameObject): void => {
      const label = gameObject instanceof Phaser.GameObjects.Text ? gameObject.text : '';
      const isBackButton = typeof label === 'string' && label.toUpperCase() === 'BACK';
      this.playSFX(isBackButton ? 'uiBack' : 'uiClick');
    };

    scene.input.on(Phaser.Input.Events.GAMEOBJECT_OVER, onHover);
    scene.input.on(Phaser.Input.Events.GAMEOBJECT_DOWN, onClick);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.input.off(Phaser.Input.Events.GAMEOBJECT_OVER, onHover);
      scene.input.off(Phaser.Input.Events.GAMEOBJECT_DOWN, onClick);
      this.boundScenes.delete(scene);
    });
  }

  startMusic(mode: MusicMode): void {
    this.musicMode = mode;
    this.musicPaused = false;
    const context = this.getContext();
    if (!context) return;
    this.ensureMusic(context);
    this.updateMusic();
    if (this.unlocked) this.resumeContext(context);
  }

  setMusicMode(mode: MusicMode): void {
    this.musicMode = mode;
    this.updateMusic();
  }

  setBossIntensity(phase: number): void {
    this.bossIntensity = Math.max(1, Math.min(3, Math.round(phase)));
    this.updateMusic();
  }

  pauseMusic(): void {
    this.musicPaused = true;
    this.updateMix();
  }

  resumeMusic(): void {
    this.musicPaused = false;
    this.updateMix();
    if (this.unlocked && this.context) this.resumeContext(this.context);
  }

  playSFX(
    key: SFXKey,
    options: { volume?: number; rate?: number; cooldown?: number } = {},
  ): void {
    if (!this.unlocked || this.settings.muted || this.settings.masterVolume <= 0 ||
      (typeof document !== 'undefined' && document.hidden)) return;
    const context = this.getContext();
    if (!context || !this.sfxGain || this.settings.sfxVolume <= 0) return;

    const recipe = SOUND_BANK[key];
    const now = context.currentTime;
    const cooldown = options.cooldown ?? recipe.cooldown ?? 0;
    const lastTime = this.lastPlayed.get(key);
    if (lastTime !== undefined && now - lastTime < cooldown) return;
    this.lastPlayed.set(key, now);

    const volume = Math.max(0, Math.min(1, options.volume ?? 1));
    const rate = Math.max(0.5, Math.min(2, options.rate ?? 1));
    if (this.assetScene?.cache.audio.exists(key)) {
      this.assetScene.sound.play(key, {
        volume: this.settings.masterVolume * this.settings.sfxVolume * volume,
        rate,
      });
      return;
    }
    recipe.tones?.forEach((tone) => this.playTone(context, tone, now, volume, rate));
    recipe.noise?.forEach((noise) => this.playNoise(context, noise, now, volume, rate));
  }

  private playTone(
    context: AudioContext,
    recipe: ToneRecipe,
    now: number,
    volume: number,
    rate: number,
  ): void {
    if (!this.sfxGain || this.activeSources.size >= MAX_ACTIVE_SOURCES) return;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    const start = now + (recipe.delay ?? 0);
    const duration = recipe.duration / rate;
    const peak = Math.max(0.0001, recipe.gain * volume);
    oscillator.type = recipe.type;
    oscillator.frequency.setValueAtTime(recipe.frequency * rate, start);
    if (recipe.endFrequency !== undefined) {
      oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(20, recipe.endFrequency * rate),
        start + duration,
      );
    }
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(
      peak,
      start + Math.min(recipe.attack ?? 0.008, duration * 0.4),
    );
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(envelope);
    envelope.connect(this.sfxGain);
    this.trackSource(oscillator, [envelope]);
    oscillator.start(start);
    oscillator.stop(start + duration);
  }

  private playNoise(
    context: AudioContext,
    recipe: NoiseRecipe,
    now: number,
    volume: number,
    rate: number,
  ): void {
    if (!this.sfxGain || this.activeSources.size >= MAX_ACTIVE_SOURCES) return;
    const buffer = this.getNoiseBuffer(context);
    if (!buffer) return;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    const start = now + (recipe.delay ?? 0);
    const duration = recipe.duration / rate;
    source.buffer = buffer;
    filter.type = recipe.filter;
    filter.frequency.setValueAtTime(recipe.frequency * rate, start);
    if (recipe.endFrequency !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(20, recipe.endFrequency * rate),
        start + duration,
      );
    }
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(
      Math.max(0.0001, recipe.gain * volume),
      start + Math.min(0.008, duration * 0.4),
    );
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(this.sfxGain);
    this.trackSource(source, [filter, envelope]);
    source.start(start);
    source.stop(start + duration);
  }

  private trackSource(source: AudioScheduledSourceNode, nodes: AudioNode[]): void {
    this.activeSources.add(source);
    source.onended = () => {
      source.disconnect();
      nodes.forEach((node) => node.disconnect());
      this.activeSources.delete(source);
    };
  }

  private ensureMusic(context: AudioContext): void {
    if (!this.masterGain || !this.musicGain || this.musicVoices.length > 0) return;
    for (const [type, gainValue] of [
      ['triangle', 0.13],
      ['sine', 0.055],
      ['sine', 0.025],
    ] as const) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = type;
      gain.gain.value = gainValue;
      oscillator.connect(gain);
      gain.connect(this.musicGain);
      oscillator.start();
      this.musicVoices.push({ oscillator, gain });
    }
  }

  private updateMusic(): void {
    const context = this.context;
    if (!context || this.musicVoices.length === 0) return;
    const frequencies = this.musicMode === 'menu'
      ? [55, 82.4, 123.47]
      : this.bossIntensity === 1
        ? [46.25, 69.3, 92.5]
        : this.bossIntensity === 2
          ? [49, 73.4, 98]
          : [41.2, 61.7, 82.4];
    const intensity = this.musicMode === 'menu' ? 0.65 : 0.72 + this.bossIntensity * 0.14;
    this.musicVoices.forEach(({ oscillator, gain }, index) => {
      oscillator.frequency.setTargetAtTime(
        frequencies[index],
        context.currentTime,
        0.5,
      );
      gain.gain.setTargetAtTime(
        [0.13, 0.055, 0.025][index] * intensity,
        context.currentTime,
        0.6,
      );
    });
    this.updateMix();
  }

  private updateMix(): void {
    if (!this.context || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.context.currentTime;
    const muteGain = this.settings.muted ? 0 : 1;
    this.masterGain.gain.setTargetAtTime(
      this.settings.masterVolume * muteGain,
      now,
      0.035,
    );
    this.musicGain.gain.setTargetAtTime(
      this.settings.musicVolume * (this.musicPaused ? 0 : 1),
      now,
      0.12,
    );
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume, now, 0.035);
  }

  private getNoiseBuffer(context: AudioContext): AudioBuffer | undefined {
    if (this.noiseBuffer) return this.noiseBuffer;
    try {
      const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let index = 0; index < samples.length; index += 1) {
        samples[index] = (Math.random() * 2 - 1) * 0.5;
      }
      this.noiseBuffer = buffer;
      return buffer;
    } catch (error) {
      console.warn('Unable to create the procedural audio noise buffer.', error);
      return undefined;
    }
  }

  private getContext(): AudioContext | undefined {
    if (this.context) return this.context;
    if (typeof window === 'undefined' || typeof window.AudioContext === 'undefined') {
      if (!this.contextWarningShown) {
        console.warn('Web Audio is unavailable; ANGER will continue without audio.');
        this.contextWarningShown = true;
      }
      return undefined;
    }

    try {
      const context = new window.AudioContext();
      const masterGain = context.createGain();
      const musicGain = context.createGain();
      const sfxGain = context.createGain();
      const compressor = context.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 10;
      compressor.ratio.value = 8;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.16;
      masterGain.connect(compressor);
      compressor.connect(context.destination);
      musicGain.connect(masterGain);
      sfxGain.connect(masterGain);

      this.context = context;
      this.masterGain = masterGain;
      this.musicGain = musicGain;
      this.sfxGain = sfxGain;
      this.updateMix();
      return context;
    } catch (error) {
      console.warn('Unable to create the ANGER audio context.', error);
      return undefined;
    }
  }

  private resumeContext(context: AudioContext): void {
    if (context.state === 'running' || document.hidden) return;
    void context.resume().catch((error: unknown) => {
      console.warn('Unable to resume the ANGER audio context.', error);
    });
  }

  private onUserGesture = (): void => {
    if (!this.unlocked) {
      this.unlocked = true;
      window.removeEventListener('pointerdown', this.onUserGesture, true);
      window.removeEventListener('keydown', this.onUserGesture, true);
    }
    const context = this.getContext();
    if (context) this.resumeContext(context);
  };

  private onVisibilityChange = (): void => {
    if (!this.context || !this.unlocked) return;
    if (document.hidden) {
      this.suspendedForVisibility = this.context.state === 'running';
      if (this.suspendedForVisibility) {
        void this.context.suspend().catch((error: unknown) => {
          console.warn('Unable to suspend audio while the page is hidden.', error);
        });
      }
    } else if (this.suspendedForVisibility) {
      this.suspendedForVisibility = false;
      this.resumeContext(this.context);
    }
  };

  private onPageHide = (): void => {
    if (!this.context) return;
    this.suspendedForPage = this.context.state === 'running';
    if (this.suspendedForPage) {
      void this.context.suspend().catch((error: unknown) => {
        console.warn('Unable to suspend audio while leaving the page.', error);
      });
    }
  };

  private onPageShow = (): void => {
    if (this.suspendedForPage && this.context && this.unlocked) {
      this.suspendedForPage = false;
      this.resumeContext(this.context);
    }
  };
}

export const audioManager = new AudioManager();
