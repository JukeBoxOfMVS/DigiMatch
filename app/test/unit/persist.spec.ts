import { beforeEach, describe, expect, it } from 'vitest';

import { createGame, defaultRules, makeMove } from '@/core';
import { clearGame, loadGame, loadRules, saveGame, saveRules } from '@/storage/persist';

describe('persist: localStorage (ADR-0007)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('настройки правил сохраняются и восстанавливаются', () => {
    saveRules({ ...defaultRules(), refillLimit: 5, diagonalAdjacency: true });
    const rules = loadRules();
    expect(rules?.refillLimit).toBe(5);
    expect(rules?.diagonalAdjacency).toBe(true);
  });

  it('незавершённая партия сохраняется и восстанавливается (US-001)', () => {
    const g = makeMove(createGame(), 0, 9);
    saveGame(g);
    expect(loadGame()).toEqual(g);
  });

  it('clearGame удаляет сохранённую партию', () => {
    saveGame(createGame());
    clearGame();
    expect(loadGame()).toBeNull();
  });

  it('повреждённые данные отбрасываются', () => {
    localStorage.setItem('digimatch:game', 'не json');
    expect(loadGame()).toBeNull();
  });

  it('чужая версия схемы отбрасывается', () => {
    localStorage.setItem('digimatch:game', JSON.stringify({ version: 999, data: createGame() }));
    expect(loadGame()).toBeNull();
  });

  it('неверная структура отбрасывается', () => {
    localStorage.setItem(
      'digimatch:game',
      JSON.stringify({ version: 1, data: { cells: 'мусор' } }),
    );
    expect(loadGame()).toBeNull();
    localStorage.setItem(
      'digimatch:settings',
      JSON.stringify({ version: 1, data: { layout: 'другая' } }),
    );
    expect(loadRules()).toBeNull();
  });
});
