import * as Phaser from 'phaser';

import { Game } from '../game';
import Button from './button';
import InfoFrame from './info_frame';
import { Coin, CoinEffect, CoinMovement, CoinTransition } from './coin';
import Label from './label';
import { bigIntMultiplicationByFloat, formatBigNumber } from '../../utils';

export enum LayerStatus {
  NotAvailable = 0,
  CantPurchase,
  CanPurchase,
  Active,
}

export type LayerUpgradeData = {
  baseCoinValue: bigint;
  baseCoinSpeed: number;
  coinValueMultiplier: number;
  coinSpeedMultiplier: number;
  upgradeCostFixedMultiplier: number;
  upgradeCostVariableMultiplier: number;
};

export type LayerData = {
  status: LayerStatus;
  price: bigint;
  productionTime: number;
  minerFrame: number;
  coinFrame: number;
  level: number;
  upgradeData: LayerUpgradeData;
};

export class Layer extends Phaser.GameObjects.Container {
  #background: Phaser.GameObjects.Image;
  #coinInfo: InfoFrame | null = null;
  #levelInfo: InfoFrame | null = null;
  #miner: Phaser.GameObjects.Image | null = null;
  #purchaseButton: Button | null = null;
  #productionProgressBarBackground: Phaser.GameObjects.Rectangle | null = null;
  #productionProgressBar: Phaser.GameObjects.Rectangle | null = null;
  #upgradeButton: Button | null = null;
  #upgradeLabel: Label | null = null;

  #price: bigint;
  #productionTime: number;
  #minerFrame: number;
  #coinFrame: number;
  #coinValue: bigint;
  #coinSpeed: number;
  #upgradeCost: bigint;
  #status: LayerStatus;
  #level: number;
  #upgradeData: LayerUpgradeData;

