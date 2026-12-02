import { QUESTIONS_PER_RUN } from '../engine/constants';
import type { CuratedDailySet, DifficultyTier, RawTriviaQuestion } from '../engine/types';
import questionBankData from './questionBank.json';

interface QuestionBankPayload {
  curatedSets: CuratedDailySet[];
  questions: RawTriviaQuestion[];
}

const bank = questionBankData as QuestionBankPayload;

const questionById = new Map<string, RawTriviaQuestion>(
  bank.questions.map((q) => [q.id, q]),
);

function hashString(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function encodeAnswerToken(questionId: string, correctIndex: number): string {
  const mask = hashString(`escalation_ladder_v1::${questionId}`);
  const keyBits = ((mask >>> 13) ^ (mask >>> 3)) & 0x3;
  const encodedIdx = (correctIndex & 0x3) ^ keyBits;
  const payload = (((mask ^ 0x5a3c9e71) & ~0x3) | encodedIdx) >>> 0;
  return payload.toString(16).padStart(8, '0');
}

export function decodeAnswerToken(questionId: string, token: string): number {
  const mask = hashString(`escalation_ladder_v1::${questionId}`);
  const keyBits = ((mask >>> 13) ^ (mask >>> 3)) & 0x3;
  const payload = Number.parseInt(token, 16) >>> 0;
  return (payload & 0x3) ^ keyBits;
}

export function decodeQuestionAnswer(question: RawTriviaQuestion): number {
  return decodeAnswerToken(question.id, question.answerToken);
}

/**
 * Mulberry32 deterministic PRNG seeded from dateKey string.
 */
function createSeededRng(seedString: string): () => number {
  let a = hashString(`daily_seed::${seedString}`) || 1;
  return function nextRandom(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Orders 10 selected questions so adjacent questions avoid sharing the same category
 * whenever possible, keeping the daily run varied and engaging.
 */
function arrangeWithoutAdjacentCategories(
  questions: RawTriviaQuestion[],
  rng: () => number,
): RawTriviaQuestion[] {
  const pool = seededShuffle(questions, rng);
  const result: RawTriviaQuestion[] = [];

  while (pool.length > 0) {
    const prevCategory = result.length > 0 ? result[result.length - 1].category : null;
    const nonRepeatingIdx = pool.findIndex((q) => q.category !== prevCategory);
    const pickIdx = nonRepeatingIdx >= 0 ? nonRepeatingIdx : 0;
    result.push(pool[pickIdx]);
    pool.splice(pickIdx, 1);
  }

  return result;
}

/**
 * Returns the exact 10 trivia questions for a given YYYY-MM-DD local date key.
 * Uses hand-curated sets when scheduled, otherwise deterministically selects a
 * balanced 3-Easy / 5-Medium / 2-Hard gauntlet from the full question bank.
 */
export function getDailyQuestions(dateKey: string): RawTriviaQuestion[] {
  const curated = bank.curatedSets.find((s) => s.dateKey === dateKey);
  if (curated && curated.questionIds.length === QUESTIONS_PER_RUN) {
    const resolved = curated.questionIds
      .map((id) => questionById.get(id))
      .filter((q): q is RawTriviaQuestion => Boolean(q));
    if (resolved.length === QUESTIONS_PER_RUN) {
      return resolved;
    }
  }

  const rng = createSeededRng(dateKey);
  const byDifficulty: Record<DifficultyTier, RawTriviaQuestion[]> = {
    EASY: seededShuffle(
      bank.questions.filter((q) => q.difficulty === 'EASY'),
      rng,
    ),
    MEDIUM: seededShuffle(
      bank.questions.filter((q) => q.difficulty === 'MEDIUM'),
      rng,
    ),
    HARD: seededShuffle(
      bank.questions.filter((q) => q.difficulty === 'HARD'),
      rng,
    ),
  };

  const targetMix: Array<{ tier: DifficultyTier; count: number }> = [
    { tier: 'EASY', count: 3 },
    { tier: 'MEDIUM', count: 5 },
    { tier: 'HARD', count: 2 },
  ];

  const picked: RawTriviaQuestion[] = [];
  const usedCategories = new Map<string, number>();

  for (const { tier, count } of targetMix) {
    const candidates = byDifficulty[tier];
    let added = 0;
    // Prefer spreading across categories (max 2 per category in one daily gauntlet)
    for (const q of candidates) {
      if (added >= count) break;
      const catCount = usedCategories.get(q.category) ?? 0;
      if (catCount < 2) {
        picked.push(q);
        usedCategories.set(q.category, catCount + 1);
        added += 1;
      }
    }
    // Fallback if needed
    for (const q of candidates) {
      if (added >= count) break;
      if (!picked.some((p) => p.id === q.id)) {
        picked.push(q);
        added += 1;
      }
    }
  }

  return arrangeWithoutAdjacentCategories(picked.slice(0, QUESTIONS_PER_RUN), rng);
}

export function getAllBankQuestions(): RawTriviaQuestion[] {
  return bank.questions;
}

export function getCuratedDailySets(): CuratedDailySet[] {
  return bank.curatedSets;
}

interface MonthlySchedulePayload {
  month: string;
  days: Record<string, RawTriviaQuestion[]>;
}

const monthlyCache = new Map<string, MonthlySchedulePayload | null>();

/**
 * Loads the 10 daily questions for a YYYY-MM-DD date from /daily/YYYY-MM.json,
 * caching each month in memory and falling back gracefully to the bundled bank
 * if the monthly file is unavailable (e.g., offline or far-future date).
 */
export async function loadDailyQuestions(dateKey: string): Promise<RawTriviaQuestion[]> {
  const yearMonth = dateKey.slice(0, 7);

  if (!monthlyCache.has(yearMonth)) {
    try {
      const base =
        typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
          ? import.meta.env.BASE_URL
          : '/';
      const normalizedBase = base.endsWith('/') ? base : `${base}/`;
      const res = await fetch(`${normalizedBase}daily/${yearMonth}.json`);
      if (res.ok) {
        const parsed = (await res.json()) as MonthlySchedulePayload;
        monthlyCache.set(yearMonth, parsed);
      } else {
        monthlyCache.set(yearMonth, null);
      }
    } catch {
      monthlyCache.set(yearMonth, null);
    }
  }

  const cached = monthlyCache.get(yearMonth);
  const scheduled = cached?.days?.[dateKey];
  if (Array.isArray(scheduled) && scheduled.length === QUESTIONS_PER_RUN) {
    return scheduled;
  }

  return getDailyQuestions(dateKey);
}
