import Phaser from 'phaser';
import type { ControlAction } from '../config/controls';

export type ControllerType = 'PLAYSTATION' | 'XBOX' | 'GENERIC';

export interface ControllerSettings {
  enabled: boolean;
  deadzone: number;
  sensitivity: number;
  vibrationEnabled: boolean;
  vibrationIntensity: number;
  mappings: Partial<Record<ControlAction, number>>;
}

export const DEFAULT_CONTROLLER_SETTINGS: ControllerSettings = {
  enabled: true,
  deadzone: 0.25,
  sensitivity: 1,
  vibrationEnabled: false,
  vibrationIntensity: 0.5,
  mappings: {},
};

const CONTROLLER_KEY = 'anger-controller-settings';

export function loadControllerSettings(): ControllerSettings {
  try {
    const raw = window.localStorage.getItem(CONTROLLER_KEY);
    if (!raw) return { ...DEFAULT_CONTROLLER_SETTINGS, mappings: {} };
    const value = JSON.parse(raw) as Partial<ControllerSettings>;
    return {
      enabled: typeof value.enabled === 'boolean' ? value.enabled : true,
      deadzone: typeof value.deadzone === 'number'
        ? Phaser.Math.Clamp(value.deadzone, 0.05, 0.75)
        : 0.25,
      sensitivity: typeof value.sensitivity === 'number'
        ? Phaser.Math.Clamp(value.sensitivity, 0.5, 2)
        : 1,
      vibrationEnabled: typeof value.vibrationEnabled === 'boolean'
        ? value.vibrationEnabled
        : false,
      vibrationIntensity: typeof value.vibrationIntensity === 'number'
        ? Phaser.Math.Clamp(value.vibrationIntensity, 0, 1)
        : 0.5,
      mappings: value.mappings && typeof value.mappings === 'object'
        ? value.mappings
        : {},
    };
  } catch (error) {
    console.warn('Unable to load controller settings.', error);
    return { ...DEFAULT_CONTROLLER_SETTINGS, mappings: {} };
  }
}

export function saveControllerSettings(settings: ControllerSettings): boolean {
  try {
    window.localStorage.setItem(CONTROLLER_KEY, JSON.stringify(settings));
    return true;
  } catch (error) {
    console.warn('Unable to save controller settings.', error);
    return false;
  }
}

export class GamepadInput {
  private settings: ControllerSettings = loadControllerSettings();
  private held = new Set<number>();
  private pressed = new Set<number>();
  private previous = new Set<number>();
  private pollOrder = 0;
  private activeIndex?: number;
  private activeType: ControllerType = 'GENERIC';
  private notification?: Phaser.GameObjects.Container;
  private navCooldown = 0;
  private reconnectPulse = false;

  constructor(private readonly scene: Phaser.Scene) {
    window.addEventListener('gamepadconnected', this.onConnected);
    window.addEventListener('gamepaddisconnected', this.onDisconnected);
    scene.events.on(Phaser.Scenes.Events.UPDATE, this.update, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this);
  }

  getSettings(): ControllerSettings {
    return { ...this.settings, mappings: { ...this.settings.mappings } };
  }

  setSettings(settings: ControllerSettings): void {
    this.settings = { ...settings, mappings: { ...settings.mappings } };
  }

  getActiveType(): ControllerType {
    return this.activeType;
  }

  getActiveGamepad(): Gamepad | undefined {
    if (this.activeIndex === undefined) return undefined;
    return navigator.getGamepads?.()[this.activeIndex] ?? undefined;
  }

  getControllerName(): string {
    return this.getActiveGamepad()?.id || 'No controller';
  }

  getButtonCount(): number {
    return this.getActiveGamepad()?.buttons.length ?? 0;
  }

  getAxisCount(): number {
    return this.getActiveGamepad()?.axes.length ?? 0;
  }

  isConnected(): boolean {
    return Boolean(this.getActiveGamepad());
  }

