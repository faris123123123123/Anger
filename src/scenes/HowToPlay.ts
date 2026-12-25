import Phaser from 'phaser';
import { audioManager } from '../systems/AudioManager';
import { settingsManager } from '../systems/SettingsManager';
import { viewportManager } from '../systems/ViewportManager';

export class HowToPlay extends Phaser.Scene {
  constructor() {
    super('HowToPlay');
  }

  create(): void {
    viewportManager.layoutCamera(this);
    this.cameras.main.setBackgroundColor('#100d15');
    audioManager.bindScene(this);
    this.add.text(240, 30, 'HOW TO PLAY', {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: '#f1e7eb',
    }).setOrigin(0.5);
    const controls = settingsManager.getControls();
    const lines = [
      `${controls.moveLeft} / ${controls.moveRight}   MOVE`,
      `${controls.lightAttack}   LIGHT ATTACK`,
      `${controls.heavyAttack}   HEAVY ATTACK`,
      `${controls.dodge}   DODGE / EVADE`,
      `${controls.guardMiddle}   HOLD MIDDLE GUARD`,
      `${controls.guardUpper}   HOLD UPPER GUARD`,
      '',
      'UPPER GUARD STOPS OVERHEADS.',
      'MIDDLE GUARD STOPS SWEEPS AND RISING STRIKES.',
      'GUARD USES ENERGY WHILE HELD.',
      'WATCH GRUSS TELEGRAPH, THEN COUNTER.',
      'YOU CAN MOVE THROUGH THE BOSS.',
    ];
    this.add.text(240, 126, lines.join('\n'), {
      fontFamily: 'monospace',
      fontSize: '8px',
      color: '#c4b8c2',
      align: 'center',
      lineSpacing: 5,
    }).setOrigin(0.5);
    const back = this.add.text(240, 241, 'BACK', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#e7a2a8',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    back.on('pointerdown', () => this.scene.start('MainMenu'));
  }
}
