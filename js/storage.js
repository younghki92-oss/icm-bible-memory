// LocalStorage state manager + Teacher custom verse persistence & shareable link encoding

import { DEFAULT_VERSES } from './verses.js';

const STORAGE_KEY = 'icss_bible_memory_state_v1';

function todayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getDefaultState() {
  return {
    lang: 'ko',           // 'ko' | 'en'
    mode: 'sprout',       // 'sprout' (1-3학년) | 'explorer' (4-6학년)
    soundEnabled: true,
    speechRate: 0.9,      // 0.72 | 0.9 | 1.08
    fontSize: 'normal',   // 'normal' | 'large'
    stars: 0,
    xp: 0,
    quizBest: 0,
    streak: {
      count: 0,
      lastDate: null
    },
    progress: {
      // [verseId]: {
      //   ko: { steps: [], stamped: false, praise: '', bestScore: 0 },
      //   en: { steps: [], stamped: false, praise: '', bestScore: 0 },
      //   note: ''
      // }
    },
    customTexts: {
      // [verseId]: { ko: [{ num, text }], en: [{ num, text }] }
    }
  };
}

export function loadState() {
  let state = getDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state = {
        ...state,
        ...parsed,
        streak: { ...state.streak, ...(parsed.streak || {}) },
        progress: parsed.progress || {},
        customTexts: parsed.customTexts || {}
      };
    }
  } catch (_) {
    // Ignore corrupt localStorage and start fresh
  }
  return state;
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {
    // Ignore quota errors
  }
}

let bundledCustomTexts = {};

export function setBundledCustomTexts(data) {
  bundledCustomTexts = (data && typeof data === 'object') ? data : {};
}

function normalizeVerseListText(list) {
  return (list || []).map((v) => String(v.text || '').replace(/\s+/g, ' ').trim()).join(' ');
}

/**
 * Returns true if the currently displayed verse text matches our bundled data/verses.json
 * (meaning our studio neural MP3 audio files match this exact text!).
 */
export function isUsingBundledAudio(state, verseId, lang) {
  const bundled = bundledCustomTexts && bundledCustomTexts[verseId] && bundledCustomTexts[verseId][lang];
  if (!bundled || !bundled.length) return false;
  const custom = state.customTexts && state.customTexts[verseId] && state.customTexts[verseId][lang];
  if (!custom || !custom.length) return true;
  return normalizeVerseListText(custom) === normalizeVerseListText(bundled);
}

export function getVerseEntry(state, verseId) {
  const base = DEFAULT_VERSES.find((v) => v.id === verseId) || DEFAULT_VERSES[0];
  const custom = state.customTexts && state.customTexts[verseId];
  const bundled = bundledCustomTexts && bundledCustomTexts[verseId];
  const koVerses = (custom && custom.ko && custom.ko.length)
    ? custom.ko
    : (bundled && bundled.ko && bundled.ko.length)
      ? bundled.ko
      : base.ko.verses;
  const enVerses = (custom && custom.en && custom.en.length)
    ? custom.en
    : (bundled && bundled.en && bundled.en.length)
      ? bundled.en
      : base.en.verses;

  return {
    ...base,
    isCustomKo: koVerses !== base.ko.verses,
    isCustomEn: enVerses !== base.en.verses,
    ko: { ...base.ko, verses: koVerses },
    en: { ...base.en, verses: enVerses }
  };
}

export function getAllVerses(state) {
  return DEFAULT_VERSES.map((v) => getVerseEntry(state, v.id));
}

export function getVerseProgress(state, verseId) {
  if (!state.progress[verseId]) {
    state.progress[verseId] = {
      ko: { steps: [], stamped: false, praise: '', bestScore: 0 },
      en: { steps: [], stamped: false, praise: '', bestScore: 0 },
      note: ''
    };
  }
  const p = state.progress[verseId];
  if (!p.ko) p.ko = { steps: [], stamped: false, praise: '', bestScore: 0 };
  if (!p.en) p.en = { steps: [], stamped: false, praise: '', bestScore: 0 };
  return p;
}

export function recordActivityStreak(state) {
  const today = todayStr();
  if (state.streak.lastDate === today) return;

  if (state.streak.lastDate) {
    const prev = new Date(state.streak.lastDate + 'T00:00:00');
    const cur = new Date(today + 'T00:00:00');
    const diffDays = Math.round((cur - prev) / 86400000);
    if (diffDays === 1) {
      state.streak.count += 1;
    } else {
      state.streak.count = 1;
    }
  } else {
    state.streak.count = 1;
  }
  state.streak.lastDate = today;
}

