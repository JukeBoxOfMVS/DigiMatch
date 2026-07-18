import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';

import { useGameStore } from '@/stores/game';

describe('game store: выбор пары кликами (US-002)', () => {
  beforeEach(() => {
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
