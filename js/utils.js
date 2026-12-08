// Utility functions: Hangul choseong, English first-letter hints, dynamic chunking, blanks, diff scoring, and SVG artwork

const CHOSEONG_LIST = [
  'ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ',
  'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'
];

const EN_STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'for', 'nor', 'so', 'yet',
  'in', 'on', 'at', 'to', 'of', 'by', 'as', 'is', 'am', 'are', 'was', 'were',
  'be', 'been', 'being', 'it', 'its', 'he', 'him', 'his', 'she', 'her',
  'we', 'us', 'our', 'you', 'your', 'they', 'them', 'their', 'this', 'that',
  'these', 'those', 'do', 'does', 'did', 'not', 'no', 'have', 'has', 'had',
  'will', 'with', 'from', 'who', 'which', 'than', 'all', 'into', 'like'
]);

const KO_SHORT_STOP = new Set([
  '그', '이', '저', '것', '수', '더', '곧', '네', '내', '나', '너', '또', '다', '안', '한'
]);

/**
 * Extract Hangul initial consonants (초성) from a Korean string.
 */
export function toHangulChoseong(text) {
  let out = '';
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) {
      const idx = Math.floor((code - 0xac00) / 588);
      out += CHOSEONG_LIST[idx];
    } else {
      out += ch;
    }
  }
  return out;
}

/**
 * Mask an English word keeping only its leading alphabetic character (and punctuation).
 */
export function toEnglishFirstLetter(word) {
  let seenLetter = false;
  let out = '';
  for (const ch of word) {
    if (/[A-Za-z]/.test(ch)) {
      if (!seenLetter) {
        out += ch;
        seenLetter = true;
      } else {
        out += '_';
      }
    } else {
      out += ch;
    }
  }
  return out;
}

/**
 * Mask a single word according to language.
 */
export function maskWord(word, lang) {
  return lang === 'ko' ? toHangulChoseong(word) : toEnglishFirstLetter(word);
}

/**
 * Normalize text for fair comparison (ignores case and punctuation).
 */