  getMoveX(): number {
    const gamepad = this.getActiveGamepad();
    if (!gamepad) return 0;
    let value = this.readAxis(gamepad, 0);
    if (Math.abs(value) < this.settings.deadzone) {
      const left = gamepad.buttons[14]?.pressed ? -1 : 0;
      const right = gamepad.buttons[15]?.pressed ? 1 : 0;
      value = left + right;
    }
    return Phaser.Math.Clamp(value * this.settings.sensitivity, -1, 1);
  }

  isHeld(action: ControlAction): boolean {
    const index = this.getButtonIndex(action);
    return index >= 0 && Boolean(this.getActiveGamepad()?.buttons[index]?.pressed);
  }

  justPressed(action: ControlAction): boolean {
    const index = this.getButtonIndex(action);
    return index >= 0 && this.pressed.has(index);
  }

  consumePressed(action: ControlAction): boolean {
    const index = this.getButtonIndex(action);
    if (index < 0) return false;
    const found = this.pressed.has(index);
    this.pressed.delete(index);
    return found;
  }

  getMenuDirection(): 'up' | 'down' | 'left' | 'right' | null {
    const gamepad = this.getActiveGamepad();
    if (!gamepad || this.navCooldown > 0) return null;
    let result: 'up' | 'down' | 'left' | 'right' | null = null;
    if (gamepad.buttons[12]?.pressed) result = 'up';
    else if (gamepad.buttons[13]?.pressed) result = 'down';
    else if (gamepad.buttons[14]?.pressed) result = 'left';
    else if (gamepad.buttons[15]?.pressed) result = 'right';
    else {
      const horizontal = this.readAxis(gamepad, 0);
      const vertical = this.readAxis(gamepad, 1);
      if (Math.abs(horizontal) > Math.max(this.settings.deadzone, 0.5)) {
        result = horizontal < 0 ? 'left' : 'right';
      } else if (Math.abs(vertical) > Math.max(this.settings.deadzone, 0.5)) {
        result = vertical < 0 ? 'up' : 'down';
      }
    }
    if (result) this.navCooldown = 180;
    return result;
  }

  menuConfirm(): boolean {
    const gamepad = this.getActiveGamepad();
    return Boolean(gamepad && (gamepad.buttons[0]?.pressed || gamepad.buttons[1]?.pressed));
  }

  menuConfirmPressed(): boolean {
    return this.pressed.has(0);
  }

  menuBackPressed(): boolean {
    return this.pressed.has(1);
  }

  pausePressed(): boolean {
    const gamepad = this.getActiveGamepad();
    if (!gamepad) return false;
    return [9, 16].some((index) => this.pressed.has(index) && Boolean(gamepad.buttons[index]));
  }

  releaseAll(): void {
    this.held.clear();
    this.pressed.clear();
    this.previous.clear();
  }

  vibrate(event: 'light' | 'heavy' | 'impact' | 'rage'): void {
    if (!this.settings.vibrationEnabled) return;
    const gamepad = this.getActiveGamepad();
    const actuator = (gamepad as Gamepad & {
      vibrationActuator?: { playEffect(type: string, params: object): Promise<void> };
    }).vibrationActuator;
    if (!actuator) return;
    const strength = {
      light: 0.35,
      heavy: 0.6,
      impact: 0.8,
      rage: 1,
    }[event] * this.settings.vibrationIntensity;
    void actuator.playEffect('dual-rumble', {
      duration: event === 'rage' ? 450 : 180,
      strongMagnitude: strength,
      weakMagnitude: strength * 0.6,
    }).catch((error: unknown) => console.warn('Controller vibration failed.', error));
  }

  remapAction(action: ControlAction, buttonIndex: number): void {
    this.settings.mappings[action] = buttonIndex;
  }

  getFirstPressedButton(): number | undefined {
    const gamepad = this.getActiveGamepad();
    if (!gamepad) return undefined;
    for (let index = 0; index < gamepad.buttons.length; index += 1) {
      if (this.pressed.has(index)) return index;
    }
    return undefined;
  }

