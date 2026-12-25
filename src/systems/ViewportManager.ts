import Phaser from 'phaser';
import { ARENA } from '../config/balance';

export interface ViewportBounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
  safeLeft: number;
  safeRight: number;
  safeTop: number;
  safeBottom: number;
  scale: number;
}

type ResizeListener = () => void;

const SAFE_AREA_ID = 'safe-area-probe';
const CAMERA_FRAME_WIDTH = ARENA.width + 64;
const CAMERA_FRAME_HEIGHT = ARENA.height + 36;

export class ViewportManager {
  private game?: Phaser.Game;
  private container?: HTMLElement;
  private observer?: ResizeObserver;
  private resizeFrame = 0;
  private resolutionQuery?: MediaQueryList;
  private listeners = new Set<ResizeListener>();
  private safeInsets = { top: 0, right: 0, bottom: 0, left: 0 };
  private currentScale = 1;
  private revision = 0;

  attach(game: Phaser.Game, container: HTMLElement): void {
    this.game = game;
    this.container = container;
    game.scale.on(Phaser.Scale.Events.RESIZE, this.onGameResize, this);
    window.addEventListener('resize', this.scheduleResize, { passive: true });
    window.addEventListener('orientationchange', this.scheduleResize, { passive: true });
    window.visualViewport?.addEventListener('resize', this.scheduleResize, { passive: true });
    window.visualViewport?.addEventListener('scroll', this.scheduleResize, { passive: true });
    screen.orientation?.addEventListener('change', this.scheduleResize);

    if (typeof ResizeObserver !== 'undefined') {
      this.observer = new ResizeObserver(this.scheduleResize);
      this.observer.observe(container);
    }

    this.watchDevicePixelRatio();
    this.refresh();
    this.scheduleResize();
  }

  subscribe(listener: ResizeListener): () => void {
    this.listeners.add(listener);
    listener();
    return () => this.listeners.delete(listener);
  }

  get version(): number {
    return this.revision;
  }

  get bounds(): ViewportBounds {
    const game = this.requireGame();
    const width = game.scale.width / this.currentScale;
    const height = game.scale.height / this.currentScale;
    const left = ARENA.width / 2 - width / 2;
    const top = ARENA.height / 2 - height / 2;

    return {
      left,
      right: left + width,
      top,
      bottom: top + height,
      safeLeft: left + this.safeInsets.left / this.currentScale,
      safeRight: left + width - this.safeInsets.right / this.currentScale,
      safeTop: top + this.safeInsets.top / this.currentScale,
      safeBottom: top + height - this.safeInsets.bottom / this.currentScale,
      scale: this.currentScale,
    };
  }

  get fixedBounds(): ViewportBounds {
    const game = this.requireGame();
    const width = game.scale.width;
    const height = game.scale.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const toFixedLayer = (screenPosition: number, center: number) =>
      center + (screenPosition - center) / this.currentScale;

    return {
      left: toFixedLayer(0, centerX),
      right: toFixedLayer(width, centerX),
      top: toFixedLayer(0, centerY),
      bottom: toFixedLayer(height, centerY),
      safeLeft: toFixedLayer(this.safeInsets.left, centerX),
      safeRight: toFixedLayer(width - this.safeInsets.right, centerX),
      safeTop: toFixedLayer(this.safeInsets.top, centerY),
      safeBottom: toFixedLayer(height - this.safeInsets.bottom, centerY),
      scale: this.currentScale,
    };
  }

  layoutCamera(scene: Phaser.Scene): void {
    const camera = scene.cameras.main;
    camera.setZoom(this.currentScale);
    camera.centerOn(ARENA.width / 2, ARENA.height / 2);
  }

  private readonly onGameResize = (): void => {
    this.refresh();
  };

  private readonly scheduleResize = (): void => {
    if (!this.game || this.resizeFrame) return;
    this.resizeFrame = window.requestAnimationFrame(() => {
      this.resizeFrame = 0;
      this.syncDimensions();
    });
  };

  private syncDimensions(): void {
    if (!this.game || !this.container) return;
    const width = Math.round(this.container.clientWidth);
    const height = Math.round(this.container.clientHeight);
    if (width > 0 && height > 0 &&
      (width !== this.game.scale.width || height !== this.game.scale.height)) {
      this.game.scale.resize(width, height);
      return;
    }
    this.refresh();
  }

  private refresh(): void {
    if (!this.game) return;
    const width = Math.max(1, this.game.scale.width);
    const height = Math.max(1, this.game.scale.height);
    this.currentScale = Math.min(width / CAMERA_FRAME_WIDTH, height / CAMERA_FRAME_HEIGHT);
    this.safeInsets = this.readSafeInsets();
    this.revision += 1;

    this.game.scene.getScenes(true).forEach((scene) => this.layoutCamera(scene));
    this.listeners.forEach((listener) => listener());
  }

  private readSafeInsets(): { top: number; right: number; bottom: number; left: number } {
    const probe = document.getElementById(SAFE_AREA_ID);
    if (!probe) return { top: 0, right: 0, bottom: 0, left: 0 };
    const style = window.getComputedStyle(probe);
    return {
      top: Number.parseFloat(style.paddingTop) || 0,
      right: Number.parseFloat(style.paddingRight) || 0,
      bottom: Number.parseFloat(style.paddingBottom) || 0,
      left: Number.parseFloat(style.paddingLeft) || 0,
    };
  }

  private watchDevicePixelRatio(): void {
    this.resolutionQuery?.removeEventListener('change', this.onResolutionChange);
    this.resolutionQuery = window.matchMedia(
      `(resolution: ${window.devicePixelRatio || 1}dppx)`,
    );
    this.resolutionQuery.addEventListener('change', this.onResolutionChange);
  }

  private readonly onResolutionChange = (): void => {
    this.watchDevicePixelRatio();
    this.scheduleResize();
  };

  private requireGame(): Phaser.Game {
    if (!this.game) throw new Error('Viewport manager has not been attached to a Phaser game.');
    return this.game;
  }
}

export const viewportManager = new ViewportManager();
