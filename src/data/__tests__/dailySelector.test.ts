import { describe, expect, it } from 'vitest';
import {
  decodeQuestionAnswer,
  encodeAnswerToken,
  getAllBankQuestions,
  getDailyQuestions,
} from '../dailySelector';

describe('dailySelector & questionBank integrity', () => {
  it('contains at least 150 unique, emoji-free questions with valid decodable tokens', () => {
    const all = getAllBankQuestions();
    expect(all.length).toBeGreaterThanOrEqual(150);

    const emojiRegex = /\p{Extended_Pictographic}/u;
    const ids = new Set<string>();

    for (const q of all) {
      expect(ids.has(q.id)).toBe(false);
      ids.add(q.id);

      expect(q.options).toHaveLength(4);
      const ans = decodeQuestionAnswer(q);
      expect(ans).toBeGreaterThanOrEqual(0);
      expect(ans).toBeLessThanOrEqual(3);
      expect(encodeAnswerToken(q.id, ans)).toBe(q.answerToken);

      for (const text of [q.category, q.prompt, q.explanation, ...q.options]) {
        expect(emojiRegex.test(text)).toBe(false);
      }
    }
  });

  it('serves deterministic, duplicate-free 10-question gauntlets across 365 simulated dates', () => {
    const start = new Date(Date.UTC(2026, 11, 2));
    for (let offset = 0; offset < 365; offset += 1) {
      const dt = new Date(start.getTime() + offset * 86_400_000);
      const dateKey = dt.toISOString().slice(0, 10);

      const firstFetch = getDailyQuestions(dateKey);
      const secondFetch = getDailyQuestions(dateKey);

      expect(firstFetch).toHaveLength(10);
      expect(firstFetch.map((q) => q.id)).toEqual(secondFetch.map((q) => q.id));

      const uniqueIds = new Set(firstFetch.map((q) => q.id));
      expect(uniqueIds.size).toBe(10);
    }
  });
});
