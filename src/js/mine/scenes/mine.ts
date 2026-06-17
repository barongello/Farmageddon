import * as Phaser from 'phaser';

import { Game, ResizableScene } from '../game';
import { Coin, CoinLimits, CoinMovement, CoinTransition } from '../components/coin';
import InfoFrame from '../components/info_frame';
import Label from '../components/label';
import { Layer, LayerData, LayerStatus } from '../components/layer';
import { formatBigNumber } from '../../utils';

class Mine extends Phaser.Scene implements ResizableScene {
  #uiCamera: Phaser.Cameras.Scene2D.Camera;

  #scrollableContainer: Phaser.GameObjects.Container;
  #uiContainer: Phaser.GameObjects.Container;

  #sky: Phaser.GameObjects.TileSprite;
  #grass: Phaser.GameObjects.TileSprite;
  #dirt: Phaser.GameObjects.TileSprite;

  #layersData: LayerData[] = [];
  #layersContainer: Phaser.GameObjects.Container;

  #pipesContainer: Phaser.GameObjects.Container;

  #score: bigint;
  #scoreInfo: InfoFrame;

  #bank: Phaser.GameObjects.Image;

  #coinsContainer: Phaser.GameObjects.Container;

  #effectsContainer: Phaser.GameObjects.Container;

  constructor(config: Phaser.Types.Scenes.SettingsConfig) {
    super({
      ...config,
      key: 'Mine',
    });
  }

  handleScroll(pointer: any): void {
    const deltaY: number = pointer.deltaY !== 0 ? -pointer.deltaY : pointer.position.y - pointer.prevPosition.y;

    if (deltaY === 0) {
      return;
    }

    this.cameras.main.scrollY -= deltaY;
  }

  create(): void {
    //  Add a new camera, the same size and position as the main camera
    this.#uiCamera = this.cameras.add(0, 0, this.cameras.main.width, this.cameras.main.height);

    // Add containers
    this.#scrollableContainer = this.add.container();
    this.#uiContainer = this.add.container();
    this.#layersContainer = this.add.container();
    this.#pipesContainer = this.add.container();
    this.#coinsContainer = this.add.container();
    this.#effectsContainer = this.add.container();

    // Make cameras ignore what they don't handle
    this.cameras.main.ignore(this.#uiContainer);
    this.#uiCamera.ignore(this.#scrollableContainer);

    // Add sky
    this.#sky = new Phaser.GameObjects.TileSprite(
      this,
      this.cameras.main.width * 0.5,
      -700,
      this.cameras.main.width,
      700 + 250,
      'mine_bg',
    ).setOrigin(0.5, 0);

    this.#scrollableContainer.add(this.#sky);

    // Add grass
    this.#grass = new Phaser.GameObjects.TileSprite(
      this,
      this.cameras.main.width * 0.5,
      250,
      this.cameras.main.width,
      64,
      'mine_grass',
    ).setOrigin(0.5, 0);

    this.#scrollableContainer.add(this.#grass);

