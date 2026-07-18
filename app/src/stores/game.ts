import { defineStore } from 'pinia';

import {
  canRefill,
  createGame,
  endDeadEnd,
  isDeadEnd,
  isValidMove,
  makeMove,
  refill,
  type GameState,
  type RulesConfig,
} from '@/core';
import { clearGame, loadGame, loadRules, saveGame } from '@/storage/persist';
import { useSettingsStore } from '@/stores/settings';

interface GameStoreState {
  game: GameState;
  /** Индекс выбранной первой клетки пары либо null (US-002). */
  selected: number | null;
}

/**
 * Стор партии — тонкая обёртка над игровым ядром (ADR-0006):
 * вся логика правил остаётся в src/core. Незавершённая партия
 * восстанавливается из localStorage (US-001, ADR-0007).
 */
export const useGameStore = defineStore('game', {
  state: (): GameStoreState => ({
    game: loadGame() ?? createGame(loadRules() ?? {}),
    selected: null,
  }),

  getters: {
    cells: (s) => s.game.cells,
    width: (s) => s.game.width,
    status: (s) => s.game.status,
    isFinished: (s) => s.game.status !== 'playing',
    /** BR-9: вырожденный тупик. */
    deadEnd: (s) => isDeadEnd(s.game),
    /** Доступно ли дописывание (BR-OPT-4). */
    refillAvailable: (s) => canRefill(s.game),
    /**
     * BR-8: настройки правил заблокированы, пока партия «идёт».
     * Трактовка: партия идёт после первого хода; до него смена правил
     * безвредна — партия просто пересоздаётся с новыми правилами.
     */
    rulesLocked: (s) => s.game.status === 'playing' && s.game.moves > 0,
  },

  actions: {
    /** Новая партия (US-001) по правилам активного профиля (US-005). */
    newGame(rules?: Partial<RulesConfig>) {
      const settings = useSettingsStore();
      this.game = createGame(rules ?? settings.rules);
      this.selected = null;
      this.persist();
    },

    /** Применить изменённые настройки к ещё не начатой партии (US-005). */
    syncRules() {
      if (!this.rulesLocked && this.game.status === 'playing') {
        this.newGame();
      }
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
        this.persist();
      } else {
        // недопустимая пара: ход не совершается (US-002, критерий 2),
        // выбор переносится на новую клетку
        this.selected = index;
      }
    },

    /** Дописывание по кнопке в ручном режиме (BR-OPT-3, US-003). */
    manualRefill() {
      if (!this.refillAvailable) return;
      this.game = refill(this.game);
      this.persist();
    },

    /** BR-9: игрок согласился завершить партию в вырожденном тупике. */
    acceptDeadEnd() {
      this.game = endDeadEnd(this.game);
      this.selected = null;
      this.persist();
    },

    /** Сохранение: незавершённая партия хранится, завершённая — удаляется. */
    persist() {
      if (this.game.status === 'playing') {
        saveGame(this.game);
      } else {
        clearGame();
      }
    },
  },
});
