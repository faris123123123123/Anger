import Phaser from 'phaser';
import { audioManager } from '../systems/AudioManager';
import { settingsManager } from '../systems/SettingsManager';

export class HowToPlay extends Phaser.Scene {
  private returnScene = 'MainMenu';
  private resumeScene = false;

  constructor() {
    super('HowToPlay');
  }

  init(data: { returnScene?: string; resumeScene?: boolean } = {}): void {
    this.returnScene = data.returnScene ?? 'MainMenu';
    this.resumeScene = data.resumeScene ?? false;
  }

  create(): void {
    this.scene.bringToTop('HowToPlay');
    this.cameras.main.setBackgroundColor('#100d15');
    audioManager.bindScene(this);
    this.add.text(240, 30, 'HOW TO PLAY', {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: '#f1e7eb',
    }).setOrigin(0.5);
    let page: 'STORY' | 'VERSUS' = 'STORY';
    const content = this.add.text(240, 139, '', {
      fontFamily: 'monospace',
      fontSize: '8px',
      color: '#c4b8c2',
      align: 'center',
      lineSpacing: 4,
    }).setOrigin(0.5);
    const tabs: Array<{ page: 'STORY' | 'VERSUS'; label: string; x: number }> = [
      { page: 'STORY', label: 'STORY MODE', x: 155 },
      { page: 'VERSUS', label: '1V1 MODE', x: 325 },
    ];
    tabs.forEach((tab) => {
      this.add.text(tab.x, 52, tab.label, {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: '#e7a2a8',
      }).setOrigin(0.5).setInteractive({ useHandCursor: true })
        .on('pointerdown', () => {
          page = tab.page;
          render();
        });
    });
    const render = (): void => {
      const controls = settingsManager.getControls();
      const versus = settingsManager.getVersusControls();
      const lines = page === 'STORY'
        ? [
          `${controls.moveLeft} / ${controls.moveRight}   MOVE`,
          `${controls.lightAttack}   LIGHT ATTACK · ${controls.heavyAttack}   HEAVY ATTACK`,
          `${controls.dodge}   DODGE · ${controls.pause}   PAUSE`,
          `${controls.guardUpper}   UPPER GUARD · ${controls.guardMiddle}   MIDDLE GUARD`,
          '',
          'UPPER GUARD STOPS OVERHEADS.',
          'MIDDLE GUARD STOPS SWEEPS AND RISING STRIKES.',
          'GUARD USES ENERGY WHILE HELD.',
          'WATCH GRUSS TELEGRAPH, THEN COUNTER.',
          'YOU CAN MOVE THROUGH THE BOSS.',
        ]
        : [
          `${versus.p1Left}/${versus.p1Right} MOVE · ${versus.p1Jump} JUMP · ${versus.p1Hit} HIT`,
          `${versus.p1Skill} SKILL · ${versus.p1Ult} ULTIMATE`,
          `${versus.p2Left}/${versus.p2Right} MOVE · ${versus.p2Jump} JUMP · ${versus.p2Hit} HIT`,
          `${versus.p2Skill} SKILL · ${versus.p2Ult} ULTIMATE`,
          '',
          'ANGER: HIT DASH · SKILL COMBO · ULT RAGE',
          'EMBER: SKILL FIREBALL · ULT METEOR',
          'GRUSS: SKILL SHIELD · ULT QUAKE',
          'FIGHT UNTIL YOUR OPPONENT RUNS OUT OF HP.',
          'ESC OPENS PAUSE · SETTINGS REMAP BOTH PLAYERS.',
        ];
      content.setText(lines.join('\n'));
    };
    const openSettings = (): void => {
      this.scene.launch('Settings', { returnScene: 'HowToPlay', resumeScene: true });
      this.scene.pause();
    };
    this.add.text(165, 232, 'SETTINGS', {
      fontFamily: 'monospace',
      fontSize: '8px',
      color: '#e7a2a8',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', openSettings);
    this.add.text(315, 232, 'BACK', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#e7a2a8',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.back());
    render();
  }

  private back(): void {
    if (this.resumeScene) {
      this.scene.stop();
      this.scene.resume(this.returnScene);
      return;
    }
    this.scene.start(this.returnScene);
  }
}