    // Add dirt
    this.#dirt = new Phaser.GameObjects.TileSprite(
      this,
      this.cameras.main.width * 0.5,
      313,
      this.cameras.main.width,
      950,
      'mine_dirt',
    ).setOrigin(0.5, 0);

    this.#scrollableContainer.add(this.#dirt);

    // Now add children containers to the scrollable container
    this.#scrollableContainer.add(this.#layersContainer);
    this.#scrollableContainer.add(this.#pipesContainer);
    this.#scrollableContainer.add(this.#coinsContainer);
    this.#scrollableContainer.add(this.#effectsContainer);

    // Add score box
    this.#scoreInfo = new InfoFrame(
      this,
      this.cameras.main.width - (Game.size.width - 110),
      35,
      200,
      50,
      '0',
      '16px',
      '#ffffff',
      '#000000',
      2,
      'mine_currency',
      0,
      1,
      10,
    );

    this.#uiContainer.add(this.#scoreInfo);

    // Add bank
    this.#bank = new Phaser.GameObjects.Image(this, Game.size.width - 30, 250, 'mine_bank').setOrigin(1, 1);

    this.#scrollableContainer.add(this.#bank);

    // Make scrollable container draggable
    this.#scrollableContainer
      .setInteractive(
        new Phaser.Geom.Rectangle(
          0,
          0,
          window.innerWidth,
          this.#layersContainer.y + 170 * this.#layersContainer.list.length,
        ),
        Phaser.Geom.Rectangle.Contains,
      )
      .on(Phaser.Input.Events.DRAG, this.handleScroll, this)
      .on(Phaser.Input.Events.POINTER_WHEEL, this.handleScroll, this);

    this.input.setDraggable(this.#scrollableContainer);

    // Set minimum drag distance
    this.input.dragDistanceThreshold = 16;

    // Hide everything until load
    this.cameras.main.fadeOut(0);
    this.#uiCamera.fadeOut(0);

    // Fetch players data
    this.fetchPlayerData()
      .then((value: [LayerData[], bigint]): void => {
        const [layersData, score] = value;

        // Handle layers data first, so they get updated by the score value
        this.#layersData = layersData;

        this.updateLayers();

        // Handle score
        this.#score = score;

        this.updateScore();

        // Resize and position properly
        this.resize();

        // Show current scene
        (this.game as Game).sceneFadeIn(this);
      })
      .catch((): void => {
        (this.game as Game).switchScenes(this, 'Menu');
      });
  }

  update(time: number, delta: number): void {
    for (const item of this.#layersContainer.list) {
      const layer: Layer = item as Layer;

      if (layer.getStatus() !== LayerStatus.Active) {
        continue;
      }

      layer.updateTimer(time, delta);
    }

    for (const item of this.#coinsContainer.list) {
      const coin: Coin = item as Coin;

      coin.updateTimer(time, delta);

      const movement: CoinMovement = coin.getMovement();
      const limits: CoinLimits = coin.getLimits();

      if (movement === CoinMovement.Left && coin.x <= limits.x.min) {
        coin.setX(limits.x.min).doTransition(CoinTransition.SwitchVertical);
      } else if (movement === CoinMovement.Up && coin.y <= limits.y.min) {
        coin.setY(limits.y.min).doTransition(CoinTransition.SwitchHorizontal);
      } else if (movement === CoinMovement.Right && coin.x >= limits.x.max) {
        coin.setX(limits.x.max).doTransition(CoinTransition.Despawn);
      }
    }
  }

  resize(): void {
    // Calculate scale
    let scale: number = 1;

    if (window.innerWidth < Game.size.width) {
      scale = window.innerWidth / Game.size.width;
    }

    // Calculate the divider
    const dividerY: number = 250 * scale;

    // Handle sky
    this.#sky.width = this.cameras.main.width / scale;
    this.#sky.setPosition(this.cameras.main.width * 0.5, -700 * scale).setScale(scale);

    // Handle grass
    this.#grass.width = this.cameras.main.width / scale;
    this.#grass.setPosition(this.cameras.main.width * 0.5, dividerY).setScale(scale);

    // Handle dirt
    this.#dirt
      .setSize(
        this.cameras.main.width / scale,
        Math.max(this.cameras.main.height - dividerY - 64 * scale - 1, this.#layersContainer.list.length * 170) / scale,
      )
      .setPosition(this.cameras.main.width * 0.5, dividerY + 64 * scale - 1)
      .setScale(scale);

    // Handle layers container
    this.#layersContainer
      .setPosition(Math.max(0, (this.cameras.main.width - Game.size.width) * 0.5), dividerY + 64 * scale)
      .setScale(scale);

    this.#scoreInfo.setPosition(this.#layersContainer.x + (Game.size.width - 110) * scale, 35 * scale).setScale(scale);

    // Handle bank
    this.#bank.setPosition(this.#layersContainer.x + (Game.size.width - 42) * scale, dividerY).setScale(scale);

    // Handle pipes container
    this.#pipesContainer
      .setPosition(Math.max(0, (this.cameras.main.width - Game.size.width) * 0.5), dividerY - 20 * scale)
      .setScale(scale);

    // Handle coins container
    this.#coinsContainer
      .setPosition(Math.max(0, (this.cameras.main.width - Game.size.width) * 0.5), dividerY - 20 * scale)
      .setScale(scale);

    // Handle effects container
    this.#effectsContainer
      .setPosition(Math.max(0, (this.cameras.main.width - Game.size.width) * 0.5), dividerY - 20 * scale)
      .setScale(scale);

    // Handle scroll hit area
    this.#scrollableContainer.input.hitArea.setSize(
      window.innerWidth,
      this.#layersContainer.y + 170 * this.#layersContainer.list.length * scale,
    );

    // Set main camera scroll bounds
    this.cameras.main.setBounds(
      0,
      0,
      window.innerWidth,
      this.#layersContainer.y + 170 * this.#layersContainer.list.length * scale,
    );
  }

  fetchLayersData(): Promise<LayerData[]> {
    // TODO - Will fetch layers data from server

    return new Promise((resolve, reject): void => {
      const layersData: LayerData[] = [
        {
          price: 0n,
          productionTime: 2,
          status: LayerStatus.Active,
          minerFrame: 0,
          coinFrame: 1,
          level: 1,
          upgradeData: {
            baseCoinSpeed: 2,
            baseCoinValue: 10n,
            coinSpeedMultiplier: 1,
            coinValueMultiplier: 1.1,
            upgradeCostFixedMultiplier: 5,
            upgradeCostVariableMultiplier: 0.1,
          },
        },
        {
          price: 120n,
          productionTime: 3,
          status: LayerStatus.CantPurchase,
          minerFrame: 1,
          coinFrame: 2,
          level: 1,
          upgradeData: {
            baseCoinSpeed: 1.75,
            baseCoinValue: 50n,
            coinSpeedMultiplier: 1,
            coinValueMultiplier: 1.1,
            upgradeCostFixedMultiplier: 5,
            upgradeCostVariableMultiplier: 0.1,
          },
        },
        {
          price: 550n,
          productionTime: 5,
          status: LayerStatus.NotAvailable,
          minerFrame: 2,
          coinFrame: 3,
          level: 1,
          upgradeData: {
            baseCoinSpeed: 1.5,
            baseCoinValue: 100n,
            coinSpeedMultiplier: 1,
            coinValueMultiplier: 1.1,
            upgradeCostFixedMultiplier: 5,
            upgradeCostVariableMultiplier: 0.1,
          },
        },
        {
          price: 1200n,
          productionTime: 7,
          status: LayerStatus.NotAvailable,
          minerFrame: 3,
          coinFrame: 4,
          level: 1,
          upgradeData: {
            baseCoinSpeed: 1.25,
            baseCoinValue: 500n,
            coinSpeedMultiplier: 1,
            coinValueMultiplier: 1.1,
            upgradeCostFixedMultiplier: 5,
            upgradeCostVariableMultiplier: 0.1,
          },
        },
        {
          price: 6500n,
          productionTime: 11,
          status: LayerStatus.NotAvailable,
          minerFrame: 4,
          coinFrame: 5,
          level: 1,
          upgradeData: {
            baseCoinSpeed: 1,
            baseCoinValue: 1000n,
            coinSpeedMultiplier: 1,
            coinValueMultiplier: 1.1,
            upgradeCostFixedMultiplier: 5,
            upgradeCostVariableMultiplier: 0.1,
          },
        },
      ];

      setTimeout((): void => resolve(layersData), 1000);
    });
  }

  fetchScore(): Promise<bigint> {
    // TODO - Will fetch the current score from server

    return new Promise((resolve, reject): void => {
      const score: bigint = 0n;

      setTimeout((): void => resolve(score), 1000);
    });
  }

  fetchPlayerData(): Promise<[LayerData[], bigint]> {
    return Promise.all([this.fetchLayersData(), this.fetchScore()]);
  }

  updateScore(): void {
    this.#scoreInfo.setText(formatBigNumber(this.#score));

    this.events.emit('score_change', this.#score);
  }

  addScore(amount: bigint): void {
    // TODO - Notify server? Server will calculate automaticaly?
    const newScore: bigint = this.#score + amount;

    this.#score = newScore >= 0n ? newScore : 0n;

    this.updateScore();
  }

  updateLayers(): void {
    for (let i = 0; i < this.#layersData.length; ++i) {
      const layerData: LayerData = this.#layersData[i];
      const layer: Layer = new Layer(
        this,
        0,
        i * 160,
        layerData.price,
        layerData.productionTime,
        layerData.minerFrame,
        layerData.coinFrame,
        layerData.status,
        layerData.level,
        layerData.upgradeData,
      )
        .once('purchase', (purchasedLayer: Layer): void => {
          const price: bigint = purchasedLayer.getPrice();

          if (this.#score < price) {
            return;
          }

          purchasedLayer.setStatus(LayerStatus.Active);

          this.addScore(-price);

          // Update pipes
          (this.#pipesContainer.list[i] as Phaser.GameObjects.Sprite).setVisible(true);

          if (i > 0) {
            (this.#pipesContainer.list[i - 1] as Phaser.GameObjects.Sprite).setFrame(2);
          }

          // Show next layer
          const nextLayerIndex: number = i + 1;

          if (nextLayerIndex >= this.#layersContainer.list.length) {
            return;
          }

          const nextLayer: Layer = this.#layersContainer.list[nextLayerIndex] as Layer;
          const nextLayerPrice: bigint = nextLayer.getPrice();
          const nextLayerStatus: LayerStatus =
            this.#score >= nextLayerPrice ? LayerStatus.CanPurchase : LayerStatus.CantPurchase;

          nextLayer.setStatus(nextLayerStatus);
        })
        .on('produce', (produceLayer: Layer, producedCoin: Coin): void => {
          producedCoin
            .once('despawn', (despawnedCoin: Coin): void => {
              this.addScore(despawnedCoin.getValue());

              this.#coinsContainer.remove(despawnedCoin);
            })
            .once('explode', (explodedCoin: Coin): void => {
              // TODO - Shatter it into pieces

              this.addScore(explodedCoin.getValue());

              this.#coinsContainer.remove(explodedCoin);

              const currencyQuantity: number = 10;
              const angleStep: number = (2 * Math.PI) / currencyQuantity;

              for (let currencyIndex = 0; currencyIndex < currencyQuantity; ++currencyIndex) {
                const currency: Phaser.GameObjects.Image = new Phaser.GameObjects.Image(
                  this,
                  explodedCoin.x,
                  explodedCoin.y,
                  'mine_currency',
                  0,
                ).setScale(0.75);

                const radius: number = 80 + 20 * Phaser.Math.FloatBetween(0, 1);
                const angle: number = angleStep * Phaser.Math.FloatBetween(0, 1) + currencyIndex * angleStep;

                this.tweens.add({
                  targets: currency,
                  x: explodedCoin.x + radius * Math.cos(angle),
                  y: explodedCoin.y + radius * Math.sin(angle),
                  ease: Phaser.Math.Easing.Cubic.Out,
                  duration: 250,
                  onComplete: (): void => {
                    this.tweens.add({
                      targets: currency,
                      x: (this.#bank.x - this.#effectsContainer.x - this.#bank.displayWidth + 8) / this.#bank.scaleX,
                      y:
                        (this.#bank.y - this.#effectsContainer.y - this.#bank.displayHeight * 0.25 + 4) /
                        this.#bank.scaleY,
                      ease: Phaser.Math.Easing.Cubic.Out,
                      duration: 750,
                      onComplete: (): void => {
                        this.#effectsContainer.remove(currency);

                        currency.destroy();
                      },
                    });
                  },
                });

                this.#effectsContainer.add(currency);
              }

              const label: Label = new Label(
                this,
                explodedCoin.x,
                explodedCoin.y - 32,
                `${formatBigNumber(explodedCoin.getValue())}`,
                '24px',
                '#ffffff',
                '#000000',
                2,
                'mine_currency',
                0,
                1,
                4,
              );

              this.#effectsContainer.add(label);

              this.tweens.add({
                targets: label,
                y: label.y - 50,
                alpha: 0,
                ease: Phaser.Math.Easing.Linear,
                duration: 1000,
                onComplete: (): void => {
                  this.#effectsContainer.remove(label);

                  label.destroy();
                },
              });
            });

          this.#coinsContainer.add(producedCoin);
        })
        .on('upgrade', (upgradedLayer: Layer): void => {
          const upgradeCost: bigint = upgradedLayer.getUpgradeCost();

          if (this.#score < upgradeCost) {
            return;
          }

          upgradedLayer.setLevel(upgradedLayer.getLevel() + 1);

          this.addScore(-upgradeCost);
        });

      this.#layersContainer.add(layer);

      const pipe: Phaser.GameObjects.Image = new Phaser.GameObjects.Image(this, 10 + 28, 84 + 160 * i, 'mine_pipes')
        .setOrigin(0, 0)
        .setFrame(1)
        .setVisible(layerData.status === LayerStatus.Active);

      this.#pipesContainer.add(pipe);

      if (i > 0 && layerData.status === LayerStatus.Active) {
        (this.#pipesContainer.list[i - 1] as Phaser.GameObjects.Sprite).setFrame(2);
      }
    }

    // Add the fixed pipe last, so the layers' indexes matches the layer indexes in this.#layersContainer.list
    const fixedPipe: Phaser.GameObjects.Image = new Phaser.GameObjects.Image(this, 10 + 28, 0, 'mine_pipes').setOrigin(
      0,
      0,
    );

    this.#pipesContainer.add(fixedPipe);
  }
}

export default Mine;
