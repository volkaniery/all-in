import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const SEED_BANK_PATH = path.join(ROOT, 'src', 'data', 'questionBank.json');
const POOL_PATH = path.join(ROOT, 'data', 'pool.json');
const HISTORY_PATH = path.join(ROOT, 'data', 'usageHistory.json');
const DAILY_DIR = path.join(ROOT, 'public', 'daily');

const QUESTIONS_PER_DAY = 10;
const COOLDOWN_DAYS = 150; // 5 months minimum before a question can ever reappear
const MAX_RECYCLED_PER_DAY = 2; // At most 1-2 recycled questions per daily run
const EMOJI_REGEX = /\p{Extended_Pictographic}/u;

function hashString(input) {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function encodeAnswerToken(questionId, correctIndex) {
  const mask = hashString(`escalation_ladder_v1::${questionId}`);
  const keyBits = ((mask >>> 13) ^ (mask >>> 3)) & 0x3;
  const encodedIdx = (correctIndex & 0x3) ^ keyBits;
  const payload = (((mask ^ 0x5a3c9e71) & ~0x3) | encodedIdx) >>> 0;
  return payload.toString(16).padStart(8, '0');
}

function createSeededRng(seedString) {
  let a = hashString(seedString) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle(items, rng) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function parseDateToDayNumber(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

function daysBetween(olderDateKey, newerDateKey) {
  return parseDateToDayNumber(newerDateKey) - parseDateToDayNumber(olderDateKey);
}

function normalizePrompt(prompt) {
  return prompt
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function mapApiCategory(rawCategory, tags = []) {
  const tagText = tags.join(' ').toLowerCase();
  if (
    tagText.includes('technology') ||
    tagText.includes('computing') ||
    tagText.includes('internet') ||
    tagText.includes('software') ||
    tagText.includes('video_games')
  ) {
    return 'TECHNOLOGY';
  }
  if (tagText.includes('architecture') || tagText.includes('painting') || tagText.includes('sculpture')) {
    return 'ART & ARCHITECTURE';
  }
  if (tagText.includes('literature') || tagText.includes('books') || tagText.includes('authors')) {
    return 'LITERATURE';
  }

  switch (rawCategory) {
    case 'geography':
      return 'WORLD GEOGRAPHY';
    case 'science':
      return 'SCIENCE & NATURE';
    case 'history':
      return 'HISTORY';
    case 'film_and_tv':
      return 'CINEMA & TELEVISION';
    case 'music':
      return 'MUSIC';
    case 'arts_and_literature':
      return hashString(tagText) % 2 === 0 ? 'LITERATURE' : 'ART & ARCHITECTURE';
    case 'sport_and_leisure':
      return 'SPORT';
    case 'food_and_drink':
      return 'FOOD & CULTURE';
    case 'society_and_culture':
      return 'FOOD & CULTURE';
    case 'general_knowledge':
    default:
      return 'TECHNOLOGY';
  }
}

function mapDifficulty(rawDiff) {
  const d = String(rawDiff || 'medium').toUpperCase();
  if (d === 'EASY' || d === 'MEDIUM' || d === 'HARD') return d;
  return 'MEDIUM';
}

function readJsonIfExists(filePath, fallback) {
  if (!fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function loadOrInitPool() {
  const existing = readJsonIfExists(POOL_PATH, null);
  if (existing && Array.isArray(existing.questions) && existing.questions.length > 0) {
    return existing.questions;
  }
  const seedBank = readJsonIfExists(SEED_BANK_PATH, { questions: [] });
  return [...seedBank.questions];
}

async function fetchTriviaBatch(apiCategory, difficulty, limit = 50) {
  const url = `https://the-trivia-api.com/v2/questions?limit=${limit}&categories=${encodeURIComponent(apiCategory)}&difficulties=${encodeURIComponent(difficulty)}&types=text_choice`;
  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Trivia API HTTP ${res.status} for ${apiCategory}/${difficulty}`);
  }
  return res.json();
}

function convertApiQuestion(item) {
  if (!item || item.isNiche) return null;
  const diff = mapDifficulty(item.difficulty);
  if (diff === 'HARD') return null;

  const prompt = item.question?.text?.trim();
  const correct = item.correctAnswer?.trim();
  const incorrect = Array.isArray(item.incorrectAnswers)
    ? item.incorrectAnswers.map((s) => String(s).trim()).filter(Boolean)
    : [];

  if (!prompt || !correct || incorrect.length !== 3) return null;
  if (prompt.length > 145) return null;

  const allTexts = [prompt, correct, ...incorrect];
  if (allTexts.some((t) => EMOJI_REGEX.test(t))) return null;
  if ([correct, ...incorrect].some((opt) => opt.length > 58)) return null;
  if (new Set([correct, ...incorrect].map((s) => s.toLowerCase())).size !== 4) return null;

  const id = `tapi-${item.id}`;
  const rng = createSeededRng(`opt_order::${id}`);
  const options = seededShuffle([correct, ...incorrect], rng);
  const correctIndex = options.indexOf(correct);
  if (correctIndex < 0) return null;

  return {
    id,
    category: mapApiCategory(item.category, item.tags),
    difficulty: diff,
    prompt,
    options,
    answerToken: encodeAnswerToken(id, correctIndex),
    explanation: typeof item.explanation === 'string' ? item.explanation.trim() : '',
  };
}

async function topUpPoolFromTriviaApi(pool, minFreshNeeded) {
  const byId = new Set(pool.map((q) => q.id));
  const byPrompt = new Set(pool.map((q) => normalizePrompt(q.prompt)));

  const apiCategories = [
    'geography',
    'science',
    'history',
    'film_and_tv',
    'music',
    'arts_and_literature',
    'sport_and_leisure',
    'food_and_drink',
    'society_and_culture',
    'general_knowledge',
  ];

  // Fetch EASY heavily first, then MEDIUM — zero HARD questions
  const difficultyPlan = ['easy', 'easy', 'medium', 'easy', 'medium', 'medium', 'easy', 'medium'];

  let added = 0;
  for (const diff of difficultyPlan) {
    if (added >= minFreshNeeded) break;
    for (const apiCat of apiCategories) {
      if (added >= minFreshNeeded) break;
      try {
        const batch = await fetchTriviaBatch(apiCat, diff, 50);
        for (const item of batch) {
          const converted = convertApiQuestion(item);
          if (!converted) continue;
          const norm = normalizePrompt(converted.prompt);
          if (byId.has(converted.id) || byPrompt.has(norm)) continue;
          byId.add(converted.id);
          byPrompt.add(norm);
          pool.push(converted);
          added += 1;
        }
      } catch (err) {
        console.warn(`Warning: failed batch for ${apiCat}/${diff}: ${err.message}`);
      }
    }
  }

  return added;
}

function arrangeWithoutAdjacentCategories(questions, rng) {
  const remaining = seededShuffle(questions, rng);
  const ordered = [];
  while (remaining.length > 0) {
    const prevCat = ordered.length > 0 ? ordered[ordered.length - 1].category : null;
    const idx = remaining.findIndex((q) => q.category !== prevCat);
    const pick = idx >= 0 ? idx : 0;
    ordered.push(remaining[pick]);
    remaining.splice(pick, 1);
  }
  return ordered;
}

function getDaysInMonth(yearMonth) {
  const [y, m] = yearMonth.split('-').map(Number);
  const daysCount = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const keys = [];
  for (let d = 1; d <= daysCount; d += 1) {
    keys.push(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }
  return keys;
}

function addMonths(yearMonth, delta) {
  const [y, m] = yearMonth.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
}

function selectDailyTen(dateKey, pool, history) {
  const rng = createSeededRng(`schedule_v1::${dateKey}`);

  // Prefer approachable EASY + MEDIUM questions (skip HARD)
  const approachablePool = pool.filter((q) => q.difficulty !== 'HARD');
  const workingPool = approachablePool.length >= QUESTIONS_PER_DAY ? approachablePool : pool;

  // Split pool into never-used vs eligible-recycled (last used >= 150 days ago)
  const neverUsed = [];
  const eligibleRecycled = [];

  for (const q of workingPool) {
    const lastDate = history[q.id];
    if (!lastDate) {
      neverUsed.push(q);
    } else if (daysBetween(lastDate, dateKey) >= COOLDOWN_DAYS) {
      eligibleRecycled.push({ question: q, ageDays: daysBetween(lastDate, dateKey) });
    }
  }

  // Sort recycled oldest-first with slight seeded jitter
  const recycledPool = seededShuffle(eligibleRecycled, rng)
    .sort((a, b) => b.ageDays - a.ageDays)
    .map((x) => x.question);

  // Favor ~65% EASY + ~35% MEDIUM in each daily run so players feel confident & rewarded
  const freshEasy = seededShuffle(
    neverUsed.filter((q) => q.difficulty === 'EASY'),
    rng,
  );
  const freshMedium = seededShuffle(
    neverUsed.filter((q) => q.difficulty !== 'EASY'),
    rng,
  );
  const freshPool = [];
  let eIdx = 0;
  let mIdx = 0;
  while (eIdx < freshEasy.length || mIdx < freshMedium.length) {
    if (eIdx < freshEasy.length) freshPool.push(freshEasy[eIdx++]);
    if (eIdx < freshEasy.length) freshPool.push(freshEasy[eIdx++]);
    if (mIdx < freshMedium.length) freshPool.push(freshMedium[mIdx++]);
  }

  // Target: up to 1-2 recycled questions ONLY when recycled >= 150 days old exist,
  // and at least 8-9 brand-new questions whenever available.
  const desiredRecycled =
    recycledPool.length > 0
      ? Math.min(MAX_RECYCLED_PER_DAY, recycledPool.length, rng() < 0.5 ? 1 : 2)
      : 0;

  const picked = [];
  const pickedIds = new Set();
  const catCounts = new Map();

  const tryPickFrom = (source, targetCount) => {
    let added = 0;
    // Pass 1: max 2 per category
    for (const q of source) {
      if (added >= targetCount) break;
      if (pickedIds.has(q.id)) continue;
      const count = catCounts.get(q.category) ?? 0;
      if (count < 2) {
        picked.push(q);
        pickedIds.add(q.id);
        catCounts.set(q.category, count + 1);
        added += 1;
      }
    }
    // Pass 2: relax category cap if needed
    for (const q of source) {
      if (added >= targetCount) break;
      if (pickedIds.has(q.id)) continue;
      picked.push(q);
      pickedIds.add(q.id);
      catCounts.set(q.category, (catCounts.get(q.category) ?? 0) + 1);
      added += 1;
    }
    return added;
  };

  // Pick recycled first (capped at 1-2, strictly >= 150 days old)
  const recycledCount = tryPickFrom(recycledPool, desiredRecycled);
  // Fill remainder with fresh never-used questions
  const freshNeeded = QUESTIONS_PER_DAY - recycledCount;
  tryPickFrom(freshPool, freshNeeded);

  // Emergency fallback if fresh pool was exhausted: draw remaining from >=150d recycled pool
  if (picked.length < QUESTIONS_PER_DAY) {
    tryPickFrom(recycledPool, QUESTIONS_PER_DAY - picked.length);
  }

  if (picked.length < QUESTIONS_PER_DAY) {
    throw new Error(
      `Not enough eligible questions for ${dateKey}: only ${picked.length}/${QUESTIONS_PER_DAY} available outside ${COOLDOWN_DAYS}-day cooldown.`,
    );
  }

  return arrangeWithoutAdjacentCategories(picked, rng);
}

async function main() {
  const args = process.argv.slice(2);
  const startMonthArg = args.find((a) => /^\d{4}-\d{2}$/.test(a));
  const monthsCountArg = args.find((a) => a.startsWith('--months='));
  const monthsAhead = monthsCountArg ? Number.parseInt(monthsCountArg.split('=')[1], 10) : 3;
  const skipFetch = args.includes('--no-fetch');
  const freshRebuild = args.includes('--fresh');

  const now = new Date();
  const defaultMonth = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const baseMonth = startMonthArg || defaultMonth;

  const targetMonths = [];
  for (let i = 0; i < monthsAhead; i += 1) {
    targetMonths.push(addMonths(baseMonth, i));
  }

  fs.mkdirSync(path.dirname(POOL_PATH), { recursive: true });
  fs.mkdirSync(DAILY_DIR, { recursive: true });

  if (freshRebuild) {
    if (fs.existsSync(POOL_PATH)) fs.unlinkSync(POOL_PATH);
    if (fs.existsSync(HISTORY_PATH)) fs.unlinkSync(HISTORY_PATH);
    for (const ym of targetMonths) {
      const fp = path.join(DAILY_DIR, `${ym}.json`);
      if (fs.existsSync(fp)) fs.unlinkSync(fp);
    }
  }

  const pool = loadOrInitPool().filter((q) => q.difficulty !== 'HARD');
  const history = readJsonIfExists(HISTORY_PATH, {});

  // Count how many unscheduled days exist across target months
  let unscheduledDays = 0;
  for (const ym of targetMonths) {
    const filePath = path.join(DAILY_DIR, `${ym}.json`);
    const existingMonth = readJsonIfExists(filePath, { month: ym, days: {} });
    for (const dayKey of getDaysInMonth(ym)) {
      if (!existingMonth.days[dayKey] || existingMonth.days[dayKey].length !== QUESTIONS_PER_DAY) {
        unscheduledDays += 1;
      }
    }
  }

  const unusedInPool = pool.filter((q) => !history[q.id]).length;
  const freshNeeded = Math.max(0, unscheduledDays * QUESTIONS_PER_DAY - unusedInPool + 60);

  if (!skipFetch && freshNeeded > 0) {
    console.log(`Pool has ${unusedInPool} unused questions; fetching ~${freshNeeded} fresh vetted questions from The Trivia API...`);
    const added = await topUpPoolFromTriviaApi(pool, freshNeeded);
    console.log(`Added ${added} new unique questions (total pool: ${pool.length}).`);
  }

  for (const ym of targetMonths) {
    const filePath = path.join(DAILY_DIR, `${ym}.json`);
    const monthPayload = readJsonIfExists(filePath, { month: ym, days: {} });
    let generatedCount = 0;

    for (const dayKey of getDaysInMonth(ym)) {
      if (monthPayload.days[dayKey] && monthPayload.days[dayKey].length === QUESTIONS_PER_DAY) {
        // Ensure existing scheduled questions are recorded in history
        for (const q of monthPayload.days[dayKey]) {
          if (!history[q.id] || daysBetween(history[q.id], dayKey) > 0) {
            history[q.id] = dayKey;
          }
        }
        continue;
      }

      const ten = selectDailyTen(dayKey, pool, history);
      monthPayload.days[dayKey] = ten;
      for (const q of ten) {
        history[q.id] = dayKey;
      }
      generatedCount += 1;
    }

    fs.writeFileSync(filePath, JSON.stringify(monthPayload, null, 2) + '\n', 'utf8');
    console.log(`Saved ${filePath} (${generatedCount} new days scheduled).`);
  }

  fs.writeFileSync(POOL_PATH, JSON.stringify({ questions: pool }, null, 2) + '\n', 'utf8');
  fs.writeFileSync(HISTORY_PATH, JSON.stringify(history, null, 2) + '\n', 'utf8');
  console.log(`Done! Pool size: ${pool.length}, tracked history: ${Object.keys(history).length}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
