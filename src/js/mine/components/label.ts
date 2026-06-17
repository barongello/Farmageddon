// TODO - Add setTextColor and etc. and propagate for buttons and frames

import * as Phaser from 'phaser';

class Label extends Phaser.GameObjects.Container {
  icon: Phaser.GameObjects.Image | null = null;
  text: Phaser.GameObjects.Text;

  #spacing: number = 0;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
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

    // Create text
    this.text = new Phaser.GameObjects.Text(scene, 0, 0, text, {
      fontFamily: 'press_start_2p',
      fontSize: textSize,
      color: textColor,
      stroke: textStrokeColor,
      strokeThickness: textStrokeThickness,
    }).setOrigin(0.5, 0.5);

    // Check if there is icon. If yes, create it
    if (
      typeof iconTexture === 'string' &&
      iconTexture.length > 0 &&
      typeof iconFrame === 'number' &&
      Number.isNaN(iconFrame) === false &&
      Number.isFinite(iconFrame) === true &&
      iconFrame >= 0 &&
      typeof iconScale === 'number' &&
      Number.isNaN(iconScale) === false &&
      Number.isFinite(iconScale) === true &&
      typeof spacing === 'number' &&
      Number.isNaN(spacing) === false &&
      Number.isFinite(spacing) === true
    ) {
      this.#spacing = spacing;

      this.icon = new Phaser.GameObjects.Image(scene, 0, 0, iconTexture, iconFrame)
        .setOrigin(0, 0.5)
        .setScale(iconScale);

      this.text.setOrigin(0, 0.5);

      // Align them
      this.#calculatePositions();

      // Add icon to container
      this.add(this.icon);
    }

    // Add text to container
    this.add(this.text);
  }

  #calculatePositions(): void {
    const size: number = this.icon.displayWidth + this.text.displayWidth + this.#spacing;

    this.icon.setX(-size * 0.5);
    this.text.setX(this.icon.x + this.icon.displayWidth + this.#spacing);
  }

  setText(text: string): Label {
    this.text.setText(text);

    if (this.icon !== null) {
      this.#calculatePositions();
    }

    return this;
  }
}

export default Label;
