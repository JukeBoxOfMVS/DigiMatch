import type { Cell } from './types';

/** Ширина строки поля (BR-1). */
export const FIELD_WIDTH = 9;

/**
 * BR-1: числа 1–19, записанные цифра за цифрой без нулей (10 при такой записи
 * выпадает — см. пример поля в бизнес-правилах): 123456789 111213141 516171819.
 */
export function classicSequence(): number[] {
  const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18, 19];
  return numbers.flatMap((n) => [...String(n)].map(Number));
}

/** Начальное поле классической раскладки (BR-1). */
export function createCells(): Cell[] {
  return classicSequence().map((digit) => ({ digit, crossed: false }));
}

/** BR-4: дописывание — все невычеркнутые цифры в порядке следования в конец поля. */
export function refillCells(cells: Cell[]): Cell[] {
  const remaining = cells
    .filter((c) => !c.crossed)
    .map((c) => ({ digit: c.digit, crossed: false }));
  return [...cells, ...remaining];
}
