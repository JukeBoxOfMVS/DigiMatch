// Типы игрового ядра. ID правил (BR, BR-OPT, ST) — docs/02-requirements/business-rules.md.

/** Клетка поля: цифра и признак «вычеркнута». */
export interface Cell {
  digit: number;
  crossed: boolean;
}

/** BR-OPT-3: режим дописывания. */
export type RefillMode = 'auto' | 'manual';

/** Настраиваемые параметры правил (BR-OPT-1…4) — профиль правил задаёт сложность. */
export interface RulesConfig {
  /** BR-OPT-1: начальная раскладка (в MVP — только классическая «1–19»). */
  layout: 'classic-1-19';
  /** BR-OPT-2: диагональное соседство при вычёркивании. */
  diagonalAdjacency: boolean;
  /** BR-OPT-3: режим дописывания. */
  refillMode: RefillMode;
  /** BR-OPT-4: лимит дописываний; null — без лимита. */
  refillLimit: number | null;
}

/** Исход партии: BR-5 «решена», BR-7 «не решена» (термины — до закрытия OQ-5). */
export type GameStatus = 'playing' | 'solved' | 'unsolved';

/** Состояние партии. */
export interface GameState {
  cells: Cell[];
  /** Ширина строки поля (BR-1: 9). */
  width: number;
  /** Число выполненных дописываний (BR-OPT-4). */
  refillsUsed: number;
  /** Число ходов; подсчёт ведётся всегда (ST-3). */
  moves: number;
  status: GameStatus;
  rules: RulesConfig;
}

/** Значения по умолчанию — классические правила. */
export function defaultRules(): RulesConfig {
  return {
    layout: 'classic-1-19',
    diagonalAdjacency: false,
    refillMode: 'auto',
    refillLimit: null,
  };
}
