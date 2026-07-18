import { describe, expect, it } from 'vitest';

import { classicSequence, createCells, FIELD_WIDTH, refillCells } from './board';

describe('BR-1: начальное поле', () => {
  it('классическая раскладка совпадает с примером из бизнес-правил', () => {
    expect(classicSequence().join('')).toBe('123456789111213141516171819');
  });

  it('поле разбивается на строки фиксированной ширины 9', () => {
    const seq = classicSequence();
    expect(seq.length % FIELD_WIDTH).toBe(0);
    const rows: string[] = [];
    for (let i = 0; i < seq.length; i += FIELD_WIDTH) {
      rows.push(seq.slice(i, i + FIELD_WIDTH).join(''));
    }
    expect(rows).toEqual(['123456789', '111213141', '516171819']);
  });

  it('все клетки изначально не вычеркнуты', () => {
    const cells = createCells();
    expect(cells).toHaveLength(27);
    expect(cells.every((c) => !c.crossed)).toBe(true);
  });
});

describe('BR-4: дописывание', () => {
  it('невычеркнутые цифры добавляются в конец поля в порядке следования', () => {
    const cells = [
      { digit: 1, crossed: false },
      { digit: 2, crossed: true },
      { digit: 3, crossed: false },
    ];
    const next = refillCells(cells);
    expect(next.map((c) => c.digit)).toEqual([1, 2, 3, 1, 3]);
    expect(next.slice(3).every((c) => !c.crossed)).toBe(true);
  });

  it('не мутирует исходный массив клеток', () => {
    const cells = [
      { digit: 5, crossed: false },
      { digit: 7, crossed: true },
    ];
    refillCells(cells);
    expect(cells).toHaveLength(2);
    expect(cells[1]?.crossed).toBe(true);
  });
});
