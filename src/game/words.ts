import type { Difficulty, WordCategory, WordEntry } from './types';

export const WORD_CATEGORIES: WordCategory[] = [
  'Animals',
  'Food',
  'Objects',
  'Nature',
  'Daily Life',
];

/**
 * Exact 30 simple Tamil Tanglish words — displayed ONLY in Tanglish (no English translations).
 */
export const TANGLISH_WORDS: WordEntry[] = [
  // Animals (5)
  { word: 'Naai', category: 'Animals', difficulty: 'easy' },
  { word: 'Poonai', category: 'Animals', difficulty: 'easy' },
  { word: 'Yaanai', category: 'Animals', difficulty: 'easy' },
  { word: 'Puli', category: 'Animals', difficulty: 'medium' },
  { word: 'Maadu', category: 'Animals', difficulty: 'easy' },

  // Food (5)
  { word: 'Biryani', category: 'Food', difficulty: 'easy' },
  { word: 'Idli', category: 'Food', difficulty: 'easy' },
  { word: 'Dosai', category: 'Food', difficulty: 'easy' },
  { word: 'Apple', category: 'Food', difficulty: 'easy' },
  { word: 'Maambazham', category: 'Food', difficulty: 'medium' },

  // Objects (5)
  { word: 'Spoon', category: 'Objects', difficulty: 'easy' },
  { word: 'Knife', category: 'Objects', difficulty: 'easy' },
  { word: 'Bucket', category: 'Objects', difficulty: 'easy' },
  { word: 'Panthu', category: 'Objects', difficulty: 'medium' },
  { word: 'Bat', category: 'Objects', difficulty: 'easy' },

  // Nature (7)
  { word: 'Maram', category: 'Nature', difficulty: 'easy' },
  { word: 'Ilai', category: 'Nature', difficulty: 'easy' },
  { word: 'Poo', category: 'Nature', difficulty: 'easy' },
  { word: 'Nila', category: 'Nature', difficulty: 'easy' },
  { word: 'Mazhai', category: 'Nature', difficulty: 'medium' },
  { word: 'Kallu', category: 'Nature', difficulty: 'medium' },
  { word: 'Mann', category: 'Nature', difficulty: 'hard' },

  // More Objects (3)
  { word: 'Kudam', category: 'Objects', difficulty: 'medium' },
  { word: 'Thoppi', category: 'Objects', difficulty: 'medium' },
  { word: 'Puthagam', category: 'Objects', difficulty: 'hard' },

  // Daily Life (5)
  { word: 'Pen', category: 'Daily Life', difficulty: 'easy' },
  { word: 'Pencil', category: 'Daily Life', difficulty: 'easy' },
  { word: 'Car', category: 'Daily Life', difficulty: 'easy' },
  { word: 'Bike', category: 'Daily Life', difficulty: 'easy' },
  { word: 'Veedu', category: 'Daily Life', difficulty: 'easy' },
];

export function filterWordsByOptions(
  _difficulty: Difficulty | 'all',
  categories: WordCategory[] = WORD_CATEGORIES,
): WordEntry[] {
  const allowedCategories = categories.length > 0 ? new Set(categories) : new Set(WORD_CATEGORIES);
  const byCategory = TANGLISH_WORDS.filter((w) => allowedCategories.has(w.category));
  return byCategory.length > 0 ? byCategory : [...TANGLISH_WORDS];
}

/**
 * Randomly selects a Tanglish word while strictly preventing repeats within the same match.
 */
export function pickRandomWord(
  difficulty: Difficulty,
  usedWords: string[],
  categories: WordCategory[] = WORD_CATEGORIES,
  rng: () => number = Math.random,
  randomOrder = true,
): WordEntry {
  const pool = filterWordsByOptions(difficulty, categories);
  const usedSet = new Set(usedWords.map((w) => normalizeGuess(w)));

  // First try unused words inside selected categories
  const freshInCategory = pool.filter((entry) => !usedSet.has(normalizeGuess(entry.word)));
  // If selected category runs out during a long match, expand to ALL unused words so no word ever repeats
  const freshOverall =
    freshInCategory.length > 0
      ? freshInCategory
      : TANGLISH_WORDS.filter((entry) => !usedSet.has(normalizeGuess(entry.word)));

  const candidates = freshOverall.length > 0 ? freshOverall : pool;
  if (!randomOrder) {
    return candidates[0];
  }
  const idx = Math.floor(rng() * candidates.length) % candidates.length;
  return candidates[idx];
}

export function normalizeGuess(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ');
}

export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const prev = new Array<number>(n + 1);
  const curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= n; j++) prev[j] = curr[j];
  }
  return prev[n];
}

export function isGuessCorrect(guess: string, secretWord: string): boolean {
  const normGuess = normalizeGuess(guess);
  const normSecret = normalizeGuess(secretWord);
  if (!normGuess || !normSecret) return false;
  return normGuess === normSecret;
}

export function isGuessClose(guess: string, secretWord: string): boolean {
  const normGuess = normalizeGuess(guess);
  const normSecret = normalizeGuess(secretWord);
  if (!normGuess || !normSecret || normGuess === normSecret) return false;
  if (Math.abs(normGuess.length - normSecret.length) > 2) return false;
  const threshold = normSecret.length <= 4 ? 1 : 2;
  return levenshteinDistance(normGuess, normSecret) <= threshold;
}

export function maskSecretWord(word: string, revealRatio = 0): string {
  const chars = word.split('');
  const letterIndices: number[] = [];
  chars.forEach((ch, idx) => {
    if (/[a-zA-Z0-9]/.test(ch)) letterIndices.push(idx);
  });

  const revealCount =
    revealRatio <= 0
      ? 0
      : Math.min(
          Math.max(1, Math.floor(letterIndices.length * revealRatio)),
          Math.max(0, letterIndices.length - 1),
        );

  const revealed = new Set<number>();
  if (revealCount > 0 && letterIndices.length > 0) {
    revealed.add(letterIndices[0]);
    for (let i = 1; i < revealCount; i++) {
      const pickPos = Math.floor((i * letterIndices.length) / revealCount);
      revealed.add(letterIndices[Math.min(pickPos, letterIndices.length - 1)]);
    }
  }

  return chars
    .map((ch, idx) => {
      if (ch === ' ') return '  ';
      if (revealed.has(idx)) return ch.toUpperCase();
      return '_';
    })
    .join(' ');
}
