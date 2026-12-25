import Phaser from 'phaser';
import type { ControlBindings } from '../config/controls';
import { ShieldType } from '../config/balance';
import type { ShieldType as ShieldTypeValue } from '../config/balance';
import { KeyboardManager } from './KeyboardManager';
import { MobileControls } from './MobileControls';

export interface GameInputState {
  moveX: number;
  lightAttack: boolean;
  heavyAttack: boolean;
  dodge: boolean;
  guard: ShieldTypeValue | null;
  pause: boolean;
}

export class InputManager {
  private readonly keyboard: KeyboardManager;
  private readonly mobile: MobileControls;

  constructor(scene: Phaser.Scene, bindings: ControlBindings) {
    this.keyboard = new KeyboardManager(scene, bindings);
    this.mobile = new MobileControls(scene);
  }

  getInput(bindings?: ControlBindings): GameInputState {
    if (bindings) this.keyboard.setBindings(bindings);
    const keyboardMove =
      Number(this.keyboard.isDown('moveRight')) - Number(this.keyboard.isDown('moveLeft'));
    const moveX = Phaser.Math.Clamp(keyboardMove + this.mobile.getMoveX(), -1, 1);
    const mobileLight = this.mobile.consumePressed('lightAttack');
    const mobileHeavy = this.mobile.consumePressed('heavyAttack');
    const mobileDodge = this.mobile.consumePressed('dodge');
    const guardUpper = this.keyboard.isDown('guardUpper') || this.mobile.isHeld('guardUpper');
    const guardMiddle = this.keyboard.isDown('guardMiddle') || this.mobile.isHeld('guardMiddle');
    const mobilePause = this.mobile.consumePressed('pause');

    return {
      moveX,
      lightAttack: this.keyboard.justDown('lightAttack') || mobileLight,
      heavyAttack: this.keyboard.justDown('heavyAttack') || mobileHeavy,
      dodge: this.keyboard.justDown('dodge') || mobileDodge,
      guard: guardUpper === guardMiddle
        ? null
        : guardUpper
          ? ShieldType.UPPER
          : ShieldType.MIDDLE,
      pause: this.keyboard.justDown('pause') || mobilePause,
    };
  }
}
