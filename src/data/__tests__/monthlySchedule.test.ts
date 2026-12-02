import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { RawTriviaQuestion } from '../../engine/types';
import { decodeQuestionAnswer } from '../dailySelector';

const DAILY_DIR = path.resolve(process.cwd(), 'public', 'daily');
const COOLDOWN_DAYS = 150;
const MAX_RECYCLED_PER_DAY = 2;

function toDayNumber(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

describe('generated monthly schedules (5-month cooldown & max-2 repeat rules)', () => {
  it('enforces 10 unique emoji-free questions per day, >=150-day cooldown, and <=2 repeats per day', () => {
    expect(fs.existsSync(DAILY_DIR)).toBe(true);

    const files = fs
      .readdirSync(DAILY_DIR)
      .filter((f) => /^\d{4}-\d{2}\.json$/.test(f))
      .sort();

    expect(files.length).toBeGreaterThanOrEqual(1);

    const allDays: Array<[string, RawTriviaQuestion[]]> = [];
    for (const file of files) {
      const payload = JSON.parse(
        fs.readFileSync(path.join(DAILY_DIR, file), 'utf8'),
      ) as { month: string; days: Record<string, RawTriviaQuestion[]> };
      for (const [dateKey, list] of Object.entries(payload.days)) {
        allDays.push([dateKey, list]);
      }
    }

    allDays.sort(([a], [b]) => a.localeCompare(b));
    expect(allDays.length).toBeGreaterThanOrEqual(30);

    const emojiRegex = /\p{Extended_Pictographic}/u;
    const lastSeenDay = new Map<string, number>();

    for (const [dateKey, questions] of allDays) {
      expect(questions).toHaveLength(10);

      const dayNum = toDayNumber(dateKey);
      const seenToday = new Set<string>();
      let repeatsToday = 0;

      for (const q of questions) {
        expect(seenToday.has(q.id)).toBe(false);
        seenToday.add(q.id);

        expect(q.options).toHaveLength(4);
        const ans = decodeQuestionAnswer(q);
        expect(ans).toBeGreaterThanOrEqual(0);
        expect(ans).toBeLessThanOrEqual(3);

        for (const str of [q.category, q.prompt, ...q.options]) {
          expect(emojiRegex.test(str)).toBe(false);
        }

        const prevDay = lastSeenDay.get(q.id);
        if (prevDay !== undefined) {
          const gap = dayNum - prevDay;
          expect(gap).toBeGreaterThanOrEqual(COOLDOWN_DAYS);
          repeatsToday += 1;
        }

        lastSeenDay.set(q.id, dayNum);
      }

      expect(repeatsToday).toBeLessThanOrEqual(MAX_RECYCLED_PER_DAY);
    }
  });
});