  #productionTimer: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    price: bigint,
    productionTime: number,
    minerFrame: number,
    coinFrame: number,
    status: LayerStatus,
    level: number,
    upgradeData: LayerUpgradeData,
  ) {
    super(scene, x, y);

    this.scene.events.on('score_change', this.#onScoreChange, this);

    // Set price
    this.#price = price;

    // Set production time
    this.#productionTime = productionTime;

    // Set miner frame
    this.#minerFrame = minerFrame;

    // Set coin frame
    this.#coinFrame = coinFrame;

    // Set upgrade data
    this.#upgradeData = upgradeData;

    // Add background
    this.#background = new Phaser.GameObjects.Image(scene, Game.size.width - 640 - 10, 0, 'mine_layer').setOrigin(0, 0);

    this.add(this.#background);

    // Set level and status
    this.setLevel(level).setStatus(status);
  }

  override destroy(): void {
    this.scene.events.off('score_change', this.#onScoreChange);

    super.destroy();
  }

  #onScoreChange(score: bigint): void {
    if (this.#status === LayerStatus.CantPurchase && score >= this.#price) {
      this.setStatus(LayerStatus.CanPurchase);
    } else if (this.#status === LayerStatus.CanPurchase && score < this.#price) {
      this.setStatus(LayerStatus.CantPurchase);
    } else if (this.#status === LayerStatus.Active && this.#upgradeButton !== null) {
      const upgradeButtonEnabled: boolean = this.#upgradeButton.getEnabled();

      if (upgradeButtonEnabled === false && score >= this.#upgradeCost) {
        this.#upgradeButton.setEnabled(true);
      } else if (upgradeButtonEnabled === true && score < this.#upgradeCost) {
        this.#upgradeButton.setEnabled(false);
      }
    }
  }

  getPrice(): bigint {
    return this.#price;
  }

  getUpgradeCost(): bigint {
    return this.#upgradeCost;
  }

  getCoinFrame(): number {
    return this.#coinFrame;
  }

  getCoinValue(): bigint {
    return this.#coinValue;
  }

  getCoinSpeed(): number {
    return this.#coinSpeed;
  }

  getStatus(): LayerStatus {
    return this.#status;
  }

  setStatus(status: LayerStatus): Layer {
    // If trying to set the same state, nothing to do
    if (status === this.#status) {
      return this;
    }

    this.#status = status;

    this.setVisible(status !== LayerStatus.NotAvailable);

    // If not available, nothing else to do
    if (status === LayerStatus.NotAvailable) {
      return this;
    }

    // If active
    if (status === LayerStatus.Active) {
      // Remove the purchase button
      if (this.#purchaseButton !== null) {
        this.remove(this.#purchaseButton);

        this.#purchaseButton.destroy();

        this.#purchaseButton = null;
      }

      // Add the miner
      if (this.#miner === null) {
        this.#miner = new Phaser.GameObjects.Image(
          this.scene,
          Game.size.width - 50 - 32 - 10,
          125,
          'mine_miners',
          this.#minerFrame,
        ).setOrigin(0.5, 1);

        this.add(this.#miner);
      }

      // Add the coin info
      if (this.#coinInfo === null) {
        this.#coinInfo = new InfoFrame(
          this.scene,
          this.#miner.x - 175,
          40,
          190,
          36,
          `1/coin`,
          '12px',
          '#ffffff',
          '#000000',
          2,
          'mine_currency',
          0,
          0.75,
          4,
        );

        this.add(this.#coinInfo);
      }

      // Add the level info
      if (this.#levelInfo === null) {
        this.#levelInfo = new InfoFrame(
          this.scene,
          this.#miner.x - 160 - 175,
          40,
          120,
          36,
          `Lvl 1`,
          '12px',
          '#ffffff',
          '#000000',
          2,
        );

        this.add(this.#levelInfo);
      }

      // Add the production progress bar background
      if (this.#productionProgressBarBackground === null) {
        this.#productionProgressBarBackground = new Phaser.GameObjects.Rectangle(
          this.scene,
          Game.size.width - 50 - 50 - 32 - 10,
          129,
          100,
          4,
          0x000000,
        ).setOrigin(0, 0.5);

        this.add(this.#productionProgressBarBackground);
      }

      // Add the production progress bar
      if (this.#productionProgressBar === null) {
        this.#productionProgressBar = new Phaser.GameObjects.Rectangle(
          this.scene,
          Game.size.width - 50 - 50 - 32 - 10,
          129,
          100,
          4,
          0x6bffae,
        ).setOrigin(0, 0.5);

        this.add(this.#productionProgressBar);
      }

      // Add the upgrade button
      if (this.#upgradeButton === null) {
        this.#upgradeButton = new Button(
          this.scene,
          Game.size.width - 50 - 32 - 10,
          149,
          100,
          24,
          'mine_button',
          '10a',
          '10px',
          '#ffffff',
          '#000000',
          2,
          'mine_currency',
          0,
          1,
          0.6,
          4,
        ).on('click', (): void => {
          this.emit('upgrade', this);
        });

        this.add(this.#upgradeButton);
      }

      // Add the upgrade text
      if (this.#upgradeLabel === null) {
        this.#upgradeLabel = new Label(
          this.scene,
          Game.size.width - 50 - 32 - 10,
          135,
          'Upgrade',
          '8px',
          '#ffffff',
          '#000000',
          2,
        );

        this.add(this.#upgradeLabel);
      }

      // Update UI
      this.#updateCoinInfo().#updateUpgradeInfo();

      // Reset the production timer
      this.#productionTimer = 0;

      return this;
    }

    // If not purchased, remove everything else and add purchase button
    if (this.#coinInfo !== null) {
      this.remove(this.#coinInfo);

      this.#coinInfo.destroy();

      this.#coinInfo = null;
    }

    if (this.#levelInfo !== null) {
      this.remove(this.#levelInfo);

      this.#levelInfo.destroy();

      this.#levelInfo = null;
    }

    if (this.#miner !== null) {
      this.remove(this.#miner);

      this.#miner.destroy();

      this.#miner = null;
    }

    if (this.#productionProgressBarBackground !== null) {
      this.remove(this.#productionProgressBarBackground);

      this.#productionProgressBarBackground.destroy();

      this.#productionProgressBarBackground = null;
    }

    if (this.#productionProgressBar !== null) {
      this.remove(this.#productionProgressBar);

      this.#productionProgressBar.destroy();

      this.#productionProgressBar = null;
    }

    if (this.#upgradeButton !== null) {
      this.remove(this.#upgradeButton);

      this.#upgradeButton.destroy();

      this.#upgradeButton = null;
    }

    if (this.#upgradeLabel !== null) {
      this.remove(this.#upgradeLabel);

      this.#upgradeLabel.destroy();

      this.#upgradeLabel = null;
    }

    if (this.#purchaseButton === null) {
      this.#purchaseButton = new Button(
        this.scene,
        Game.size.width - 320 - 10,
        80,
        200,
        50,
        'mine_button',
        `${this.#price}`,
        '14px',
        '#ffffff',
        '#000000',
        2,
        'mine_currency',
        0,
        1,
        1,
        8,
      ).on('click', (): void => {
        this.emit('purchase', this);
      });

      this.add(this.#purchaseButton);
    }

    this.#purchaseButton.setEnabled(status === LayerStatus.CanPurchase);

    return this;
  }

  getLevel(): number {
    return this.#level;
  }

  setLevel(level: number): Layer {
    if (level < 1) {
      return this;
    }

    this.#level = Math.trunc(level);

    this.#coinValue = bigIntMultiplicationByFloat(
      this.#upgradeData.baseCoinValue,
      Math.pow(this.#upgradeData.coinValueMultiplier, this.#level - 1),
    );

    this.#coinSpeed =
      this.#upgradeData.baseCoinSpeed * Math.pow(this.#upgradeData.coinSpeedMultiplier, this.#level - 1);

    this.#upgradeCost = bigIntMultiplicationByFloat(
      this.#coinValue,
      this.#upgradeData.upgradeCostFixedMultiplier *
        (level === 1 ? 1 : 1 + this.#level * this.#upgradeData.upgradeCostVariableMultiplier),
    );

    if (this.#levelInfo !== null) {
      this.#levelInfo.setText(`Lvl ${level}`);
    }

    this.#updateCoinInfo().#updateUpgradeInfo();

    return this;
  }

  #updateCoinInfo(): Layer {
    if (this.#coinInfo !== null) {
      this.#coinInfo.setText(`${formatBigNumber(this.#coinValue)}/coin`);
    }

    return this;
  }

  #updateUpgradeInfo(): Layer {
    if (this.#upgradeButton !== null) {
      this.#upgradeButton.setText(`${formatBigNumber(this.#upgradeCost)}`);
    }

    return this;
  }

  produceCoin(): Coin {
    const coin: Coin = new Coin(this)
      .once('spawn', (spawnedCoin: Coin): void => {
        spawnedCoin.setMovement(CoinMovement.Left);
      })
      .once('switch_vertical', (rotatedCoin: Coin): void => {
        rotatedCoin.setMovement(CoinMovement.Up);
      })
      .once('switch_horizontal', (rotatedCoin: Coin): void => {
        rotatedCoin.setMovement(CoinMovement.Right);
      })
      .once('despawn', (despawnedCoin: Coin): void => {
        despawnedCoin.destroy();
      })
      .once('split', (splittedCoin: Coin): void => {
        const newCoin: Coin = this.produceCoin()
          .setValue(splittedCoin.getValue())
          .setMovement(splittedCoin.getMovement())
          .setPosition(splittedCoin.x, splittedCoin.y);

        this.emit('produce', this, newCoin);
      })
      .once('explode', (explodedCoin: Coin): void => {
        explodedCoin.destroy();
      });

    return coin;
  }

  updateTimer(time: number, delta: number): void {
    this.#productionTimer += delta / 1000;

    while (this.#productionTimer > this.#productionTime) {
      this.#productionTimer -= this.#productionTime;

      const coin: Coin = this.produceCoin().doTransition(CoinTransition.Spawn);
      const effectChance: number = Phaser.Math.FloatBetween(0, 1);

      if (effectChance < 0.05) {
        coin.setEffect(CoinEffect.Explode);
      } else if (effectChance < 0.15) {
        coin.setEffect(CoinEffect.Inflate);
      } else if (effectChance < 0.3) {
        coin.setEffect(CoinEffect.Split);
      }

      this.emit('produce', this, coin);
    }

    this.#productionProgressBar.width = (100 * this.#productionTimer) / this.#productionTime;
  }
}
