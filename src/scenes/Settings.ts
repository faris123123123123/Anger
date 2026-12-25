import Phaser from 'phaser';
import { CONTROL_ACTIONS, normalizeBinding } from '../config/controls';
import type { ControlAction } from '../config/controls';
import type { GameSettings } from '../config/settings';
import { audioManager } from '../systems/AudioManager';
import { settingsManager } from '../systems/SettingsManager';
import { viewportManager } from '../systems/ViewportManager';

type SettingsPage = 'AUDIO' | 'CONTROLS' | 'GAMEPLAY';

export class Settings extends Phaser.Scene {
  private page: SettingsPage = 'AUDIO';
  private returnScene = 'MainMenu';
  private panel!: Phaser.GameObjects.Container;
  private status!: Phaser.GameObjects.Text;
  private waitingFor?: ControlAction;

  constructor() {
    super('Settings');
  }

  init(data: { returnScene?: string } = {}): void {
    this.returnScene = data.returnScene ?? 'MainMenu';
  }

  create(): void {
    viewportManager.layoutCamera(this);
    this.cameras.main.setBackgroundColor('#100d15');
    audioManager.bindScene(this);
    this.add.text(240, 20, 'SETTINGS', this.style(18, '#f2e9ed')).setOrigin(0.5);
    this.panel = this.add.container(0, 0);

    const tabs: SettingsPage[] = ['AUDIO', 'CONTROLS', 'GAMEPLAY'];
    tabs.forEach((tab, index) => {
      const x = 126 + index * 114;
      const button = this.add.text(x, 48, tab, this.style(8, '#d59299'))
        .setOrigin(0.5).setInteractive({ useHandCursor: true });
      button.on('pointerdown', () => {
        this.page = tab;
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
        const key = this.addPanelText(326, y, this.waitingFor === action ? 'PRESS KEY...' : bindings[action], 8, '#f4c2c5')
          .setInteractive({ useHandCursor: true });
        key.on('pointerdown', () => {
          this.waitingFor = action;
          this.status.setText('PRESS A UNIQUE KEY');
          this.renderPage();
        });
      });
      this.makePanelButton(240, 224, 'RESET DEFAULTS', () => {
        const saved = settingsManager.resetControls();
        this.waitingFor = undefined;
        this.renderPage();
        this.status.setText(saved ? 'CONTROLS RESET' : 'STORAGE UNAVAILABLE');
      });
    } else {
      const settings = settingsManager.getSettings();
      this.toggle('SCREEN SHAKE', 91, settings.screenShake, (value) => this.updateSettings({ screenShake: value }));
      this.toggle('VISUAL EFFECTS', 132, settings.visualEffects, (value) => this.updateSettings({ visualEffects: value }));
      this.toggle('DEVICE VIBRATION', 173, settings.vibration, (value) => this.updateSettings({ vibration: value }));
      this.addPanelText(240, 207, 'VIBRATION IS OPTIONAL AND OFF BY DEFAULT', 7, '#887d8b').setOrigin(0.5);
    }

    this.input.keyboard?.off('keydown', this.onKeyDown, this);
    if (this.page === 'CONTROLS') this.input.keyboard?.on('keydown', this.onKeyDown, this);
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
    if (!this.waitingFor) return;
    event.preventDefault();
    const key = this.normalizeEventKey(event);
    if (!key || !normalizeBinding(key)) {
      this.status.setText('KEY NOT ALLOWED');
      return;
    }
    const saved = settingsManager.setBinding(this.waitingFor, key);
    if (!saved) {
      this.status.setText('KEY ALREADY IN USE OR STORAGE UNAVAILABLE');
      return;
    }
    this.waitingFor = undefined;
    this.renderPage();
    this.status.setText('CONTROL SAVED');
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
    if (this.returnScene === 'Fight') {
      this.scene.stop();
      this.scene.resume('Fight');
      return;
    }
    this.scene.start('MainMenu');
  }

  private onShutdown(): void {
    this.input.keyboard?.off('keydown', this.onKeyDown, this);
  }
}
