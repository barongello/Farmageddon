import Phaser from 'phaser';

import Label from './label';

class Button extends Phaser.GameObjects.Container {
  // TODO - Different font color/stroke color/stroke thickness for down state + Save all of them to be able to go back and forth

  #background: Phaser.GameObjects.Image;
  #label: Label;

  #iconFrame: number;
  #iconDisabledFrame: number;

  #enabled: boolean = true;
  #clicking: boolean = false;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    w: number,
    h: number,
    texture: string,
    text: string,
    textSize: string | number,
    textColor: string,
    textStrokeColor: string,
    textStrokeThickness: number,
    iconTexture?: string,
    iconFrame?: number,
    iconDisabledFrame?: number,
    iconScale?: number,
    spacing?: number,
  ) {
    super(scene, x, y);

    this.#iconFrame = iconFrame;
    this.#iconDisabledFrame = iconDisabledFrame;

    // Add sprite
    this.#background = new Phaser.GameObjects.Image(scene, 0, 0, texture, 0)
      .setDisplaySize(w, h)
      .setInteractive()
      .on('pointerover', this.onPointerHover, this)
      .on('pointerout', this.onPointerLeave, this)
      .on('pointerdown', this.onPointerDown, this)
      .on('pointerup', this.onPointerUp, this);

    // Add label
    this.#label = new Label(
      scene,
      0,
      0,
      text,
      textSize,
      textColor,
      textStrokeColor,
      textStrokeThickness,
      iconTexture,
      iconFrame,
      iconScale,
      spacing,
    );

    // Add them to container
    this.add([this.#background, this.#label]);
  }

  onPointerHover(): void {
    this.#background.setFrame(1);
  }

  onPointerLeave(): void {
    this.#background.setFrame(0);

    this.#label.setPosition(0, 0);

    this.#label.text.setFill('#000000').setStroke('#ffffff', 2);

    this.#clicking = false;
  }

  onPointerDown(): void {
    this.#background.setFrame(2);

    this.#label.setPosition(2, 2);

    this.#label.text.setFill('#ffffff').setStroke('#000000', 2);

    this.#clicking = true;
  }

  onPointerUp(): void {
    this.#background.setFrame(0);

    this.#label.setPosition(0, 0);

    this.#label.text.setFill('#000000').setStroke('#ffffff', 2);

    if (this.#clicking === true) {
      this.#clicking = false;

      this.emit('click');
    }
  }

  getEnabled(): boolean {
    return this.#enabled;
  }

  setEnabled(enabled: boolean): void {
    if (enabled === this.#enabled) {
      return;
    }

    this.#enabled = enabled;

    this.#background.setFrame(enabled === true ? 0 : 3);

    this.#label.setPosition(0, 0);

    if (this.#label.icon !== null) {
      this.#label.icon.setFrame(enabled === true ? this.#iconFrame : this.#iconDisabledFrame);
    }

    this.#label.text.setFill('#000000').setStroke('#ffffff', 2);

    if (enabled === true) {
      this.#background.setInteractive();
    } else {
      this.#background.removeInteractive();
    }
  }

  setText(text: string): Button {
    this.#label.setText(text);

    return this;
  }
}

export default Button;
