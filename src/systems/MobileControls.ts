import Phaser from 'phaser';
import type { ControlAction } from '../config/controls';

const JOYSTICK_RADIUS = 34;
const DEAD_ZONE = 0.15;
const ACTIONS: Array<{ action: ControlAction; label: string; x: number; y: number }> = [
  { action: 'guardMiddle', label: 'MIDDLE', x: 356, y: 205 },
  { action: 'lightAttack', label: 'LIGHT', x: 414, y: 205 },
  { action: 'guardUpper', label: 'UPPER', x: 356, y: 148 },
  { action: 'dodge', label: 'DODGE', x: 414, y: 148 },
  { action: 'pause', label: 'PAUSE', x: 356, y: 91 },
  { action: 'heavyAttack', label: 'HEAVY', x: 414, y: 91 },
];

export class MobileControls {
  private readonly enabled: boolean;
  private readonly base: Phaser.GameObjects.Arc;
  private readonly knob: Phaser.GameObjects.Arc;
  private readonly buttons: Phaser.GameObjects.GameObject[] = [];
  private readonly pointerActions = new Map<number, ControlAction>();
  private readonly pressed = new Set<ControlAction>();
  private readonly held = new Set<ControlAction>();
  private joystickPointer?: number;
  private moveX = 0;

  constructor(private readonly scene: Phaser.Scene) {
    this.enabled = scene.sys.game.device.input.touch;
    if (this.enabled) scene.input.addPointer(2);
    this.base = scene.add.circle(54, 207, JOYSTICK_RADIUS, 0x7d8290, 0.2)
      .setStrokeStyle(2, 0xe9e9ee, 0.55)
      .setScrollFactor(0)
      .setDepth(20)
      .setVisible(this.enabled);
    this.knob = scene.add.circle(54, 207, 15, 0xe9e9ee, 0.45)
      .setScrollFactor(0)
      .setDepth(21)
      .setVisible(this.enabled);

    for (const { action, label, x, y } of ACTIONS) {
      const circle = scene.add.circle(x, y, 22, 0x311a25, 0.72)
        .setStrokeStyle(2, 0xc65353, 0.8)
        .setScrollFactor(0)
        .setDepth(20)
        .setVisible(this.enabled);
      const text = scene.add.text(x, y, label, {
        fontFamily: 'monospace',
        fontSize: '7px',
        color: '#ffffff',
        align: 'center',
      }).setOrigin(0.5).setScrollFactor(0).setDepth(21).setVisible(this.enabled);
      this.buttons.push(circle, text);
      circle.setData('action', action);
    }

    scene.input.on('pointerdown', this.onPointerDown, this);
    scene.input.on('pointermove', this.onPointerMove, this);
    scene.input.on('pointerup', this.onPointerEnd, this);
    scene.input.on('pointerupoutside', this.onPointerEnd, this);
    scene.game.events.on(Phaser.Core.Events.BLUR, this.releaseAll, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this);
  }

  getMoveX(): number {
    return this.moveX;
  }

  isHeld(action: ControlAction): boolean {
    return this.held.has(action);
  }

  consumePressed(action: ControlAction): boolean {
    const wasPressed = this.pressed.has(action);
    this.pressed.delete(action);
    return wasPressed;
  }

  private onPointerDown(pointer: Phaser.Input.Pointer): void {
    if (!this.enabled || pointer.button !== 0) return;
    if (pointer.x < 150 && pointer.y > 140 && this.joystickPointer === undefined) {
      this.joystickPointer = pointer.id;
      this.updateJoystick(pointer);
      return;
    }

    const button = ACTIONS.find(({ x, y }) => Phaser.Math.Distance.Between(pointer.x, pointer.y, x, y) <= 25);
    if (!button) return;
    this.pointerActions.set(pointer.id, button.action);
    this.held.add(button.action);
    this.pressed.add(button.action);
  }

  private onPointerMove(pointer: Phaser.Input.Pointer): void {
    if (pointer.id === this.joystickPointer) this.updateJoystick(pointer);
  }

  private onPointerEnd(pointer: Phaser.Input.Pointer): void {
    if (pointer.id === this.joystickPointer) {
      this.joystickPointer = undefined;
      this.moveX = 0;
      this.knob.setPosition(this.base.x, this.base.y);
    }

    const action = this.pointerActions.get(pointer.id);
    if (action) {
      this.pointerActions.delete(pointer.id);
      if (![...this.pointerActions.values()].includes(action)) this.held.delete(action);
    }
  }

  private updateJoystick(pointer: Phaser.Input.Pointer): void {
    const dx = pointer.x - this.base.x;
    const dy = pointer.y - this.base.y;
    const distance = Math.hypot(dx, dy);
    const scale = distance > JOYSTICK_RADIUS ? JOYSTICK_RADIUS / distance : 1;
    this.knob.setPosition(this.base.x + dx * scale, this.base.y + dy * scale);
    const horizontal = Phaser.Math.Clamp(dx / JOYSTICK_RADIUS, -1, 1);
    this.moveX = Math.abs(horizontal) < DEAD_ZONE ? 0 : horizontal;
  }

  private releaseAll(): void {
    this.joystickPointer = undefined;
    this.moveX = 0;
    this.pointerActions.clear();
    this.held.clear();
    this.pressed.clear();
    this.knob.setPosition(this.base.x, this.base.y);
  }

  private destroy(): void {
    this.releaseAll();
    this.scene.input.off('pointerdown', this.onPointerDown, this);
    this.scene.input.off('pointermove', this.onPointerMove, this);
    this.scene.input.off('pointerup', this.onPointerEnd, this);
    this.scene.input.off('pointerupoutside', this.onPointerEnd, this);
    this.scene.game.events.off(Phaser.Core.Events.BLUR, this.releaseAll, this);
    this.base.destroy();
    this.knob.destroy();
    this.buttons.forEach((button) => button.destroy());
  }
}
