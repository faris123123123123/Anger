import Phaser from 'phaser';
import {
  CONTROL_ACTIONS,
  normalizeBinding,
  VERSUS_CONTROL_ACTIONS,
} from '../config/controls';
import type { ControlAction, VersusControlAction } from '../config/controls';
import type { GameSettings } from '../config/settings';
import { audioManager } from '../systems/AudioManager';
import { settingsManager } from '../systems/SettingsManager';

type SettingsPage = 'AUDIO' | 'CONTROLS' | 'VERSUS_CONTROLS' | 'GAMEPLAY';
type WaitingFor = { kind: 'story'; action: ControlAction } |
  { kind: 'versus'; action: VersusControlAction };

const VERSUS_ACTION_LABELS: Record<VersusControlAction, string> = {
  p1Left: 'LEFT',
  p1Right: 'RIGHT',
  p1Jump: 'JUMP',
  p1Hit: 'HIT',
  p1Skill: 'SKILL',
  p1Ult: 'ULTIMATE',
  p2Left: 'LEFT',
  p2Right: 'RIGHT',
  p2Jump: 'JUMP',
  p2Hit: 'HIT',
  p2Skill: 'SKILL',
  p2Ult: 'ULTIMATE',
};

const RESERVED_VERSUS_KEYS = new Set(['ESC', 'R', 'C', 'ENTER']);

export class Settings extends Phaser.Scene {
  private page: SettingsPage = 'AUDIO';
  private returnScene = 'MainMenu';
  private resumeScene = false;
  private panel!: Phaser.GameObjects.Container;
  private status!: Phaser.GameObjects.Text;
  private waitingFor?: WaitingFor;

  constructor() {
    super('Settings');
  }

  init(data: { returnScene?: string; resumeScene?: boolean } = {}): void {
    this.returnScene = data.returnScene ?? 'MainMenu';
    this.resumeScene = data.resumeScene ?? false;
  }

