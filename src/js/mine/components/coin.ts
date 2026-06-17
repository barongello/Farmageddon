import * as Phaser from 'phaser';

import { Layer } from './layer';

export enum CoinEffect {
  None = 0,
  Inflate,
  Split,
  Explode,
}

export enum CoinMovement {
  None = 0,
  Left,
  Up,
  Right,
}

export enum CoinTransition {
  Spawn = 0,
  SwitchVertical,
  SwitchHorizontal,
  Despawn,
}

export type CoinLimits = {
  x: {
    min: number;
    max: number;
  };
  y: {
    min: number;
    max: number;
  };
};

export class Coin extends Phaser.GameObjects.Container {
  #sprite: Phaser.GameObjects.Sprite;
  #effectIcon: Phaser.GameObjects.Image | null = null;

  #limits: CoinLimits;
  #effect: CoinEffect = CoinEffect.None;
  #movement: CoinMovement = CoinMovement.None;
  #transitioning: boolean = false;
  #speed: number;
  #value: bigint;

  constructor(layer: Layer) {
    super(layer.scene, layer.x + 700 - 32 - 100, layer.y + 160 + 64 - 10);

    this.#limits = {
      x: {
        min: 32,
        max: this.x,
      },
      y: {
        min: 6,
        max: this.y,
      },
    };

    const coinFrame: number = layer.getCoinFrame();

