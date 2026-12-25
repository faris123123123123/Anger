import Phaser from 'phaser';
import { Fight } from './scenes/Fight';
import { HowToPlay } from './scenes/HowToPlay';
import { MainMenu } from './scenes/MainMenu';
import { Settings } from './scenes/Settings';
import { viewportManager } from './systems/ViewportManager';

const gameContainer = document.getElementById('game');
if (!(gameContainer instanceof HTMLElement)) {
  throw new Error('Viewport management requires the #game container.');
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: gameContainer.clientWidth,
  height: gameContainer.clientHeight,
  pixelArt: true,
  roundPixels: true,
  backgroundColor: '#100d15',
  scale: {
    mode: Phaser.Scale.RESIZE,
    width: gameContainer.clientWidth,
    height: gameContainer.clientHeight,
  },
  scene: [MainMenu, Fight, Settings, HowToPlay],
});

viewportManager.attach(game, gameContainer);
