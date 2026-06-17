import * as Vue from 'vue';

import { GameMode, Game } from './mine/game';

type AppState = 'loading' | 'menu' | 'shooter' | 'mine';

type AppData = {
  game: Game;
  state: AppState;
};

const app: Vue.Component = {
  data(): AppData {
    return {
      game: null,
      state: 'loading',
    };
  },

  methods: {
    startGame(mode: GameMode): void {
      if (this.game !== null) {
        return;
      }

      this.game = new Game(mode);
    },

    stopGame(): void {
      if (this.game === null) {
        return;
      }

      this.game.destroy(true);

      this.game = null;
    },
  },

  created(): void {
    this.startGame(GameMode.Mine);
  },
};

Vue.createApp(app).mount('#app');
