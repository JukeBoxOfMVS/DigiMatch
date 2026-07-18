import type { GameState } from './types';

/** BR-2: пару образуют равные цифры или цифры с суммой 10. */
export function digitsCanPair(a: number, b: number): boolean {
  return a === b || a + b === 10;
}

interface Direction {
  /** Шаг по линейному индексу поля. */
  step: number;
  /** Требуемое смещение столбца на каждом шаге; null — столбец не важен. */
  colDelta: number | null;
}

/**
 * Направления соседства (BR-3, BR-OPT-2). Горизонталь — линейный порядок
 * (переход «последняя цифра строки → первая следующей» допустим, поэтому
 * столбец не проверяется); вертикаль и диагонали не пересекают край поля.
 */
function directions(state: GameState): Direction[] {
  const w = state.width;
  const dirs: Direction[] = [
    { step: 1, colDelta: null }, // горизонталь, включая стык строк
    { step: w, colDelta: 0 }, // вертикаль
  ];
  if (state.rules.diagonalAdjacency) {
    dirs.push({ step: w + 1, colDelta: 1 }); // диагональ вправо-вниз
    dirs.push({ step: w - 1, colDelta: -1 }); // диагональ влево-вниз
  }
  return dirs;
}

/**
 * Ближайшая невычеркнутая клетка после `from` вдоль направления;
 * вычеркнутые клетки пропускаются (BR-3).
 */
function nextAlong(state: GameState, from: number, dir: Direction): number | null {
  let col = from % state.width;
  for (let p = from + dir.step; p < state.cells.length; p += dir.step) {
    const c = p % state.width;
    if (dir.colDelta !== null && c !== col + dir.colDelta) return null;
    col = c;
    const cell = state.cells[p];
    if (!cell) return null;
    if (!cell.crossed) return p;
  }
  return null;
}

/** BR-3 (+ BR-OPT-2): соседство клеток i и j с учётом пропуска вычеркнутых. */
export function areNeighbours(state: GameState, i: number, j: number): boolean {
  if (i === j) return false;
  const [a, b] = i < j ? [i, j] : [j, i];
  return directions(state).some((dir) => nextAlong(state, a, dir) === b);
}

/** Допустим ли ход парой клеток i, j (BR-2 + BR-3; партия должна идти). */
export function isValidMove(state: GameState, i: number, j: number): boolean {
  if (state.status !== 'playing') return false;
  const a = state.cells[i];
  const b = state.cells[j];
  if (!a || !b || a.crossed || b.crossed) return false;
  return digitsCanPair(a.digit, b.digit) && areNeighbours(state, i, j);
}

/** Любая доступная пара (HNT-1) либо null, если допустимых ходов нет. */
export function findMove(state: GameState): [number, number] | null {
  for (let i = 0; i < state.cells.length; i++) {
    const cell = state.cells[i];
    if (!cell || cell.crossed) continue;
    for (const dir of directions(state)) {
      const j = nextAlong(state, i, dir);
      if (j !== null) {
        const other = state.cells[j];
        if (other && digitsCanPair(cell.digit, other.digit)) return [i, j];
      }
    }
  }
  return null;
}

/** Есть ли на поле хотя бы один допустимый ход. */
export function hasMoves(state: GameState): boolean {
  return findMove(state) !== null;
}
