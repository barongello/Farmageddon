import * as Phaser from 'phaser';

import { Game, ResizableScene } from '../game';

class Menu extends Phaser.Scene implements ResizableScene {
  logo: Phaser.GameObjects.Image;

  constructor(config: Phaser.Types.Scenes.SettingsConfig) {
    super({
      ...config,
      key: 'Menu',
    });
  }

  create(): void {
    this.logo = this.add.image(this.cameras.main.width * 0.5, this.cameras.main.height * 0.5, 'logo');

    this.input.once(Phaser.Input.Events.POINTER_DOWN, (): void => {
      (this.game as Game).switchScenes(this, 'Mine');
    });

    (this.game as Game).sceneFadeIn(this);
  }

  update(): void {}

  resize(): void {
    this.logo.setPosition(this.cameras.main.width * 0.5, this.cameras.main.height * 0.5);
  }
}

export default Menu;
