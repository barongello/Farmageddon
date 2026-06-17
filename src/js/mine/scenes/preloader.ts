import * as Phaser from 'phaser';

import { GameMode, Game, ResizableScene } from '../game';

class PreLoader extends Phaser.Scene implements ResizableScene {
  constructor(config: Phaser.Types.Scenes.SettingsConfig) {
    super({
      ...config,
      key: 'PreLoader',
    });
  }

  preload() {
    // Load images
    this.load.image('logo', 'assets/img/logo.png');
    this.load.image('mine_bg', 'assets/img/mine_bg.png');
    this.load.image('mine_grass', 'assets/img/mine_grass.png');
    this.load.image('mine_dirt', 'assets/img/mine_dirt.png');
    this.load.image('mine_bank', 'assets/img/mine_bank.png');
    this.load.image('mine_layer', 'assets/img/mine_layer.png');
    this.load.image('mine_frame', 'assets/img/mine_frame.png');

    // Load spritesheets
    this.load.spritesheet('mine_button', 'assets/img/mine_button.png', {
      frameWidth: 518,
      frameHeight: 146,
    });

    this.load.spritesheet('mine_pipes', 'assets/img/mine_pipes.png', {
      frameWidth: 534,
      frameHeight: 160,
    });

    this.load.spritesheet('mine_miners', 'assets/img/mine_miners.png', {
      frameWidth: 100,
      frameHeight: 100,
    });

    this.load.spritesheet('mine_currency', 'assets/img/mine_currency.png', {
      frameWidth: 32,
      frameHeight: 32,
    });

    this.load.spritesheet('mine_coins', 'assets/img/mine_coins.png', {
      frameWidth: 32,
      frameHeight: 32,
    });

    this.load.spritesheet('mine_coin_effects', 'assets/img/mine_coin_effects.png', {
      frameWidth: 32,
      frameHeight: 32,
    });

    // Load fonts
    this.load.font('press_start_2p', 'assets/font/PressStart2P-Regular.ttf');
  }

  create() {
    // Create animations
    for (let i = 0; i < 6; ++i) {
      const startIndex: number = i * 5;

      this.anims.create({
        key: `mine_coin_pulse_${i}`,
        frames: this.anims.generateFrameNumbers('mine_coins', {
          frames: [
            startIndex + 0,
            startIndex + 1,
            startIndex + 2,
            startIndex + 1,
            startIndex + 0,
            startIndex + 3,
            startIndex + 4,
            startIndex + 3,
          ],
        }),
        frameRate: 10,
        repeat: -1,
      });
    }

    // Start the game
    let nextScene = 'Menu';

    const mode: GameMode = (this.game as Game).mode;

    if (mode === GameMode.Mine) {
      nextScene = 'Mine';
    } else if (mode === GameMode.Shooter) {
      nextScene = 'Shooter';
    }

    (this.game as Game).switchScenes(this, nextScene);
  }

  resize(): void {
    // Do nothing
  }
}

export default PreLoader;
