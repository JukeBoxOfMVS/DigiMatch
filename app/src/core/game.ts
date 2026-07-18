import { createCells, FIELD_WIDTH, refillCells } from './board';
import { digitsCanPair, hasMoves, isValidMove } from './moves';
import { defaultRules } from './types';
import type { GameState, RulesConfig } from './types';

/**
 * Предохранитель автодописывания: если подряд столько дописываний не дали
 * ни одного хода, дальнейшие бессмысленны (вырожденный тупик — BR-9).
 */
const MAX_AUTO_REFILLS_PER_SETTLE = 9;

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

/** BR-9: вырожденный тупик — ходов нет и невычеркнутые цифры не образуют пару по BR-2. */
export function isDeadEnd(state: GameState): boolean {
  return state.status === 'playing' && !hasMoves(state) && !remainingCanPair(state);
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
  if (s.rules.refillMode === 'auto') {
    let guard = MAX_AUTO_REFILLS_PER_SETTLE;
    while (!hasMoves(s) && canRefill(s) && remainingCanPair(s) && guard > 0) {
      s = applyRefill(s);
      guard -= 1;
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