export function normalizeForCompare(text, lang) {
  const cleaned = (text || '')
    .replace(/[“”‘’"'.,;:!?—–\-()\[\]·]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return lang === 'en' ? cleaned.toLowerCase() : cleaned;
}

/**
 * Strip surrounding punctuation from a single token for blank comparison.
 */
export function stripPunctuation(token) {
  return (token || '').replace(/^[“”‘’"'(\[—–\-]+|[“”‘’"').,;!?\]—–\-]+$/g, '');
}

/**
 * Split text into words preserving leading/trailing punctuation per token.
 * Also splits words joined by em-dash/en-dash (e.g. "faith—and" -> "faith—", "and")
 * so spoken voice check and First Letters work accurately on NIV punctuation!
 */
export function tokenizeWords(text) {
  const spaced = (text || '').replace(/([A-Za-z가-힣0-9])([—–])([A-Za-z가-힣0-9])/g, '$1$2 $3');
  const rawTokens = spaced.trim().split(/\s+/).filter(Boolean);
  return rawTokens.map((raw, index) => {
    const match = raw.match(/^([“”‘’"'(\[—–\-]*)(.*?)([“”‘’"').,;!?\]—–\-]*)$/);
    const prefix = match ? match[1] : '';
    const core = match ? match[2] : raw;
    const suffix = match ? match[3] : '';
    return { index, raw, prefix, core: core || raw, suffix };
  });
}

/**
 * Dynamically group a verse sentence into natural kid-friendly phrase blocks (4 to 8 tiles).
 */
export function buildPhraseChunks(text, lang) {
  const words = (text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length <= 5) return words;

  // Decide target block count (5 to 7 blocks is ideal for elementary puzzle)
  const targetBlocks = words.length <= 10 ? 5 : words.length <= 16 ? 6 : 7;
  const approxSize = Math.max(2, Math.ceil(words.length / targetBlocks));

  const chunks = [];
  let current = [];

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    current.push(w);
    const endsBreak = /[,;:.!?—]$/.test(w);
    const remaining = words.length - 1 - i;

    if (
      (endsBreak && current.length >= 2 && remaining >= 2) ||
      (current.length >= approxSize && remaining >= 2)
    ) {
      chunks.push(current.join(' '));
      current = [];
    }
  }
  if (current.length > 0) {
    if (current.length === 1 && chunks.length > 0 && lang === 'en') {
      chunks[chunks.length - 1] += ' ' + current[0];
    } else {
      chunks.push(current.join(' '));
    }
  }
  return chunks;
}

/**
 * Pick meaningful blank word indices for a verse text.
 */
export function pickBlankIndices(tokens, lang, ratio = 0.32, minBlanks = 2, maxBlanks = 6) {
  const candidates = [];
  tokens.forEach((t, idx) => {
    const clean = t.core.toLowerCase();
    if (!clean) return;
    if (lang === 'en') {
      if (clean.length >= 4 && !EN_STOP_WORDS.has(clean)) {
        candidates.push({ idx, weight: clean.length });
      }
    } else {
      if (clean.length >= 2 && !KO_SHORT_STOP.has(clean)) {
        candidates.push({ idx, weight: clean.length });
      }
    }
  });

  // Fallback if sentence is very short
  const pool = candidates.length >= minBlanks
    ? candidates
    : tokens.map((t, idx) => ({ idx, weight: t.core.length })).filter((c) => c.weight > 0);

  const count = Math.max(
    Math.min(minBlanks, pool.length),
    Math.min(maxBlanks, Math.round(tokens.length * ratio))
  );

  // Evenly spread blanks across the sentence so they aren't clumped together
  const chosen = new Set();
  if (pool.length <= count) {
    pool.forEach((p) => chosen.add(p.idx));
  } else {
    const step = pool.length / count;
    for (let i = 0; i < count; i++) {
      const sliceStart = Math.floor(i * step);
      const sliceEnd = Math.max(sliceStart + 1, Math.floor((i + 1) * step));
      const slice = pool.slice(sliceStart, sliceEnd);
      // Pick the most meaningful (longest) word in this slice
      slice.sort((a, b) => b.weight - a.weight);
      if (slice[0]) chosen.add(slice[0].idx);
    }
  }
  return Array.from(chosen).sort((a, b) => a - b);
}

/**
 * Deterministic-ish Fisher-Yates shuffle.
 */
export function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Build 4 multiple-choice options for a blank word using distractors from other verses.
 */
export function buildChoicesForBlank(answerWord, lang, allPoolWords) {
  const normAns = normalizeForCompare(answerWord, lang);
  const distractors = [];
  const used = new Set([normAns]);

  const candidates = shuffleArray(allPoolWords).filter((w) => {
    const nw = normalizeForCompare(w, lang);
    if (!nw || used.has(nw)) return false;
    if (lang === 'en') return nw.length >= 3 && !EN_STOP_WORDS.has(nw);
    return nw.length >= 2 && !KO_SHORT_STOP.has(nw);
  });

  // Prefer words of similar length
  candidates.sort((a, b) => Math.abs(a.length - answerWord.length) - Math.abs(b.length - answerWord.length));

  for (const w of candidates) {
    const nw = normalizeForCompare(w, lang);
    if (!used.has(nw)) {
      used.add(nw);
      distractors.push(w);
      if (distractors.length === 3) break;
    }
  }

  return shuffleArray([answerWord, ...distractors]);
}

/**
 * Score user recitation (typed or spoken) word-by-word against target text.
 * Uses Longest Common Subsequence (LCS) on normalized words for accurate alignment.
 */
export function evaluateRecitation(targetText, userInput, lang) {
  const targetTokens = tokenizeWords(targetText);
  const targetNorm = targetTokens.map((t) => normalizeForCompare(t.core, lang));
  const userWords = normalizeForCompare(userInput, lang).split(/\s+/).filter(Boolean);

  if (targetNorm.length === 0) {
    return { score: 0, matchedCount: 0, totalCount: 0, results: [] };
  }

  const m = targetNorm.length;
  const n = userWords.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (targetNorm[i - 1] === userWords[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  // Backtrack to find which target tokens matched
  const matchedIndices = new Set();
  let i = m;
  let j = n;
  while (i > 0 && j > 0) {
    if (targetNorm[i - 1] === userWords[j - 1]) {
      matchedIndices.add(i - 1);
      i--;
      j--;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) {
      i--;
    } else {
      j--;
    }
  }

  const results = targetTokens.map((tok, idx) => ({
    word: tok.raw,
    matched: matchedIndices.has(idx)
  }));

  const matchedCount = matchedIndices.size;
  const score = Math.round((matchedCount / m) * 100);
  return { score, matchedCount, totalCount: m, results };
}

const EN_HOMOPHONES = {
  four: 'for', two: 'to', too: 'to', know: 'no', won: 'one',
  hour: 'our', here: 'hear', peace: 'piece', sun: 'son', bee: 'be',
  buy: 'by', sea: 'see', right: 'write', hole: 'whole', hart: 'heart',
  laud: 'lord', your: 'youre', youll: 'you', gods: 'gods'
};

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function normEnSpeechWord(w) {
  const clean = (w || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  return EN_HOMOPHONES[clean] || clean;
}

function enWordsMatch(targetWord, spokenWord) {
  const a = normEnSpeechWord(targetWord);
  const b = normEnSpeechWord(spokenWord);
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.length >= 5 && b.length >= 5 && Math.abs(a.length - b.length) <= 1) {
    return levenshtein(a, b) <= 1;
  }
  return false;
}

function normKoSpeechChar(ch) {
  // Spoken Korean STT frequently swaps 네/내 and 게/개; treat identically so kids aren't penalized unfairly
  if (ch === '내') return '네';
  if (ch === '개') return '게';
  if (ch === '애') return '에';
  return ch;
}

/**
 * Kid-friendly spoken recitation evaluator for both Korean (spacing-tolerant syllable LCS)
 * and English (word LCS with homophone & minor-typo tolerance).
 */
export function evaluateSpokenRecitation(targetText, spokenText, lang) {
  const targetTokens = tokenizeWords(targetText);
  if (targetTokens.length === 0) {
    return { score: 0, matchedCount: 0, totalCount: 0, results: [] };
  }

  if (lang === 'ko') {
    // Build flat syllable array tagged with target word index (ignores STT spacing differences!)
    const targetChars = [];
    const wordCharTotals = targetTokens.map(() => 0);

    targetTokens.forEach((tok, wIdx) => {
      const clean = normalizeForCompare(tok.core, 'ko').replace(/\s+/g, '');
      for (const ch of clean) {
        targetChars.push({ ch: normKoSpeechChar(ch), wIdx });
        wordCharTotals[wIdx] += 1;
      }
    });

    const spokenClean = normalizeForCompare(spokenText, 'ko').replace(/\s+/g, '');
    const spokenChars = Array.from(spokenClean).map(normKoSpeechChar);

    const m = targetChars.length;
    const n = spokenChars.length;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));

    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        if (targetChars[i - 1].ch === spokenChars[j - 1]) {
          dp[i][j] = dp[i - 1][j - 1] + 1;
        } else {
          dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
        }
      }
    }

    const wordCharMatched = targetTokens.map(() => 0);
    let i = m;
    let j = n;
    while (i > 0 && j > 0) {
      if (targetChars[i - 1].ch === spokenChars[j - 1]) {
        wordCharMatched[targetChars[i - 1].wIdx] += 1;
        i--;
        j--;
      } else if (dp[i - 1][j] >= dp[i][j - 1]) {
        i--;
      } else {
        j--;
      }
    }

    let matchedCount = 0;
    const results = targetTokens.map((tok, wIdx) => {
      const tot = wordCharTotals[wIdx];
      const hit = wordCharMatched[wIdx];
      // Require exact match for 1-2 char words, >= 75% syllable match for 3+ char words
      const ok = tot > 0 && (tot <= 2 ? hit === tot : hit / tot >= 0.75);
      if (ok) matchedCount++;
      return { word: tok.raw, core: tok.core, matched: ok };
    });

    return {
      score: Math.round((matchedCount / targetTokens.length) * 100),
      matchedCount,
      totalCount: targetTokens.length,
      results
    };
  }

  // English word-level LCS with homophone + fuzzy tolerance
  const spokenWords = normalizeForCompare(spokenText, 'en').split(/\s+/).filter(Boolean);
  const m = targetTokens.length;
  const n = spokenWords.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (enWordsMatch(targetTokens[i - 1].core, spokenWords[j - 1])) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  const matchedSet = new Set();
  let i = m;
  let j = n;
  while (i > 0 && j > 0) {
    if (enWordsMatch(targetTokens[i - 1].core, spokenWords[j - 1])) {
      matchedSet.add(i - 1);
      i--;
      j--;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) {
      i--;
    } else {
      j--;
    }
  }

  const results = targetTokens.map((tok, idx) => ({
    word: tok.raw,
    core: tok.core,
    matched: matchedSet.has(idx)
  }));

  return {
    score: Math.round((matchedSet.size / m) * 100),
    matchedCount: matchedSet.size,
    totalCount: m,
    results
  };
}

/**
 * Escape HTML special characters safely.
 */
export function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Cute SVG mascot for Sprout Mode (Bomi the Lamb) and Explorer Mode (Compass Crest).
 */
export function getMascotSvg(mode, mood = 'happy') {
  if (mode === 'explorer') {
    const glow = mood === 'celebrate' ? '#FFD43B' : '#38BDF8';
    return `
      <svg viewBox="0 0 80 80" class="mascot-svg" aria-hidden="true">
        <defs>
          <linearGradient id="expGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#3B5BDB"/>
            <stop offset="100%" stop-color="#0CA678"/>
          </linearGradient>
        </defs>
        <circle cx="40" cy="40" r="36" fill="url(#expGrad)"/>
        <circle cx="40" cy="40" r="29" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-dasharray="4 4" opacity="0.6"/>
        <polygon points="40,14 48,36 70,40 48,44 40,66 32,44 10,40 32,36" fill="${glow}" opacity="0.25"/>
        <polygon points="40,17 47,40 40,46 33,40" fill="#FFD43B"/>
        <polygon points="40,63 47,40 40,34 33,40" fill="#FFFFFF"/>
        <circle cx="40" cy="40" r="5" fill="#1E293B" stroke="#FFFFFF" stroke-width="2"/>
      </svg>`;
  }

  // Cute Little Lamb "Bomi" for Sprout Mode (1-3학년)
  const mouth =
    mood === 'celebrate'
      ? '<path d="M33 47 Q40 55 47 47 Z" fill="#FF6B6B"/>'
      : mood === 'encourage'
      ? '<path d="M35 48 Q40 51 45 48" stroke="#475569" stroke-width="2.5" stroke-linecap="round" fill="none"/>'
      : '<path d="M34 46 Q40 52 46 46" stroke="#475569" stroke-width="2.5" stroke-linecap="round" fill="none"/>';

  const eyes =
    mood === 'celebrate'
      ? '<path d="M29 39 Q32 35 35 39" stroke="#334155" stroke-width="2.6" stroke-linecap="round" fill="none"/><path d="M45 39 Q48 35 51 39" stroke="#334155" stroke-width="2.6" stroke-linecap="round" fill="none"/>'
      : '<circle cx="32" cy="39" r="3" fill="#334155"/><circle cx="48" cy="39" r="3" fill="#334155"/><circle cx="33" cy="38" r="1" fill="#FFF"/><circle cx="49" cy="38" r="1" fill="#FFF"/>';

  return `
    <svg viewBox="0 0 80 80" class="mascot-svg" aria-hidden="true">
      <circle cx="40" cy="40" r="37" fill="#E8F8EE"/>
      <!-- Ears -->
      <ellipse cx="18" cy="39" rx="8" ry="5" transform="rotate(-20 18 39)" fill="#FFD8C2" stroke="#E2B59A" stroke-width="1.5"/>
      <ellipse cx="62" cy="39" rx="8" ry="5" transform="rotate(20 62 39)" fill="#FFD8C2" stroke="#E2B59A" stroke-width="1.5"/>
      <!-- Fluffy wool head -->
      <circle cx="26" cy="27" r="11" fill="#FFFFFF"/>
      <circle cx="40" cy="22" r="12" fill="#FFFFFF"/>
      <circle cx="54" cy="27" r="11" fill="#FFFFFF"/>
      <circle cx="22" cy="40" r="9" fill="#FFFFFF"/>
      <circle cx="58" cy="40" r="9" fill="#FFFFFF"/>
      <!-- Face -->
      <ellipse cx="40" cy="43" rx="17" ry="15" fill="#FFF0E5"/>
      <!-- Top wool puff -->
      <circle cx="33" cy="28" r="6" fill="#FFFFFF"/>
      <circle cx="40" cy="26" r="7" fill="#FFFFFF"/>
      <circle cx="47" cy="28" r="6" fill="#FFFFFF"/>
      <!-- Sprout on head -->
      <path d="M40 16 L40 9" stroke="#2F9E66" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M40 12 C34 11 32 7 34 5 C38 6 40 9 40 12 Z" fill="#51CF66"/>
      <path d="M40 11 C46 10 48 6 46 4 C42 5 40 8 40 11 Z" fill="#8CE99A"/>
      <!-- Cheeks -->
      <circle cx="28" cy="45" r="3.5" fill="#FF9E9E" opacity="0.55"/>
      <circle cx="52" cy="45" r="3.5" fill="#FF9E9E" opacity="0.55"/>
      ${eyes}
      ${mouth}
    </svg>`;
}

/**
 * Custom Stamp SVG for each month on the Stamp Board.
 */
export function getStampSvg(emoji, color, unlocked) {
  return `
    <div class="stamp-medallion ${unlocked ? 'unlocked' : 'locked'}" style="--stamp-color: ${color}">
      <div class="stamp-ring">
        <span class="stamp-emoji">${unlocked ? emoji : '🔒'}</span>
      </div>
    </div>`;
}