    this.#sprite = new Phaser.GameObjects.Sprite(layer.scene, 0, 0, 'mine_coins', coinFrame * 5).on(
      Phaser.Input.Events.POINTER_DOWN,
      this.onClick,
      this,
    );

    this.#sprite.anims.play(`mine_coin_pulse_${coinFrame}`);

    this.add(this.#sprite);

    this.#value = layer.getCoinValue();
    this.#speed = layer.getCoinSpeed();
  }

  getLimits(): CoinLimits {
    return this.#limits;
  }

  getValue(): bigint {
    return this.#value;
  }

  setValue(value: bigint): Coin {
    this.#value = value;

    return this;
  }

  onClick(): void {
    if (this.#transitioning === true) {
      return;
    }

    this.#transitioning = true;

    if (this.#effect === CoinEffect.Inflate) {
      this.#value *= 3n;

      if (this.#movement === CoinMovement.Left || this.#movement === CoinMovement.Right) {
        this.#sprite.setY(this.#sprite.y + this.#sprite.displayHeight * 0.5);

        this.#limits.x.min -= Math.min(this.#sprite.width, this.#sprite.displayWidth) * 0.25;
      } else {
        this.#sprite.setX(this.#sprite.x + this.#sprite.displayWidth * 0.5);

        this.#limits.y.min -= Math.min(this.#sprite.height, this.#sprite.displayHeight) * 0.25;
      }

      this.#sprite.setOrigin(0.5, 1);

      this.scene.tweens.add({
        targets: this.#sprite,
        scale: 1.5,
        ease: Phaser.Math.Easing.Linear,
        duration: 100,
        onComplete: (): void => {
          this.#transitioning = false;

          if (this.#movement === CoinMovement.Left || this.#movement === CoinMovement.Right) {
            this.#sprite.setY(this.#sprite.y - this.#sprite.displayHeight * 0.5);
          } else {
            this.#sprite.setX(this.#sprite.x - this.#sprite.displayWidth * 0.5);
          }

          this.#sprite.setOrigin(0.5, 0.5);
        },
      });
    } else if (this.#effect === CoinEffect.Split) {
      const savedPosition: { x: number; y: number } = {
        x: this.x,
        y: this.y,
      };

      this.scene.tweens.add({
        targets: this.#sprite,
        scaleX: 2,
        ease: Phaser.Math.Easing.Linear,
        duration: 250,
        onComplete: (): void => {
          this.emit('split', this);

          this.scene.tweens.addCounter({
            from: 0,
            to: 1,
            ease: Phaser.Math.Easing.Linear,
            duration: 250,
            onUpdate: (tween: Phaser.Tweens.Tween): void => {
              const t: number = tween.getValue();

              this.#sprite.scaleX = 2 - t;

              if (this.#movement === CoinMovement.Left) {
                this.x = savedPosition.x + this.#sprite.displayWidth * t;
              } else if (this.#movement === CoinMovement.Up) {
                this.y = savedPosition.y + this.#sprite.displayHeight * t;
              } else if (this.#movement === CoinMovement.Right) {
                this.x = savedPosition.x - this.#sprite.displayWidth * t;
              }
            },
            onComplete: (): void => {
              this.#transitioning = false;
            },
          });
        },
      });
    } else if (this.#effect === CoinEffect.Explode) {
      if (this.#movement === CoinMovement.Left || this.#movement === CoinMovement.Right) {
        this.#sprite.setY(this.#sprite.y + this.#sprite.displayHeight * 0.5);
      } else {
        this.#sprite.setX(this.#sprite.x + this.#sprite.displayWidth * 0.5);
      }

      this.#sprite.setOrigin(0.5, 1);

      this.scene.tweens.add({
        targets: this.#sprite,
        scale: 1.5,
        ease: Phaser.Math.Easing.Linear,
        duration: 500,
        onComplete: (): void => {
          this.#transitioning = false;

          if (this.#movement === CoinMovement.Left || this.#movement === CoinMovement.Right) {
            this.#sprite.setY(this.#sprite.y - this.#sprite.displayHeight * 0.5);
          } else {
            this.#sprite.setX(this.#sprite.x - this.#sprite.displayWidth * 0.5);
          }

          this.#sprite.setOrigin(0.5, 0.5);

          this.setMovement(CoinMovement.None);

          this.emit('explode', this);
        },
      });
    }

    this.setEffect(CoinEffect.None);
  }

  getMovement(): CoinMovement {
    return this.#movement;
  }

  setMovement(movement: CoinMovement): Coin {
    this.#movement = movement;

    return this;
  }

  updateTimer(time: number, delta: number): void {
    if (this.#transitioning === true) {
      return;
    }

    const dt: number = delta * 0.05 * this.#speed;

    if (this.#movement === CoinMovement.Left) {
      this.x -= dt;
    } else if (this.#movement === CoinMovement.Up) {
      this.y -= dt;
    } else if (this.#movement === CoinMovement.Right) {
      this.x += dt;
    }
  }

  setEffect(effect: CoinEffect): Coin {
    if (effect === this.#effect) {
      return this;
    }

    this.#effect = effect;

    if (effect === CoinEffect.None) {
      if (this.#effectIcon !== null) {
        this.remove(this.#effectIcon);

        this.#effectIcon.destroy();

        this.#effectIcon = null;
      }

      this.#sprite.removeInteractive();

      return this;
    }

    if (this.#effectIcon === null) {
      this.#effectIcon = new Phaser.GameObjects.Image(
        this.scene,
        0,
        -Math.max(this.#sprite.height, this.#sprite.displayHeight) * 0.5 - 4,
        'mine_coin_effects',
        0,
      )
        .setOrigin(0.5, 1)
        .setInteractive()
        .on(Phaser.Input.Events.POINTER_DOWN, this.onClick, this);

      this.add(this.#effectIcon);
    }

    this.#effectIcon.setFrame(effect - 1);

    this.#sprite.setInteractive();

    return this;
  }

  doTransition(transition: CoinTransition): Coin {
    if (this.#transitioning === true) {
      return this;
    }

    this.#transitioning = true;

    if (transition === CoinTransition.Spawn) {
      this.#sprite
        .setPosition(
          this.#sprite.x + this.#sprite.displayWidth * 0.5,
          this.#sprite.y - this.#sprite.displayHeight * 0.5,
        )
        .setOrigin(1, 0)
        .setScale(0);

      this.scene.tweens.add({
        targets: this.#sprite,
        scale: 1,
        ease: Phaser.Math.Easing.Linear,
        duration: 100,
        onComplete: (): void => {
          this.#transitioning = false;

          this.#sprite
            .setPosition(
              this.#sprite.x - this.#sprite.displayWidth * 0.5,
              this.#sprite.y + this.#sprite.displayHeight * 0.5,
            )
            .setOrigin(0.5, 0.5);

          this.emit('spawn', this);
        },
      });
    } else if (transition === CoinTransition.SwitchVertical) {
      this.scene.tweens.add({
        targets: this.#sprite,
        angle: -90,
        ease: Phaser.Math.Easing.Linear,
        duration: 500,
        onComplete: (): void => {
          this.#transitioning = false;

          this.emit('switch_vertical', this);
        },
      });
    } else if (transition === CoinTransition.SwitchHorizontal) {
      this.scene.tweens.add({
        targets: this.#sprite,
        angle: 0,
        ease: Phaser.Math.Easing.Linear,
        duration: 500,
        onComplete: (): void => {
          this.#transitioning = false;

          this.emit('switch_horizontal', this);
        },
      });
    } else if (transition === CoinTransition.Despawn) {
      this.setEffect(CoinEffect.None);

      this.#sprite.setY(this.#sprite.y - this.#sprite.displayHeight * 0.5).setOrigin(0.5, 0);

      this.scene.tweens.add({
        targets: this.#sprite,
        scale: 0,
        ease: Phaser.Math.Easing.Linear,
        duration: 100,
        onComplete: (): void => {
          this.#transitioning = false;

          this.#sprite.setY(this.#sprite.y + this.#sprite.displayHeight * 0.5).setOrigin(0.5, 0.5);

          this.emit('despawn', this);
        },
      });
    }

    return this;
  }
}
