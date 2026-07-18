import { createCells, FIELD_WIDTH, refillCells } from './board';
import { digitsCanPair, hasMoves, isValidMove } from './moves';
import { defaultRules } from './types';
import type { GameState, RulesConfig } from './types';

/**
 * Максимум пробных дописываний при проверке, способно ли дописывание создать
 * ход (BR-9). Набор горизонтальных соседств стабилизируется после первого
 * дописывания, а сочетания по вертикали/диагоналям в дописанной области
 * циклически повторяются; шести проб достаточно, чтобы перебрать все
 * возможные сочетания при любой длине остатка.
 */
const MAX_PROBE_REFILLS = 6;

/** Новая партия (BR-1); правила по умолчанию — классические. */
export function createGame(rules: Partial<RulesConfig> = {}): GameState {
  return settle({
    cells: createCells(),
    width: FIELD_WIDTH,
    refillsUsed: 0,
    moves: 0,
    status: 'playing',
    rules: { ...defaultRules(), ...rules },
  });
}

/** Разрешено ли дописывание (BR-OPT-4; только в идущей партии). */
export function canRefill(state: GameState): boolean {
  return (
    state.status === 'playing' &&
    (state.rules.refillLimit === null || state.refillsUsed < state.rules.refillLimit)
  );
}

/** Дописывание по запросу игрока (BR-4; ручной режим BR-OPT-3). */
export function refill(state: GameState): GameState {
  if (!canRefill(state)) {
    throw new Error('Дописывание недоступно: партия завершена или лимит исчерпан');
  }
  return settle(applyRefill(state));
}

/** Ход: вычеркнуть пару клеток i, j (BR-2, BR-3); увеличивает счётчик ходов (ST-3). */
export function makeMove(state: GameState, i: number, j: number): GameState {
  if (!isValidMove(state, i, j)) {
    throw new Error('Недопустимый ход');
  }
  const cells = state.cells.map((c, k) => (k === i || k === j ? { ...c, crossed: true } : c));
  return settle({ ...state, cells, moves: state.moves + 1 });
}

/**
 * Могут ли невычеркнутые цифры в принципе образовать пару по BR-2 (без учёта
 * соседства). Если нет — никакие дописывания не создадут ход (BR-9).
 */
export function remainingCanPair(state: GameState): boolean {
  const digits = state.cells.filter((c) => !c.crossed).map((c) => c.digit);
  return digits.some((d, x) => digits.some((e, y) => x !== y && digitsCanPair(d, e)));
}

/**
 * Сколько дописываний нужно, чтобы появился ход (проверка на копии
 * состояния, реальное поле не растёт); null — не поможет ни одно:
 * вырожденный тупик (BR-9). Тупик возможен в двух видах: цифры в принципе
 * не образуют пар по BR-2, либо пары возможны, но повторяющийся рисунок
 * остатка никогда не даст им соседства (например, остаток «2 5 2 5»).
 */
export function refillsUntilMove(state: GameState): number | null {
  if (!remainingCanPair(state)) return null;
  let probe = state;
  for (let k = 1; k <= MAX_PROBE_REFILLS; k++) {
    probe = { ...probe, cells: refillCells(probe.cells) };
    if (hasMoves(probe)) return k;
  }
  return null;
}

/** BR-9: вырожденный тупик — ходов нет и никакое дописывание не создаст ход. */
export function isDeadEnd(state: GameState): boolean {
  return state.status === 'playing' && !hasMoves(state) && refillsUntilMove(state) === null;
}

/** BR-9: завершение партии в вырожденном тупике по согласию игрока — статус «не решена». */
export function endDeadEnd(state: GameState): GameState {
  if (!isDeadEnd(state)) {
    throw new Error('Партия не в вырожденном тупике');
  }
  return { ...state, status: 'unsolved' };
}

/**
 * Привести состояние к устойчивому: исходы партии (BR-5, BR-7) и
 * автодописывание при отсутствии ходов (BR-OPT-3).
 */
export function settle(state: GameState): GameState {
  if (state.cells.every((c) => c.crossed)) {
    return { ...state, status: 'solved' }; // BR-5
  }
  let s = state;
  if (s.rules.refillMode === 'auto' && !hasMoves(s)) {
    // Дописываем ровно столько раз, сколько нужно для появления хода,
    // в пределах лимита (BR-OPT-4). В вырожденном тупике (BR-9) не
    // дописываем вовсе — поле не растёт впустую.
    const needed = refillsUntilMove(s);
    if (needed !== null) {
      for (let k = 0; k < needed && canRefill(s); k++) {
        s = applyRefill(s);
      }
    }
  }
  if (!hasMoves(s) && !canRefill(s)) {
    return { ...s, status: 'unsolved' }; // BR-7 (без лимита недостижимо — BR-6)
  }
  return s;
}

function applyRefill(state: GameState): GameState {
  return { ...state, cells: refillCells(state.cells), refillsUsed: state.refillsUsed + 1 };
}
