import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';

import { createGame, makeMove } from '@/core';
import { saveGame } from '@/storage/persist';
import { useGameStore } from '@/stores/game';
import { useSettingsStore } from '@/stores/settings';

describe('game store: выбор пары кликами (US-002)', () => {
  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());
  });

  it('первый клик выбирает клетку, второй по допустимой паре совершает ход', () => {
    const store = useGameStore();
    store.tapCell(0); // «1»
    expect(store.selected).toBe(0);
    store.tapCell(9); // «1» — сосед по вертикали
    expect(store.selected).toBeNull();
    expect(store.cells[0]?.crossed).toBe(true);
    expect(store.cells[9]?.crossed).toBe(true);
    expect(store.game.moves).toBe(1);
  });

  it('повторный клик по выбранной клетке снимает выбор', () => {
    const store = useGameStore();
    store.tapCell(0);
    store.tapCell(0);
    expect(store.selected).toBeNull();
    expect(store.game.moves).toBe(0);
  });

  it('недопустимая пара: ход не совершается, выбор переносится', () => {
    const store = useGameStore();
    store.tapCell(0); // «1»
    store.tapCell(1); // «2» — не пара
    expect(store.game.moves).toBe(0);
    expect(store.cells[0]?.crossed).toBe(false);
    expect(store.selected).toBe(1);
  });

  it('клик по вычеркнутой клетке игнорируется', () => {
    const store = useGameStore();
    store.tapCell(0);
    store.tapCell(9);
    store.tapCell(0); // уже вычеркнута
    expect(store.selected).toBeNull();
  });

  it('newGame сбрасывает партию и выбор (US-001)', () => {
    const store = useGameStore();
    store.tapCell(0);
    store.tapCell(9);
    store.newGame();
    expect(store.game.moves).toBe(0);
    expect(store.cells.every((c) => !c.crossed)).toBe(true);
    expect(store.selected).toBeNull();
  });
});

describe('game store: хранение и настройки (US-001, US-005, этап 3)', () => {
  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());
  });

  it('незавершённая партия восстанавливается при старте (US-001, критерий 4)', () => {
    saveGame(makeMove(createGame(), 0, 9));
    const store = useGameStore();
    expect(store.game.moves).toBe(1);
    expect(store.cells[0]?.crossed).toBe(true);
  });

  it('ход сохраняет партию в localStorage', () => {
    const store = useGameStore();
    store.tapCell(0);
    store.tapCell(9);
    setActivePinia(createPinia()); // «перезагрузка»
    expect(useGameStore().game.moves).toBe(1);
  });

  it('newGame применяет правила активного профиля (US-005)', () => {
    useSettingsStore().updateRules({ diagonalAdjacency: true, refillMode: 'manual' });
    const store = useGameStore();
    store.newGame();
    expect(store.game.rules.diagonalAdjacency).toBe(true);
    expect(store.game.rules.refillMode).toBe('manual');
  });

  it('manualRefill дописывает в ручном режиме (US-003)', () => {
    useSettingsStore().updateRules({ refillMode: 'manual' });
    const store = useGameStore();
    store.newGame();
    store.manualRefill();
    expect(store.game.refillsUsed).toBe(1);
    expect(store.cells).toHaveLength(54);
  });

  it('rulesLocked: правила блокируются после первого хода (BR-8)', () => {
    const store = useGameStore();
    expect(store.rulesLocked).toBe(false);
    store.tapCell(0);
    store.tapCell(9);
    expect(store.rulesLocked).toBe(true);
  });

  it('syncRules пересоздаёт не начатую партию с новыми правилами (US-005)', () => {
    const store = useGameStore();
    useSettingsStore().updateRules({ diagonalAdjacency: true });
    store.syncRules();
    expect(store.game.rules.diagonalAdjacency).toBe(true);
    // после первого хода syncRules партию не трогает (BR-8)
    store.tapCell(0);
    store.tapCell(9);
    useSettingsStore().updateRules({ diagonalAdjacency: false });
    store.syncRules();
    expect(store.game.rules.diagonalAdjacency).toBe(true);
    expect(store.game.moves).toBe(1);
  });
});
