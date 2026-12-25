import Phaser from 'phaser';
import { Fight } from './scenes/Fight';
import { HowToPlay } from './scenes/HowToPlay';
import { MainMenu } from './scenes/MainMenu';
import { Settings } from './scenes/Settings';
import { CharacterSelect } from './scenes/CharacterSelect';
import { Versus } from './scenes/Versus';

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 480,
  height: 270,
  pixelArt: true,
  roundPixels: true,
  backgroundColor: '#100d15',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 480,
    height: 270,
  },
  scene: [MainMenu, Fight, Settings, HowToPlay, CharacterSelect, Versus],
});
