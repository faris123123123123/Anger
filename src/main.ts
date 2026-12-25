import Phaser from 'phaser';
import { Fight } from './scenes/Fight';
new Phaser.Game({ type: Phaser.AUTO, parent: 'game', width: 480, height: 270, pixelArt: true,
  backgroundColor: '#15121f', scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, scene: [Fight] });
