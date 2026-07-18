import { describe, expect, it } from 'vitest';

import { createGame, findMove, hasMoves, makeMove } from '../../src/core';

describe('сквозной розыгрыш партии', () => {
  it('жадная игра с лимитом дописываний всегда приходит к исходу BR-5 или BR-7', () => {
    let g = createGame({ refillLimit: 2 });
    let guard = 1000;
    while (g.status === 'playing' && guard-- > 0) {
      const move = findMove(g);
      expect(move).not.toBeNull(); // в статусе playing ход обязан существовать
      const [i, j] = move!;
      g = makeMove(g, i, j);
    }
    expect(guard).toBeGreaterThan(0);
    expect(['solved', 'unsolved']).toContain(g.status);
    if (g.status === 'solved') {
      expect(g.cells.every((c) => c.crossed)).toBe(true); // BR-5
    } else {
      expect(hasMoves(g)).toBe(false); // BR-7
      expect(g.refillsUsed).toBe(2);
    }
    expect(g.moves).toBeGreaterThan(0); // ST-3
  });
});
