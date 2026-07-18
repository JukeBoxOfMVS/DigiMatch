import { describe, expect, it } from 'vitest';

import { FIELD_WIDTH } from './board';
import { areNeighbours, digitsCanPair, findMove, hasMoves, isValidMove } from './moves';
import { defaultRules } from './types';
import type { GameState, RulesConfig } from './types';

/**
 * Тестовое состояние: строки цифр поля и необязательная маска вычеркнутости
 * ('x' — вычеркнута, '.' — нет), строки шириной до 9 (BR-1).
 */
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

describe('BR-2: какие цифры образуют пару', () => {
  it('равные цифры — пара', () => {
    expect(digitsCanPair(3, 3)).toBe(true);
    expect(digitsCanPair(5, 5)).toBe(true);
  });

  it('цифры с суммой 10 — пара', () => {
    expect(digitsCanPair(1, 9)).toBe(true);
    expect(digitsCanPair(6, 4)).toBe(true);
  });

  it('остальные сочетания — не пара', () => {
    expect(digitsCanPair(2, 3)).toBe(false);
    expect(digitsCanPair(1, 8)).toBe(false);
  });
});

describe('BR-3: соседство', () => {
  it('соседи по горизонтали', () => {
    const s = state(['123456789']);
    expect(areNeighbours(s, 0, 1)).toBe(true);
    expect(areNeighbours(s, 0, 2)).toBe(false);
  });

  it('последняя цифра строки и первая следующей — соседи', () => {
    const s = state(['123456789', '111213141']);
    expect(areNeighbours(s, 8, 9)).toBe(true);
  });

  it('вычеркнутые цифры между парой пропускаются (горизонталь)', () => {
    const s = state(['123456789'], ['.xx......']);
    expect(areNeighbours(s, 0, 3)).toBe(true);
    expect(areNeighbours(s, 0, 4)).toBe(false); // клетка 3 не вычеркнута
  });

  it('соседи по вертикали', () => {
    const s = state(['123456789', '111213141']);
    expect(areNeighbours(s, 0, 9)).toBe(true);
    expect(areNeighbours(s, 0, 10)).toBe(false); // диагональ по умолчанию выключена
  });

  it('вычеркнутые цифры между парой пропускаются (вертикаль)', () => {
    const s = state(
      ['123456789', '111213141', '516171819'],
      ['.........', 'x........', '.........'],
    );
    expect(areNeighbours(s, 0, 18)).toBe(true);
    expect(areNeighbours(s, 1, 19)).toBe(false); // клетка 10 не вычеркнута
  });

  it('порядок аргументов не важен', () => {
    const s = state(['123456789']);
    expect(areNeighbours(s, 1, 0)).toBe(true);
  });
});

describe('BR-OPT-2: диагональное соседство', () => {
  const diag = { diagonalAdjacency: true };

  it('при включённой опции соседями становятся обе диагонали', () => {
    const s = state(['123456789', '111213141'], [], diag);
    expect(areNeighbours(s, 0, 10)).toBe(true); // вправо-вниз
    expect(areNeighbours(s, 2, 10)).toBe(true); // влево-вниз
  });

  it('вычеркнутые цифры между парой пропускаются (диагональ)', () => {
    const s = state(
      ['123456789', '111213141', '516171819'],
      ['.........', '.x.......', '.........'],
    );
    expect(areNeighbours({ ...s, rules: { ...s.rules, diagonalAdjacency: true } }, 0, 20)).toBe(
      true,
    );
  });

  it('диагональ не пересекает край поля', () => {
    const s = state(['123456789', '111213141', '516171819'], [], diag);
    // из клетки 8 (конец строки) «вправо-вниз» перескочила бы на клетку 18 — начало
    // строки через край; такое соседство недопустимо
    expect(areNeighbours(s, 8, 18)).toBe(false);
  });
});

describe('isValidMove: допустимость хода', () => {
  it('ход допустим для соседней пары по BR-2', () => {
    const s = state(['191']);
    expect(isValidMove(s, 0, 1)).toBe(true); // 1 + 9 = 10
  });

  it('ход недопустим: цифры не образуют пару', () => {
    const s = state(['123']);
    expect(isValidMove(s, 0, 1)).toBe(false);
  });

  it('ход недопустим: клетка уже вычеркнута', () => {
    const s = state(['191'], ['x..']);
    expect(isValidMove(s, 0, 1)).toBe(false);
  });

  it('ход недопустим в завершённой партии', () => {
    const s = { ...state(['191']), status: 'solved' as const };
    expect(isValidMove(s, 0, 1)).toBe(false);
  });
});

describe('findMove: поиск доступной пары (HNT-1)', () => {
  it('находит допустимый ход', () => {
    const s = state(['123456789', '111213141']);
    const move = findMove(s);
    expect(move).not.toBeNull();
    const [i, j] = move!;
    expect(isValidMove(s, i, j)).toBe(true);
  });

  it('возвращает null, когда ходов нет', () => {
    const s = state(['23']);
    expect(findMove(s)).toBeNull();
    expect(hasMoves(s)).toBe(false);
  });
});
