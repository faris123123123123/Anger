import Phaser from 'phaser';
import type { ControlAction, ControlBindings } from '../config/controls';

export class KeyboardManager {
  private readonly keyboard: Phaser.Input.Keyboard.KeyboardPlugin;
  private keys!: Record<ControlAction, Phaser.Input.Keyboard.Key>;
  private bindings!: ControlBindings;
  private readonly held = new Set<ControlAction>();
  private readonly pressed = new Set<ControlAction>();

  constructor(scene: Phaser.Scene, bindings: ControlBindings) {
    const keyboard = scene.input.keyboard;
    if (!keyboard) throw new Error('Keyboard input is unavailable in this scene.');
    this.keyboard = keyboard;
    this.setBindings(bindings);
    keyboard.on('keydown', this.onKeyDown, this);
    keyboard.on('keyup', this.onKeyUp, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this);
  }

  setBindings(bindings: ControlBindings): void {
    if (this.bindings && Object.keys(bindings).every(
      (action) => bindings[action as ControlAction] === this.bindings[action as ControlAction],
    )) return;
    if (this.keys) Object.values(this.keys).forEach((key) => this.keyboard.removeKey(key, true));
    this.bindings = { ...bindings };
    this.held.clear();
    this.pressed.clear();
    this.keys = Object.fromEntries(
      Object.entries(bindings).map(([action, key]) => [action, this.keyboard.addKey(key)]),
    ) as Record<ControlAction, Phaser.Input.Keyboard.Key>;
  }

  isDown(action: ControlAction): boolean {
    return this.held.has(action);
  }

  justDown(action: ControlAction): boolean {
    const pressed = this.pressed.has(action);
    this.pressed.delete(action);
    return pressed;
  }

  private onKeyDown(event: KeyboardEvent): void {
    if (event.repeat) return;
    for (const action of Object.keys(this.keys) as ControlAction[]) {
      if (this.keys[action].keyCode !== event.keyCode || this.held.has(action)) continue;
      this.held.add(action);
      this.pressed.add(action);
    }
  }

  private onKeyUp(event: KeyboardEvent): void {
    for (const action of Object.keys(this.keys) as ControlAction[]) {
      if (this.keys[action].keyCode === event.keyCode) this.held.delete(action);
    }
  }

  private destroy(): void {
    this.keyboard.off('keydown', this.onKeyDown, this);
    this.keyboard.off('keyup', this.onKeyUp, this);
    Object.values(this.keys).forEach((key) => this.keyboard.removeKey(key, true));
  }
}