  create(): void {
    this.scene.bringToTop('Settings');
    this.cameras.main.setBackgroundColor('#100d15');
    audioManager.bindScene(this);
    this.add.text(240, 20, 'SETTINGS', this.style(18, '#f2e9ed')).setOrigin(0.5);
    this.panel = this.add.container(0, 0);

    const tabs: { page: SettingsPage; label: string; x: number }[] = [
      { page: 'AUDIO', label: 'AUDIO', x: 55 },
      { page: 'CONTROLS', label: 'CONTROLS', x: 155 },
      { page: 'VERSUS_CONTROLS', label: 'KONTROL 1V1', x: 281 },
      { page: 'GAMEPLAY', label: 'GAMEPLAY', x: 419 },
    ];
    tabs.forEach(({ page, label, x }) => {
      const button = this.add.text(x, 48, label, this.style(8, '#d59299'))
        .setOrigin(0.5).setInteractive({ useHandCursor: true });
      button.on('pointerdown', () => {
        this.page = page;
        this.waitingFor = undefined;
        this.renderPage();
      });
    });
    this.status = this.add.text(240, 235, '', this.style(7, '#c78b90')).setOrigin(0.5);
    this.makeButton(171, 258, 'BACK', () => this.back());
    this.makeButton(309, 258, 'SAVE', () => {
      const saved = settingsManager.updateSettings(settingsManager.getSettings());
      this.status.setText(saved ? 'SETTINGS SAVED' : 'STORAGE UNAVAILABLE');
    });
    this.renderPage();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown, this);
  }

  private renderPage(): void {
    this.panel.removeAll(true);
    this.status.setText('');

    if (this.page === 'AUDIO') {
      const settings = settingsManager.getSettings();
      this.slider('MASTER VOLUME', 84, settings.masterVolume, (value) => this.updateSettings({ masterVolume: value }, false));
      this.slider('MUSIC VOLUME', 125, settings.musicVolume, (value) => this.updateSettings({ musicVolume: value }, false));
      this.slider('SFX VOLUME', 166, settings.sfxVolume, (value) => this.updateSettings({ sfxVolume: value }, false));
      this.toggle('MUTE ALL', 203, settings.muted, (value) => this.updateSettings({ muted: value }));
    } else if (this.page === 'CONTROLS') {
      const bindings = settingsManager.getControls();
      CONTROL_ACTIONS.forEach((action, index) => {
        const y = 70 + index * 19;
        this.addPanelText(148, y, action.replace(/[A-Z]/g, (letter) => ` ${letter}`).toUpperCase(), 7, '#c9c0cc');
        const key = this.addPanelText(326, y,
          this.waitingFor?.kind === 'story' && this.waitingFor.action === action
            ? 'PRESS KEY...'
            : bindings[action], 8, '#f4c2c5')
          .setInteractive({ useHandCursor: true });
        key.on('pointerdown', () => {
          this.waitingFor = { kind: 'story', action };
          this.renderPage();
          this.status.setText('PRESS A UNIQUE KEY · ESC CANCELS');
        });
      });
      this.makePanelButton(240, 224, 'RESET DEFAULTS', () => {
        const saved = settingsManager.resetControls();
        this.waitingFor = undefined;
        this.renderPage();
        this.status.setText(saved ? 'CONTROLS RESET' : 'STORAGE UNAVAILABLE');
      });
    } else if (this.page === 'VERSUS_CONTROLS') {
      const bindings = settingsManager.getVersusControls();
      const players = [
        { label: 'P1', x: 112, actions: VERSUS_CONTROL_ACTIONS.slice(0, 6) },
        { label: 'P2', x: 368, actions: VERSUS_CONTROL_ACTIONS.slice(6) },
      ];
      players.forEach(({ label, x, actions }, playerIndex) => {
        const nameX = playerIndex === 0 ? 74 : 302;
        const keyX = playerIndex === 0 ? 174 : 406;
        this.addPanelText(x, 72, label, 9, '#e7a3a8');
        actions.forEach((action, index) => {
          const y = 94 + index * 20;
          this.addPanelText(nameX, y, VERSUS_ACTION_LABELS[action], 7, '#c9c0cc');
          const key = this.addPanelText(keyX, y,
            this.waitingFor?.kind === 'versus' && this.waitingFor.action === action
              ? 'TEKAN TOMBOL...'
              : bindings[action], 8, '#f4c2c5')
            .setInteractive({ useHandCursor: true });
          key.on('pointerdown', () => {
            this.waitingFor = { kind: 'versus', action };
            this.renderPage();
            this.status.setText('TEKAN TOMBOL BARU · ESC BATAL');
          });
        });
      });
      this.makePanelButton(240, 218, 'RESET DEFAULT', () => {
        const saved = settingsManager.resetVersusControls();
        this.waitingFor = undefined;
        this.renderPage();
        this.status.setText(saved ? 'KONTROL 1V1 DIRESET' : 'STORAGE UNAVAILABLE');
      });
    } else {
      const settings = settingsManager.getSettings();
      this.toggle('SCREEN SHAKE', 91, settings.screenShake, (value) => this.updateSettings({ screenShake: value }));
      this.toggle('VISUAL EFFECTS', 132, settings.visualEffects, (value) => this.updateSettings({ visualEffects: value }));
      this.toggle('DEVICE VIBRATION', 173, settings.vibration, (value) => this.updateSettings({ vibration: value }));
      this.addPanelText(240, 207, 'VIBRATION IS OPTIONAL AND OFF BY DEFAULT', 7, '#887d8b').setOrigin(0.5);
    }

    this.input.keyboard?.off('keydown', this.onKeyDown, this);
    if (this.page === 'CONTROLS' || this.page === 'VERSUS_CONTROLS') {
      this.input.keyboard?.on('keydown', this.onKeyDown, this);
    }
  }

  private slider(label: string, y: number, value: number, update: (value: number) => void): void {
    this.addPanelText(83, y, label, 8, '#d6cbd3');
    const track = this.add.rectangle(270, y + 3, 190, 5, 0x40303d)
      .setInteractive({ useHandCursor: true });
    const fill = this.add.rectangle(175, y + 3, 190 * value, 5, 0xc6535a)
      .setOrigin(0, 0.5);
    const amount = this.addPanelText(390, y, `${Math.round(value * 100)}%`, 8, '#f1d8da');
    const change = (pointer: Phaser.Input.Pointer) => {
      const next = Phaser.Math.Clamp((pointer.x - 175) / 190, 0, 1);
      update(next);
      fill.width = 190 * next;
      amount.setText(`${Math.round(next * 100)}%`);
    };
    track.on('pointerdown', change);
    track.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pointer.isDown) change(pointer);
    });
    this.panel.add([track, fill]);
  }

  private toggle(label: string, y: number, enabled: boolean, update: (value: boolean) => void): void {
    const text = this.addPanelText(150, y, `${label}: ${enabled ? 'ON' : 'OFF'}`, 9, '#e7dce2')
      .setInteractive({ useHandCursor: true });
    text.on('pointerdown', () => update(!enabled));
  }

  private updateSettings(change: Partial<GameSettings>, redraw = true): void {
    const saved = settingsManager.updateSettings({ ...settingsManager.getSettings(), ...change });
    audioManager.setSettings(settingsManager.getSettings());
    if (!saved) this.status.setText('STORAGE UNAVAILABLE');
    if (redraw) this.renderPage();
  }

  private onKeyDown(event: KeyboardEvent): void {
    const waiting = this.waitingFor;
    if (!waiting) return;
    event.preventDefault();
    const key = this.normalizeEventKey(event);
    if (key === 'ESC') {
      this.waitingFor = undefined;
      this.renderPage();
      this.status.setText('BINDING CANCELLED');
      return;
    }
    if (!key || !normalizeBinding(key)) {
      this.status.setText(waiting.kind === 'versus' ? 'TOMBOL TIDAK DIDUKUNG' : 'KEY NOT ALLOWED');
      return;
    }
    if (waiting.kind === 'versus') {
      if (RESERVED_VERSUS_KEYS.has(key)) {
        this.status.setText('ESC, R, C, ENTER TIDAK DAPAT DIPAKAI');
        return;
      }
      const bindings = settingsManager.getVersusControls();
      const collision = VERSUS_CONTROL_ACTIONS.some(
        (action) => action !== waiting.action && bindings[action] === key,
      );
      if (collision) {
        this.status.setText('TOMBOL SUDAH DIPAKAI');
        return;
      }
      if (!settingsManager.setVersusBinding(waiting.action, key)) {
        this.status.setText('STORAGE UNAVAILABLE');
        return;
      }
    } else if (!settingsManager.setBinding(waiting.action, key)) {
      this.status.setText('KEY ALREADY IN USE OR STORAGE UNAVAILABLE');
      return;
    }
    this.waitingFor = undefined;
    this.renderPage();
    this.status.setText(waiting.kind === 'versus' ? 'KONTROL DISIMPAN' : 'CONTROL SAVED');
  }

  private normalizeEventKey(event: KeyboardEvent): string | undefined {
    if (event.code === 'Space') return 'SPACE';
    if (event.code === 'Escape') return 'ESC';
    if (event.code === 'ArrowLeft') return 'LEFT';
    if (event.code === 'ArrowRight') return 'RIGHT';
    if (event.code === 'ArrowUp') return 'UP';
    if (event.code === 'ArrowDown') return 'DOWN';
    if (event.code === 'Enter') return 'ENTER';
    if (event.code === 'Tab') return 'TAB';
    if (event.key.length === 1) return event.key.toUpperCase();
    return undefined;
  }

  private makeButton(x: number, y: number, label: string, callback: () => void): void {
    const button = this.add.text(x, y, label, this.style(8, '#f0d7dc'))
      .setOrigin(0.5).setInteractive({ useHandCursor: true });
    button.on('pointerdown', callback);
  }

  private makePanelButton(x: number, y: number, label: string, callback: () => void): void {
    const button = this.addPanelText(x, y, label, 8, '#e7a3a8')
      .setOrigin(0.5).setInteractive({ useHandCursor: true });
    button.on('pointerdown', callback);
  }

  private addPanelText(x: number, y: number, text: string, size: number, color: string): Phaser.GameObjects.Text {
    const object = this.add.text(x, y, text, this.style(size, color)).setOrigin(0.5);
    this.panel.add(object);
    return object;
  }

  private style(size: number, color: string): Phaser.Types.GameObjects.Text.TextStyle {
    return { fontFamily: 'monospace', fontSize: `${size}px`, color };
  }

  private back(): void {
    if (this.resumeScene) {
      this.scene.stop();
      this.scene.resume(this.returnScene);
      return;
    }
    this.scene.start(this.returnScene);
  }

  private onShutdown(): void {
    this.input.keyboard?.off('keydown', this.onKeyDown, this);
  }
}
