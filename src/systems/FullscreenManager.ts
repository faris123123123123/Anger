type FullscreenDocument = Document & {
  webkitFullscreenEnabled?: boolean;
  mozFullScreenEnabled?: boolean;
  msFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  mozFullScreenElement?: Element | null;
  msFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
  mozCancelFullScreen?: () => Promise<void> | void;
  msExitFullscreen?: () => Promise<void> | void;
};

type FullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
  mozRequestFullScreen?: () => Promise<void> | void;
  msRequestFullscreen?: () => Promise<void> | void;
};

type StateListener = (isFullscreen: boolean, isPseudoFullscreen: boolean) => void;

const CHANGE_EVENTS = ['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange'];
const ERROR_EVENTS = ['fullscreenerror', 'webkitfullscreenerror', 'mozfullscreenerror', 'MSFullscreenError'];

export class FullscreenManager {
  private readonly document: FullscreenDocument = document;
  private readonly listeners = new Set<StateListener>();

  constructor(private readonly element: HTMLElement) {
    CHANGE_EVENTS.forEach((event) => this.document.addEventListener(event, this.onFullscreenChange));
    ERROR_EVENTS.forEach((event) => this.document.addEventListener(event, this.onFullscreenError));
  }

  subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    listener(this.isFullscreen, this.isPseudoFullscreen);
    return () => this.listeners.delete(listener);
  }

  async toggle(): Promise<void> {
    if (this.isPseudoFullscreen) {
      this.setPseudoFullscreen(false);
      return;
    }

    if (this.fullscreenElement === this.element) {
      const exit = this.document.exitFullscreen
        ?? this.document.webkitExitFullscreen
        ?? this.document.mozCancelFullScreen
        ?? this.document.msExitFullscreen;
      if (exit) {
        try {
          await Promise.resolve(exit.call(this.document));
          return;
        } catch {
          this.setPseudoFullscreen(false);
          return;
        }
      }
      this.setPseudoFullscreen(false);
      return;
    }

    const element = this.element as FullscreenElement;
    const request = element.requestFullscreen
      ?? element.webkitRequestFullscreen
      ?? element.mozRequestFullScreen
      ?? element.msRequestFullscreen;
    const enabled = this.document.fullscreenEnabled
      ?? this.document.webkitFullscreenEnabled
      ?? this.document.mozFullScreenEnabled
      ?? this.document.msFullscreenEnabled;

    if (request && enabled !== false) {
      try {
        await Promise.resolve(request.call(element));
        if (this.fullscreenElement === this.element) return;
      } catch {
        this.setPseudoFullscreen(true);
        return;
      }
    }

    this.setPseudoFullscreen(true);
  }

  private get fullscreenElement(): Element | null {
    return this.document.fullscreenElement
      ?? this.document.webkitFullscreenElement
      ?? this.document.mozFullScreenElement
      ?? this.document.msFullscreenElement
      ?? null;
  }

  private get isPseudoFullscreen(): boolean {
    return this.element.classList.contains('pseudo-fullscreen');
  }

  private get isFullscreen(): boolean {
    return this.fullscreenElement === this.element || this.isPseudoFullscreen;
  }

  private readonly onFullscreenChange = (): void => {
    this.notify();
  };

  private readonly onFullscreenError = (): void => {
    this.setPseudoFullscreen(true);
  };

  private setPseudoFullscreen(enabled: boolean): void {
    this.element.classList.toggle('pseudo-fullscreen', enabled);
    this.notify();
  }

  private notify(): void {
    const isFullscreen = this.isFullscreen;
    const isPseudoFullscreen = this.isPseudoFullscreen;
    this.listeners.forEach((listener) => listener(isFullscreen, isPseudoFullscreen));
  }
}

const gameContainer = document.getElementById('game');
if (!(gameContainer instanceof HTMLElement)) {
  throw new Error('Fullscreen requires the #game container.');
}

export const fullscreenManager = new FullscreenManager(gameContainer);
