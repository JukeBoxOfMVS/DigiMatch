import { describe, expect, it } from 'vitest';

describe('тестовая инфраструктура', () => {
  it('запускает юнит-тесты (пара в сумме даёт 10 — BR-2)', () => {
    expect(1 + 9).toBe(10);
  });
});