  private update(_time: number, delta: number): void {
    if (!this.settings.enabled) {
      this.releaseAll();
      return;
    }
    this.navCooldown = Math.max(0, this.navCooldown - delta);
    const gamepads = navigator.getGamepads?.() ?? [];
    let gamepad: Gamepad | null = null;
    if (this.activeIndex !== undefined) gamepad = gamepads[this.activeIndex] ?? null;
    if (!gamepad) {
      gamepad = Array.from(gamepads).find((candidate): candidate is Gamepad => Boolean(candidate)) ?? null;
      if (gamepad) this.setActive(gamepad);
    }
    if (!gamepad) {
      this.releaseAll();
      return;
    }
    this.held.clear();
    this.pressed.clear();
    gamepad.buttons.forEach((button, index) => {
      if (button.pressed) this.held.add(index);
      if (button.pressed && !this.previous.has(index)) this.pressed.add(index);
    });
    this.previous = new Set(this.held);
  }

  private getButtonIndex(action: ControlAction): number {
    const mapped = this.settings.mappings[action];
    if (typeof mapped === 'number') return mapped;
    const gamepad = this.getActiveGamepad();
    if (!gamepad) return -1;
    const standard = gamepad.mapping === 'standard';
    if (action === 'lightAttack') return 2;
    if (action === 'heavyAttack') return 3;
    if (action === 'dodge') return 1;
    if (action === 'guardUpper') return 4;
    if (action === 'guardMiddle') return 6;
    if (action === 'pause') return standard ? 9 : 9;
    return -1;
  }

  private readAxis(gamepad: Gamepad, index: number): number {
    const value = gamepad.axes[index];
    if (!Number.isFinite(value)) return 0;
    const magnitude = Math.abs(value);
    if (magnitude < this.settings.deadzone) return 0;
    const normalized = (magnitude - this.settings.deadzone) / (1 - this.settings.deadzone);
    return Math.sign(value) * normalized;
  }

  private setActive(gamepad: Gamepad): void {
    this.activeIndex = gamepad.index;
    const id = `${gamepad.id} ${gamepad.mapping}`.toLowerCase();
    this.activeType = /(dual|playstation|sony|ps[45])/.test(id)
      ? 'PLAYSTATION'
      : /(xbox|microsoft)/.test(id)
        ? 'XBOX'
        : 'GENERIC';
    this.reconnectPulse = false;
  }

  private readonly onConnected = (event: Event): void => {
    const gamepadEvent = event as GamepadEvent;
    this.setActive(gamepadEvent.gamepad);
    this.showNotification('CONTROLLER CONNECTED', gamepadEvent.gamepad.id);
  };

  private readonly onDisconnected = (event: Event): void => {
    const gamepadEvent = event as GamepadEvent;
    if (gamepadEvent.gamepad.index === this.activeIndex) {
      this.activeIndex = undefined;
      this.releaseAll();
      this.showNotification('CONTROLLER DISCONNECTED', 'Reconnect your controller');
    }
  };

  private showNotification(title: string, detail: string): void {
    if (this.notification) this.notification.destroy();
    const background = this.scene.add.rectangle(240, 18, 220, 30, 0x241922, 0.96)
      .setStrokeStyle(1, 0x8e4a56).setDepth(100).setScrollFactor(0);
    const heading = this.scene.add.text(240, 12, title, {
      fontFamily: 'monospace', fontSize: '7px', color: '#f4c2c5', align: 'center',
    }).setOrigin(0.5).setDepth(101).setScrollFactor(0);
    const device = this.scene.add.text(240, 24, detail.slice(0, 34), {
      fontFamily: 'monospace', fontSize: '6px', color: '#e9dfe4', align: 'center',
    }).setOrigin(0.5).setDepth(101).setScrollFactor(0);
    this.notification = this.scene.add.container(0, 0, [background, heading, device]).setDepth(100);
    this.scene.time.delayedCall(3000, () => {
      this.notification?.destroy();
      this.notification = undefined;
    });
  }

  private destroy(): void {
    window.removeEventListener('gamepadconnected', this.onConnected);
    window.removeEventListener('gamepaddisconnected', this.onDisconnected);
    this.releaseAll();
  }
}