export function markStepComplete(state, verseId, lang, stepNum, rewardStars = 1, rewardXp = 25) {
  const prog = getVerseProgress(state, verseId)[lang];
  const isNew = !prog.steps.includes(stepNum);
  if (isNew) {
    prog.steps.push(stepNum);
    prog.steps.sort((a, b) => a - b);
    state.stars += rewardStars;
    state.xp += rewardXp;
  } else {
    // Small bonus for repeat practice
    state.xp += 5;
  }
  recordActivityStreak(state);
  saveState(state);
  return isNew;
}

export function markStampEarned(state, verseId, lang, praise) {
  const prog = getVerseProgress(state, verseId)[lang];
  const wasStamped = prog.stamped;
  prog.stamped = true;
  prog.praise = praise;
  if (!prog.steps.includes(4)) prog.steps.push(4);
  if (!wasStamped) {
    state.stars += 3;
    state.xp += 60;
  }
  recordActivityStreak(state);
  saveState(state);
  return !wasStamped;
}

export function isVerseMastered(state, verseId, lang) {
  const p = getVerseProgress(state, verseId)[lang];
  return p.stamped || p.steps.length >= 3 || p.bestScore >= 85;
}

export function computeStats(state) {
  let masteredKo = 0;
  let masteredEn = 0;
  let masteredAny = 0;
  let bilingualCount = 0;
  let stampedCount = 0;

  for (const v of DEFAULT_VERSES) {
    const koDone = isVerseMastered(state, v.id, 'ko');
    const enDone = isVerseMastered(state, v.id, 'en');
    const prog = getVerseProgress(state, v.id);
    if (koDone) masteredKo++;
    if (enDone) masteredEn++;
    if (koDone || enDone) masteredAny++;
    if (koDone && enDone) bilingualCount++;
    if (prog.ko.stamped || prog.en.stamped) stampedCount++;
  }

  const level = Math.floor(state.xp / 150) + 1;
  const levelProgress = Math.round(((state.xp % 150) / 150) * 100);

  return {
    masteredKo,
    masteredEn,
    masteredAny,
    bilingualCount,
    stampedCount,
    level,
    levelProgress,
    badges: {
      first: masteredAny >= 1,
      streak3: state.streak.count >= 3,
      bilingual: bilingualCount >= 1,
      half: masteredAny >= 4,
      all8: masteredAny >= 8,
      quizAce: state.quizBest >= 6
    }
  };
}

/**
 * Parse teacher multi-line textarea into [{ num, text }] preserving original verse numbers.
 */
export function parseVerseLines(rawText, defaultVerses) {
  const cleanedRaw = (rawText || '')
    .replace(/\u00A0/g, ' ')
    .replace(/\d+\)/g, '')                      // Strip bskorea footnote markers like 1), 2)
    .replace(/[ㄱ-ㅎ]\)/g, '')                  // Strip Korean footnote markers like ㄱ)
    .replace(/\[[a-z0-9]{1,3}\]/gi, '')         // Strip [a], [b]
    .replace(/\(\s*[A-Z]{1,2}\s*\)/g, '');      // Strip (A), (AA)

  const lines = cleanedRaw
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  if (lines.length === 0) return null;

  // If user pasted multiple verses on a single line (e.g. "8 ... 9 ... 10 ..."), split by default verse numbers
  if (lines.length === 1 && defaultVerses && defaultVerses.length > 1) {
    const expectedNums = defaultVerses.map((v) => v.num);
    const split = splitIntoExpectedVerses(lines[0], expectedNums);
    if (split && split.length > 1) return split;
  }

  return lines.map((line, i) => {
    const match = line.match(/^(\d{1,3})[\s.:)\-절]+(.+)$/);
    if (match) {
      return { num: parseInt(match[1], 10), text: match[2].trim() };
    }
    const fallbackNum = defaultVerses[i] ? defaultVerses[i].num : (defaultVerses[0]?.num || 1) + i;
    return { num: fallbackNum, text: line };
  });
}

/**
 * Format [{ num, text }] into editable lines for Teacher Verse Editor.
 */
export function formatVerseLines(verses) {
  return (verses || []).map((v) => `${v.num} ${v.text}`).join('\n');
}

