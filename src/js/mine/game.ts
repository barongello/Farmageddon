import Phaser from 'phaser';

import PreLoader from './scenes/preloader';
import Menu from './scenes/menu';
import Mine from './scenes/mine';

export enum GameMode {
  Mine = 'mine',
  Shooter = 'shooter',
}

export type GameSize = {
  width: number;
  height: number;
};

export interface ResizableScene extends Phaser.Scene {
  resize(): void;
}

export class Game extends Phaser.Game {
  static size: GameSize = {
    width: 720,
    height: 1280,
  };

  static fadeTime: number = 500;

  #onChangeScreenCallback: any = null;

  mode: GameMode;

  constructor(mode: GameMode) {
    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.WEBGL,
      width: window.innerWidth,
      height: window.innerHeight,
      scene: [PreLoader, Menu, Mine],
    };

    super(config);

    this.mode = mode;

    this.addHandlers();
  }

  onChangeScreen(): void {
    this.scale.resize(window.innerWidth, window.innerHeight);

    for (const scene of this.scene.getScenes(true)) {
      (scene as ResizableScene).resize();
    }
  }

  addHandlers(): void {
    if (this.#onChangeScreenCallback !== null) {
      return;
    }

    this.#onChangeScreenCallback = this.onChangeScreen.bind(this);

    window.addEventListener('resize', this.#onChangeScreenCallback);
  }

  removeHandlers(): void {
    if (this.#onChangeScreenCallback === null) {
      return;
    }

    window.removeEventListener('resize', this.#onChangeScreenCallback);

    this.#onChangeScreenCallback = null;
  }

  sceneFadeIn(scene: Phaser.Scene): void {
    for (const camera of scene.cameras.cameras) {
      camera.fadeIn(Game.fadeTime);
    }
  }

  sceneFadeOut(scene: Phaser.Scene): void {
    for (const camera of scene.cameras.cameras) {
      camera.fadeOut(Game.fadeTime);
    }
  }

  switchScenes(from: Phaser.Scene, to: string): void {
    this.sceneFadeOut(from);

    from.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, (): void => {
      from.sound.stopAll();

      from.scene.stop().start(to);
    });
  }
}
