import Phaser from 'phaser';
import type { ControlAction } from '../config/controls';
import { viewportManager } from './ViewportManager';

const JOYSTICK_RADIUS = 34;
const DEAD_ZONE = 0.15;
const ACTIONS: Array<{ action: ControlAction; label: string }> = [
  { action: 'guardMiddle', label: 'MIDDLE' },
  { action: 'lightAttack', label: 'LIGHT' },
  { action: 'guardUpper', label: 'UPPER' },
  { action: 'dodge', label: 'DODGE' },
  { action: 'pause', label: 'PAUSE' },
  { action: 'heavyAttack', label: 'HEAVY' },
];

export class MobileControls {
  private readonly enabled: boolean;
  private readonly base: Phaser.GameObjects.Arc;
  private readonly knob: Phaser.GameObjects.Arc;
  private readonly buttons: Phaser.GameObjects.GameObject[] = [];
  private readonly pointerActions = new Map<number, ControlAction>();
  private readonly buttonCenters = new Map<ControlAction, { x: number; y: number }>();
  private readonly pressed = new Set<ControlAction>();
  private readonly held = new Set<ControlAction>();
  private readonly unsubscribeViewport: () => void;
  private joystickPointer?: number;
  private moveX = 0;

  constructor(private readonly scene: Phaser.Scene) {
    this.enabled = scene.sys.game.device.input.touch ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia('(pointer: coarse)').matches;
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

    for (const { action, label } of ACTIONS) {
      const circle = scene.add.circle(0, 0, 22, 0x311a25, 0.72)
        .setStrokeStyle(2, 0xc65353, 0.8)
        .setScrollFactor(0)
        .setDepth(20)
        .setVisible(this.enabled);
      const text = scene.add.text(0, 0, label, {
        fontFamily: 'monospace',
        fontSize: '7px',
        color: '#ffffff',
        align: 'center',
      }).setOrigin(0.5).setScrollFactor(0).setDepth(21).setVisible(this.enabled);
      this.buttons.push(circle, text);
      circle.setData('action', action);
    }

    this.unsubscribeViewport = viewportManager.subscribe(this.layout);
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
    const point = this.controlPoint(pointer);
    if (point.x < this.base.x + 72 &&
      point.y > this.base.y - 42 &&
      this.joystickPointer === undefined) {
      this.joystickPointer = pointer.id;
      this.updateJoystick(point);
      return;
    }

    const button = ACTIONS.find(({ action }) => {
      const center = this.buttonCenters.get(action);
      return center !== undefined &&
        Phaser.Math.Distance.Between(point.x, point.y, center.x, center.y) <= 25;
    });
    if (!button) return;
    this.pointerActions.set(pointer.id, button.action);
    this.held.add(button.action);
    this.pressed.add(button.action);
  }

  private onPointerMove(pointer: Phaser.Input.Pointer): void {
    if (pointer.id === this.joystickPointer) this.updateJoystick(this.controlPoint(pointer));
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

  private controlPoint(pointer: Phaser.Input.Pointer): { x: number; y: number } {
    const camera = this.scene.cameras.main;
    return {
      x: pointer.x - camera.scrollX,
      y: pointer.y - camera.scrollY,
    };
  }

  private updateJoystick(pointer: { x: number; y: number }): void {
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

  private readonly layout = (): void => {
    const bounds = viewportManager.fixedBounds;
    this.base.setPosition(bounds.safeLeft + 48, bounds.safeBottom - 61);
    this.knob.setPosition(this.base.x, this.base.y);
    this.buttonCenters.clear();
    ACTIONS.forEach(({ action }, index) => {
      const x = bounds.safeRight - (index % 2 === 0 ? 48 : 104);
      const y = bounds.safeBottom - 52 - Math.floor(index / 2) * 47;
      this.buttonCenters.set(action, { x, y });
      const circle = this.buttons[index * 2] as Phaser.GameObjects.Arc;
      const text = this.buttons[index * 2 + 1] as Phaser.GameObjects.Text;
      circle.setPosition(x, y);
      text.setPosition(x, y);
    });
  };

  private destroy(): void {
    this.releaseAll();
    this.unsubscribeViewport();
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
