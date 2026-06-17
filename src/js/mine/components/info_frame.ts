import Phaser from 'phaser';

import Label from './label';

class InfoFrame extends Phaser.GameObjects.Container {
  #frame: Phaser.GameObjects.Image;
  #label: Label;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    w: number,
    h: number,
    text: string,
    textSize: string | number,
    textColor: string,
    textStrokeColor: string,
    textStrokeThickness: number,
    iconTexture?: string,
    iconFrame?: number,
    iconScale?: number,
    spacing?: number,
  ) {
    super(scene, x, y);

    // Add frame
    this.#frame = new Phaser.GameObjects.Image(scene, 0, 0, 'mine_frame', 0).setDisplaySize(w, h);

    // Add labeled icon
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
    this.add([this.#frame, this.#label]);
  }

  setText(text: string): InfoFrame {
    this.#label.setText(text);

    return this;
  }
}

export default InfoFrame;
