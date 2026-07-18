// Персистентность в localStorage (ADR-0007): настройки правил и незавершённая
// партия (US-001, решение OQ-10). JSON с версией схемы: при несовпадении или
// повреждении данные отбрасываются.

import type { Cell, GameState, RulesConfig } from '@/core';

const VERSION = 1;
const SETTINGS_KEY = 'digimatch:settings';
const GAME_KEY = 'digimatch:game';

interface Stored<T> {
  version: number;
  data: T;
}

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Stored<T> | null;
    if (!parsed || parsed.version !== VERSION) return null;
    return parsed.data ?? null;
  } catch {
    return null;
  }
}

function write(key: string, data: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify({ version: VERSION, data }));
  } catch {
    // хранилище недоступно (приватный режим и т.п.) — работаем без сохранения
  }
}

export function saveRules(rules: RulesConfig): void {
  write(SETTINGS_KEY, rules);
}

export function loadRules(): RulesConfig | null {
  const data = read<RulesConfig>(SETTINGS_KEY);
  return isRules(data) ? data : null;
}

/** Сохранить незавершённую партию (US-001: восстановление после перезагрузки). */
export function saveGame(state: GameState): void {
  write(GAME_KEY, state);
}

export function clearGame(): void {
  try {
    localStorage.removeItem(GAME_KEY);
  } catch {
    // хранилище недоступно — нечего удалять
  }
}

export function loadGame(): GameState | null {
  const data = read<GameState>(GAME_KEY);
  return isGameState(data) ? data : null;
}

function isRules(v: unknown): v is RulesConfig {
  if (!v || typeof v !== 'object') return false;
  const r = v as Record<string, unknown>;
  return (
    r.layout === 'classic-1-19' &&
    typeof r.diagonalAdjacency === 'boolean' &&
    (r.refillMode === 'auto' || r.refillMode === 'manual') &&
    (r.refillLimit === null || typeof r.refillLimit === 'number')
  );
}

function isGameState(v: unknown): v is GameState {
  if (!v || typeof v !== 'object') return false;
  const s = v as Record<string, unknown>;
  const isCell = (c: unknown): c is Cell =>
    !!c && typeof (c as Cell).digit === 'number' && typeof (c as Cell).crossed === 'boolean';
  return (
    Array.isArray(s.cells) &&
    s.cells.every(isCell) &&
    typeof s.width === 'number' &&
    typeof s.refillsUsed === 'number' &&
    typeof s.moves === 'number' &&
    (s.status === 'playing' || s.status === 'solved' || s.status === 'unsolved') &&
    isRules(s.rules)
  );
}
