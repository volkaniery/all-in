import {
  LAUNCH_EPOCH_DATE_KEY,
  MAX_SAVED_RUN_DAYS,
  STORAGE_MUTED_KEY,
  STORAGE_RUN_PREFIX,
} from './constants';
import type { DailyRunState } from './types';

const memoryFallback = new Map<string, string>();

function readRaw(key: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
  } catch {
    // Fallback to in-memory map in restricted environments
  }
  return memoryFallback.get(key) ?? null;
}

function writeRaw(key: string, value: string): void {
  memoryFallback.set(key, value);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Ignore quota or private-mode errors; memoryFallback keeps current session alive
  }
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKeyToUtcNoon(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return Date.UTC(y || 2026, (m || 1) - 1, d || 1, 12, 0, 0);
}

export function getEditionNumber(dateKey: string): number {
  const targetMs = parseDateKeyToUtcNoon(dateKey);
  const epochMs = parseDateKeyToUtcNoon(LAUNCH_EPOCH_DATE_KEY);
  const diffDays = Math.floor((targetMs - epochMs) / 86_400_000);
  return Math.max(1, diffDays + 1);
}

export function getMsUntilLocalMidnight(now: Date = new Date()): number {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0,
  );
  return Math.max(0, nextMidnight.getTime() - now.getTime());
}

export function formatCountdownHhMmSs(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((n) => String(n).padStart(2, '0')).join(':');
}

function isValidRunState(candidate: unknown): candidate is DailyRunState {
  if (!candidate || typeof candidate !== 'object') return false;
  const s = candidate as Partial<DailyRunState>;
  return (
    s.schemaVersion === 1 &&
    typeof s.dateKey === 'string' &&
    typeof s.editionNumber === 'number' &&
    typeof s.phase === 'string' &&
    typeof s.currentIndex === 'number' &&
    typeof s.balance === 'number' &&
    typeof s.peakBalance === 'number' &&
    Array.isArray(s.rounds)
  );
}

export function loadRunState(dateKey: string): DailyRunState | null {
  const raw = readRaw(`${STORAGE_RUN_PREFIX}${dateKey}`);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (isValidRunState(parsed) && parsed.dateKey === dateKey) {
      return parsed;
    }
  } catch {
    // Corrupted payload; ignore cleanly
  }
  return null;
}

export function saveRunState(state: DailyRunState): void {
  writeRaw(`${STORAGE_RUN_PREFIX}${state.dateKey}`, JSON.stringify(state));
  pruneOldRuns();
}

export function clearRunState(dateKey: string): void {
  const key = `${STORAGE_RUN_PREFIX}${dateKey}`;
  memoryFallback.delete(key);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage removal errors
  }
}

function pruneOldRuns(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const keys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(STORAGE_RUN_PREFIX)) {
        keys.push(k);
      }
    }
    if (keys.length <= MAX_SAVED_RUN_DAYS) return;
    keys.sort();
    const toDelete = keys.slice(0, keys.length - MAX_SAVED_RUN_DAYS);
    for (const k of toDelete) {
      window.localStorage.removeItem(k);
    }
  } catch {
    // Ignore storage enumeration failures
  }
}

export function loadMutedPreference(): boolean {
  return readRaw(STORAGE_MUTED_KEY) === 'true';
}

export function saveMutedPreference(muted: boolean): void {
  writeRaw(STORAGE_MUTED_KEY, muted ? 'true' : 'false');
}
