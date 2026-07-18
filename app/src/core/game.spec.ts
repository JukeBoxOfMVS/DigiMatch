import { describe, expect, it } from 'vitest';

import { FIELD_WIDTH } from './board';
import {
  canRefill,
  createGame,
  endDeadEnd,
  isDeadEnd,
  makeMove,
  refill,
  remainingCanPair,
  settle,
} from './game';
import { hasMoves } from './moves';
import { defaultRules } from './types';
import type { GameState, RulesConfig } from './types';

/** Тестовое состояние (см. moves.spec.ts). */
function state(rows: string[], mask: string[] = [], rules: Partial<RulesConfig> = {}): GameState {
  const digits = rows.join('');
  const crossed = mask.join('');
  return {
    cells: [...digits].map((ch, k) => ({ digit: Number(ch), crossed: crossed[k] === 'x' })),
    width: FIELD_WIDTH,
    refillsUsed: 0,
    moves: 0,
    status: 'playing',
    rules: { ...defaultRules(), ...rules },
  };
}

describe('createGame: новая партия', () => {
  it('создаёт классическое поле из 27 клеток со значениями правил по умолчанию', () => {
    const g = createGame();
    expect(g.cells).toHaveLength(27);
    expect(g.status).toBe('playing');
    expect(g.moves).toBe(0);
    expect(g.refillsUsed).toBe(0);
    expect(g.rules).toEqual(defaultRules());
  });

  it('принимает частичную настройку правил (BR-OPT)', () => {
    const g = createGame({ refillMode: 'manual', refillLimit: 3 });
    expect(g.rules.refillMode).toBe('manual');
    expect(g.rules.refillLimit).toBe(3);
    expect(g.rules.diagonalAdjacency).toBe(false);
  });
});

describe('makeMove: ход', () => {
  it('вычёркивает пару и увеличивает счётчик ходов (ST-3)', () => {
    const g = createGame();
    // клетки 0 и 9: обе «1», соседи по вертикали
    const next = makeMove(g, 0, 9);
    expect(next.cells[0]?.crossed).toBe(true);
    expect(next.cells[9]?.crossed).toBe(true);
    expect(next.moves).toBe(1);
    expect(next.status).toBe('playing');
  });

  it('не мутирует исходное состояние', () => {
    const g = createGame();
    makeMove(g, 0, 9);
    expect(g.cells[0]?.crossed).toBe(false);
    expect(g.moves).toBe(0);
  });

  it('бросает ошибку на недопустимом ходе', () => {
    const g = createGame();
    expect(() => makeMove(g, 0, 1)).toThrow(); // 1 и 2 — не пара
  });

  it('BR-5: партия решена, когда вычеркнуты все цифры', () => {
    const s = state(['11']);
    const next = makeMove(s, 0, 1);
    expect(next.status).toBe('solved');
  });

  it('BR-OPT-3 (авто): дописывание срабатывает после хода, когда ходов не осталось', () => {
    const s = state(['44252']);
    const next = makeMove(s, 0, 1); // остаются 2, 5, 2 — ходов нет, но пара «2,2» возможна
    expect(next.refillsUsed).toBe(1);
    expect(next.cells).toHaveLength(8);
    expect(hasMoves(next)).toBe(true);
    expect(next.status).toBe('playing');
  });
});

describe('BR-OPT-4 и BR-6/BR-7: лимит дописываний и исход', () => {
  it('canRefill: без лимита дописывание доступно всегда', () => {
    expect(canRefill(state(['23']))).toBe(true);
  });

  it('canRefill: лимит исчерпан — дописывание недоступно', () => {
    const s = { ...state(['23'], [], { refillLimit: 2 }), refillsUsed: 2 };
    expect(canRefill(s)).toBe(false);
  });

  it('refill: дописывает и увеличивает счётчик', () => {
    const s = state(['23'], [], { refillMode: 'manual' });
    const next = refill(s);
    expect(next.refillsUsed).toBe(1);
    expect(next.cells).toHaveLength(4);
  });

  it('refill: бросает ошибку при исчерпанном лимите', () => {
    const s = { ...state(['23'], [], { refillMode: 'manual', refillLimit: 1 }), refillsUsed: 1 };
    expect(() => refill(s)).toThrow();
  });

  it('BR-7: лимит исчерпан и ходов нет — партия «не решена»', () => {
    const s = { ...state(['23'], [], { refillLimit: 1 }), refillsUsed: 1 };
    expect(settle(s).status).toBe('unsolved');
  });

  it('BR-6: без лимита проигрыша нет — партия продолжается', () => {
    const s = state(['23'], [], { refillMode: 'manual' });
    expect(settle(s).status).toBe('playing');
  });
});

describe('settle: автодописывание и вырожденный тупик (BR-9)', () => {
  it('в авто-режиме дописывает, пока не появится ход', () => {
    const s = state(['252']); // пары «2,2» мешает невычеркнутая «5»
    const next = settle(s);
    expect(next.refillsUsed).toBe(1);
    expect(hasMoves(next)).toBe(true);
  });

  it('в ручном режиме автодописывания нет', () => {
    const s = state(['252'], [], { refillMode: 'manual' });
    const next = settle(s);
    expect(next.refillsUsed).toBe(0);
    expect(hasMoves(next)).toBe(false);
    expect(next.status).toBe('playing');
  });

  it('remainingCanPair: различает решаемый остаток и тупик', () => {
    expect(remainingCanPair(state(['252']))).toBe(true);
    expect(remainingCanPair(state(['23']))).toBe(false);
  });

  it('тупик: цифры в принципе не образуют пару — бесконечного автодописывания нет', () => {
    const s = state(['23']); // 2 и 3: не равны, сумма не 10 — дописывание бессмысленно
    const next = settle(s);
    expect(next.refillsUsed).toBe(0);
    expect(next.status).toBe('playing'); // завершение — по согласию игрока (BR-9)
  });

  it('isDeadEnd: распознаёт тупик и не срабатывает при наличии ходов или пар', () => {
    expect(isDeadEnd(state(['23']))).toBe(true);
    expect(isDeadEnd(state(['252']))).toBe(false); // пара «2,2» возможна
    expect(isDeadEnd(state(['191']))).toBe(false); // есть ход
  });

  it('endDeadEnd: по согласию игрока партия завершается со статусом «не решена»', () => {
    const next = endDeadEnd(state(['23']));
    expect(next.status).toBe('unsolved');
  });

  it('endDeadEnd: вне тупика бросает ошибку', () => {
    expect(() => endDeadEnd(state(['191']))).toThrow();
  });

  // Регрессия: баг найден заказчиком при ручной проверке (сессия 6).
  // Остаток «2 5 2 5»: пары в принципе возможны (2,2 и 5,5), но ни одно
  // дописывание не создаст соседства — поле не должно расти.
  it('тупик второго рода: пары возможны, но недостижимы — поле не растёт', () => {
    const s = state(['2525']);
    const next = settle(s);
    expect(next.refillsUsed).toBe(0);
    expect(next.cells).toHaveLength(4);
    expect(isDeadEnd(next)).toBe(true);
  });
});

describe('сквозной сценарий: классическая партия', () => {
  it('после хода 9+1 на стыке строк партия продолжается', () => {
    const g = createGame();
    const next = makeMove(g, 8, 9); // «9» (конец 1-й строки) и «1» (начало 2-й)
    expect(next.moves).toBe(1);
    expect(next.status).toBe('playing');
    expect(hasMoves(next)).toBe(true);
  });
});
