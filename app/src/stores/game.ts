import { defineStore } from 'pinia';

import {
  createGame,
  endDeadEnd,
  isDeadEnd,
  isValidMove,
  makeMove,
  type GameState,
  type RulesConfig,
} from '@/core';

interface GameStoreState {
  game: GameState;
  /** Индекс выбранной первой клетки пары либо null (US-002). */
  selected: number | null;
}

/**
 * Стор партии — тонкая обёртка над игровым ядром (ADR-0006):
 * вся логика правил остаётся в src/core.
 */
export const useGameStore = defineStore('game', {
  state: (): GameStoreState => ({
    game: createGame(),
    selected: null,
  }),

  getters: {
    cells: (s) => s.game.cells,
    width: (s) => s.game.width,
    status: (s) => s.game.status,
    isFinished: (s) => s.game.status !== 'playing',
    /** BR-9: вырожденный тупик. */
    deadEnd: (s) => isDeadEnd(s.game),
  },

  actions: {
    /** Новая партия (US-001); правила по умолчанию — классические. */
    newGame(rules?: Partial<RulesConfig>) {
      this.game = createGame(rules);
      this.selected = null;
    },

    /** Клик по клетке: первый выбирает, второй совершает ход (US-002). */
    tapCell(index: number) {
      if (this.game.status !== 'playing') return;
      const cell = this.game.cells[index];
      if (!cell || cell.crossed) return;

      if (this.selected === null) {
        this.selected = index;
        return;
      }
      if (this.selected === index) {
        // повторный клик по выбранной клетке снимает выбор (US-002, критерий 3)
        this.selected = null;
        return;
      }
      if (isValidMove(this.game, this.selected, index)) {
        this.game = makeMove(this.game, this.selected, index);
        this.selected = null;
      } else {
        // недопустимая пара: ход не совершается (US-002, критерий 2),
        // выбор переносится на новую клетку
        this.selected = index;
      }
    },

    /** BR-9: игрок согласился завершить партию в вырожденном тупике. */
    acceptDeadEnd() {
      this.game = endDeadEnd(this.game);
      this.selected = null;
    },
  },
});