/**
 * Encode customTexts into URL-safe base64 hash for easy sharing with church families.
 */
export function encodeCustomTextsToHash(customTexts) {
  const json = JSON.stringify(customTexts || {});
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  bytes.forEach((b) => { binary += String.fromCharCode(b); });
  return '#verses=' + btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Decode customTexts from location.hash if present.
 */
export function decodeCustomTextsFromHash(hash) {
  if (!hash || !hash.startsWith('#verses=')) return null;
  try {
    let b64 = hash.slice('#verses='.length).replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const binary = atob(b64);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    if (parsed && typeof parsed === 'object') return parsed;
  } catch (_) {
    return null;
  }
  return null;
}

// ============================================================================
// Smart Bulk Bible Paste Parser (bulletproof for BibleGateway Cmd+A copy-paste
// AND Korean KakaoTalk / Word / bskorea copy-paste!)
// ============================================================================
const PASSAGE_SPECS = [
  {
    id: 'may',
    expectedNums: [8, 9, 10],
    // Strict standalone English heading (BibleGateway) OR Korean heading
    enStrict: /^(?:ephesians|eph\.?)\s*2\s*:\s*8\s*[-~–—]\s*10$/i,
    koHead: /^(?:5월\s*[-–·:/]?\s*)?(?:에베소서|엡)\s*2\s*[:장]\s*8(?:\s*[-~–—]\s*10)?(?:\s*절)?\b/i
  },
  {
    id: 'jun',
    expectedNums: [37, 38, 39],
    enStrict: /^(?:matthew|matt?\.?)\s*22\s*:\s*37\s*[-~–—]\s*39$/i,
    koHead: /^(?:6월\s*[-–·:/]?\s*)?(?:마태복음|마)\s*22\s*[:장]\s*37(?:\s*[-~–—]\s*39)?(?:\s*절)?\b/i
  },
  {
    id: 'jul',
    expectedNums: [7],
    enStrict: /^(?:1\s*samuel|1\s*sam\.?)\s*16\s*:\s*7$/i,
    koHead: /^(?:7월\s*[-–·:/]?\s*)?(?:사무엘상|삼상)\s*16\s*[:장]\s*7(?:\s*절)?\b/i
  },
  {
    id: 'aug',
    expectedNums: [9],
    enStrict: /^(?:joshua|josh\.?)\s*1\s*:\s*9$/i,
    koHead: /^(?:8월\s*[-–·:/]?\s*)?(?:여호수아|수)\s*1\s*[:장]\s*9(?:\s*절)?\b/i
  },
  {
    id: 'sep',
    expectedNums: [22],
    enStrict: /^(?:isaiah|isa\.?)\s*33\s*:\s*22$/i,
    koHead: /^(?:9월\s*[-–·:/]?\s*)?(?:이사야|사)\s*33\s*[:장]\s*22(?:\s*절)?\b/i
  },
  {
    id: 'oct',
    expectedNums: [16, 17, 18],
    enStrict: /^(?:1\s*thessalonians|1\s*thess?\.?)\s*5\s*:\s*16\s*[-~–—]\s*18$/i,
    koHead: /^(?:10월\s*[-–·:/]?\s*)?(?:데살로니가전서|살전)\s*5\s*[:장]\s*16(?:\s*[-~–—]\s*18)?(?:\s*절)?\b/i
  },
  {
    id: 'nov',
    expectedNums: [22],
    enStrict: /^(?:1\s*samuel|1\s*sam\.?)\s*15\s*:\s*22$/i,
    koHead: /^(?:11월\s*[-–·:/]?\s*)?(?:사무엘상|삼상)\s*15\s*[:장]\s*22(?:\s*절)?\b/i
  },
  {
    id: 'dec',
    expectedNums: [1],
    enStrict: /^(?:john|jn\.?)\s*1\s*:\s*1$/i,
    koHead: /^(?:12월\s*[-–·:/]?\s*)?(?:요한복음|요)\s*1\s*[:장]\s*1(?:\s*절)?\b/i
  }
];

const BOILERPLATE_LINE_RE = /^(new international version|niv|copyright|©|개역개정|대한성서공회|all rights reserved|back to top|show footnotes|compare|font size|passage options|verse numbers|red letter|cross-references|headings|strong's|audio|previous|next|bible\s*gateway|log\s*in|sign\s*in|sign\s*up|reading\s*plans|search|menu|skip to|bible\s*audio|try\s*bible|upgrade)/i;

const SECTION_END_RE = /^(read full chapter|footnotes?|cross references?|new international version\s*\(niv\)|holy bible,\s*new international|bible gateway|add parallel|view more|print|share|study this|listen to|upgrade to bible gateway|more on the niv|about us|help|store)/i;

function isKoreanText(str) {
  const ko = (str.match(/[가-힣]/g) || []).length;
  const en = (str.match(/[A-Za-z]/g) || []).length;
  return ko >= en;
}

function cleanScriptureText(str) {
  return (str || '')
    .replace(/\u00A0/g, ' ')                    // Non-breaking space -> normal space
    .replace(/\[[a-z0-9]{1,3}\]/gi, '')         // Remove footnote markers [a], [b], [aa]
    .replace(/\(\s*[A-Z]{1,2}\s*\)/g, '')       // Remove BibleGateway cross-ref markers (A), (AA), (AB)
    .replace(/\(\s*[a-z]\s*\)/g, '')            // Remove (a) markers
    .replace(/\s+([.,;:!?])/g, '$1')            // Clean stray spaces before punctuation
    .replace(/\s+/g, ' ')
    .trim();
}

function splitIntoExpectedVerses(bodyText, expectedNums) {
  const cleaned = cleanScriptureText(bodyText);
  if (!cleaned) return null;

  if (expectedNums.length === 1) {
    const num = expectedNums[0];
    // Strip leading verse/chapter number whether spaced ("7 But") or glued ("7But", "1In")
    const stripped = cleaned.replace(new RegExp(`^${num}(?:[\\s.:)절\\-]+|(?=[가-힣A-Za-z“"‘']))`), '').trim();
    return stripped ? [{ num, text: stripped }] : null;
  }

  // Multi-verse: split on expected verse numbers whether spaced ("9 not") or glued ("9not", "37“Love")
  const numPattern = expectedNums.join('|');
  const re = new RegExp(`(?:^|\\s)(${numPattern})(?:[\\s.:)절]+|(?=[가-힣A-Za-z“"‘']))`, 'g');
  const matches = [];
  let m;
  while ((m = re.exec(cleaned)) !== null) {
    const num = parseInt(m[1], 10);
    // Only accept each expected verse number in increasing order
    const lastNum = matches.length ? matches[matches.length - 1].num : -1;
    if (num > lastNum) {
      matches.push({ num, start: m.index, textStart: re.lastIndex });
    }
  }

  if (matches.length >= 2) {
    const out = [];
    for (let i = 0; i < matches.length; i++) {
      const end = i + 1 < matches.length ? matches[i + 1].start : cleaned.length;
      const chunk = cleaned.slice(matches[i].textStart, end).trim();
      if (chunk) out.push({ num: matches[i].num, text: chunk });
    }
    if (out.length > 0) return out;
  }

  const stripped = cleaned.replace(new RegExp(`^${expectedNums[0]}(?:[\\s.:)절\\-]+|(?=[가-힣A-Za-z“"‘']))`), '').trim();
  return stripped ? [{ num: expectedNums[0], text: stripped }] : null;
}

function matchHeadingLine(line) {
  // Never treat cross-references ("John 1:1 : Ge 1:1") or "in all English translations" or multi-ref semicolon lines as headings
  if (/in all english translations/i.test(line)) return null;
  if (/\d+\s*:\s*\d+\s*:\s*/.test(line)) return null;
  if (line.includes(';') && (line.match(/\d+\s*:\s*\d+/g) || []).length >= 2) return null;

  // Strip optional trailing "(NIV)" or "(개역개정)" for strict check
  const bare = line.replace(/\s*\(?\s*(?:niv|new international version|개역개정)\s*\)?\s*$/i, '').trim();

  for (const spec of PASSAGE_SPECS) {
    // 1. Exact standalone English heading (e.g., "Ephesians 2:8-10", "John 1:1")
    if (spec.enStrict.test(bare)) {
      return { spec, afterRef: '', kind: 'enStrict' };
    }
    // 2. Korean heading (standalone OR inline with verse text on the same line)
    if (spec.koHead.test(line)) {
      const afterRef = line
        .replace(spec.koHead, '')
        .replace(/^\s*(?:\(?\s*개역개정\s*\)?)?\s*[-–:/]?\s*/i, '')
        .trim();
      return { spec, afterRef, kind: 'koHead' };
    }
  }

  // 3. Inline English heading WITH verse text on same line (e.g. "John 1:1 In the beginning...")
  //    Reject BibleGateway footnotes like "Ephesians 2:8 Or ..." or "1 Samuel 16:7 Hebrew ..."
  if (!/\b(Or|Greek|Hebrew|Aramaic|Septuagint|Masoretic|See|Compare)\b/.test(line)) {
    for (const spec of PASSAGE_SPECS) {
      const inlineRe = new RegExp(spec.enStrict.source.replace(/\$$/, '') + '\\s+(.+)$', 'i');
      const m = line.match(inlineRe);
      if (m && m[1] && m[1].trim().length >= 12) {
        return { spec, afterRef: m[1].trim(), kind: 'enInline' };
      }
    }
  }

  return null;
}

/**
 * Parse a bulk pasted block — including full-page Cmd+A -> Cmd+C from BibleGateway
 * OR a Korean KakaoTalk/Word verse list — and map cleanly to May–Dec slots.
 */
export function parseBulkBiblePaste(rawText) {
  const lines = (rawText || '').replace(/\u00A0/g, ' ').split(/\r?\n/);
  const sections = [];
  let current = null;
  let inNotesBlock = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Entering Footnotes / Cross references section -> ignore lines until next exact passage heading
    if (/^(footnotes?|cross references?)$/i.test(line)) {
      inNotesBlock = true;
      current = null;
      continue;
    }

    // Hard section end markers (Read full chapter, Copyright footer, etc.)
    if (SECTION_END_RE.test(line) || /in all english translations/i.test(line)) {
      current = null;
      continue;
    }

    if (BOILERPLATE_LINE_RE.test(line)) continue;
    if (/^[a-z]\.\s+/i.test(line)) continue;

    const heading = matchHeadingLine(line);
    if (heading) {
      // While inside a Footnotes/Cross-references block, only exit on a true standalone heading
      if (inNotesBlock && heading.kind === 'enInline') continue;
      inNotesBlock = false;
      current = { spec: heading.spec, lines: [] };
      if (heading.afterRef && heading.afterRef.length >= 4 && !BOILERPLATE_LINE_RE.test(heading.afterRef)) {
        current.lines.push(heading.afterRef);
      }
      sections.push(current);
      continue;
    }

    if (inNotesBlock || !current) continue;

    // Skip BibleGateway pericope sub-headings (e.g., "The Greatest Commandment", "The Word Became Flesh")
    if (
      /^[A-Z][A-Za-z\s,'’\-]{2,52}$/.test(line) &&
      !/[.!?]$/.test(line) &&
      !/^\d+/.test(line) &&
      current.lines.length === 0
    ) {
      continue;
    }

    // Skip isolated chapter nav links like "Ephesians 1", "Ephesians 3", "John 2"
    if (/^(?:1\s*Samuel|1\s*Thessalonians|Ephesians|Matthew|Joshua|Isaiah|John)\s+\d+$/i.test(line)) {
      current = null;
      continue;
    }

    current.lines.push(line);
  }

  const updates = {};
  const bestRank = {};

  for (const sec of sections) {
    const joined = sec.lines.join(' ').trim();
    if (!joined || joined.length < 10) continue;
    const lang = isKoreanText(joined) ? 'ko' : 'en';
    const startsWithExpectedNum = new RegExp(`^${sec.spec.expectedNums[0]}(?:[\\s\\u00A0.:)절]|(?=[가-힣A-Za-z“"‘']))`).test(joined);
    const parsedVerses = splitIntoExpectedVerses(joined, sec.spec.expectedNums);
    if (parsedVerses && parsedVerses.length > 0) {
      const rank = (startsWithExpectedNum ? 100 : 10) + Math.min(50, parsedVerses.length * 10);
      const key = `${sec.spec.id}:${lang}`;
      // Prefer a section starting with the actual verse number; tie-break by first occurrence
      if (bestRank[key] === undefined || rank > bestRank[key]) {
        bestRank[key] = rank;
        if (!updates[sec.spec.id]) updates[sec.spec.id] = {};
        updates[sec.spec.id][lang] = parsedVerses;
      }
    }
  }

  let matchedCount = 0;
  Object.values(updates).forEach((u) => {
    if (u.ko) matchedCount++;
    if (u.en) matchedCount++;
  });

  return { updates, matchedCount };
}
