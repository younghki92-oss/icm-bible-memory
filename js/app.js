// 국제어린이주일학교 하반기 말씀 암송 (초등학생용 초간단 버전 + 음성 인식 채점)

import { DEFAULT_VERSES, GLOSSARY } from './verses.js';
import {
  loadState,
  saveState,
  setBundledCustomTexts,
  getAllVerses,
  getVerseEntry,
  parseVerseLines,
  formatVerseLines,
  parseBulkBiblePaste,
  encodeCustomTextsToHash,
  decodeCustomTextsFromHash
} from './storage.js';
import { playTap, playCorrect, playSoftOops, playCelebrate, launchConfetti } from './sound.js';
import {
  speakVerse,
  speakSingleWord,
  stopSpeaking,
  isVoiceRecognitionSupported,
  startVoiceCheck,
  stopVoiceCheck
} from './speech.js';
import {
  maskWord,
  normalizeForCompare,
  tokenizeWords,
  buildPhraseChunks,
  pickBlankIndices,
  shuffleArray,
  evaluateSpokenRecitation,
  escapeHtml
} from './utils.js';

// ============================================================================
// State
// ============================================================================
const state = loadState();
if (!state.starsMap) state.starsMap = {}; // { [verseId]: { ko: [1,2,3,4], en: [1,2,3,4] } }

// Import shared class verses from URL hash if present
const sharedFromHash = decodeCustomTextsFromHash(window.location.hash);
let showImportedToast = false;
if (sharedFromHash && Object.keys(sharedFromHash).length > 0) {
  state.customTexts = { ...state.customTexts, ...sharedFromHash };
  saveState(state);
  try {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  } catch (_) {}
  showImportedToast = true;
}

const ui = {
  screen: 'home',       // 'home' | 'practice'
  verseId: 'may',
  tab: 'read',          // 'read' | 'blocks' | 'blanks' | 'speak'
  scope: 'all',         // 'all' | 0 | 1 | 2
  speakingMode: null,   // null | 'normal' | 'slow'
  hideLevel: 0,         // 0: show all, 1: hide some, 2: initials/first-letter, 3: hide all
  showWordGuide: true,
  activeGlossKey: null,
  peekedSet: new Set(),
  hideIndices: new Set(),
  puzzle: null,
  blanks: null,
  speak: {
    guideMode: 'hide',  // 'hide' | 'hint' | 'show'
    listening: false,
    transcript: '',
    result: null,
    errorMsg: ''
  },
  editorOpen: false
};

const TEXT = {
  ko: {
    title: '말씀 암송',
    sub: '국제어린이주일학교 (5–12월)',
    back: '← 목록',
    homeTitle: '암송할 말씀을 골라보세요!',
    homeSub: '한국어 개역개정 · English NIV 전환 가능',
    doneSummary: (n) => `완료한 말씀: ${n} / 8`,
    editVersesBtn: '✏️ 개역개정·NIV 본문 입력',
    allScope: '전체',
    tabRead: '읽기·듣기',
    tabBlocks: '순서',
    tabBlanks: '빈칸',
    tabSpeak: '말하기',
    listen: '보통 듣기',
    listenSlow: '천천히 듣기',
    stop: '멈추기',
    bulkTitle: '⚡ 한 번에 통째로 붙여넣기 (자동 분류)',
    bulkDesc: 'NIV 8구절을 한 페이지로 열어 전체 복사 후 붙여넣거나, 카톡·문서에 있는 개역개정 8구절을 통째로 붙여넣으면 자동으로 월별 칸에 채워져요!',
    openAllNiv: '🌐 NIV 8구절 한 번에 열기',
    bulkPlaceholder: '여기에 복사한 NIV 또는 개역개정 구절을 통째로 붙여넣으세요...',
    bulkApplyBtn: '✨ 자동으로 채우기',
    bulkApplied: (n) => `${n}개 구절을 자동으로 채웠어요! 아래 "저장하기"를 눌러주세요.`,
    bulkNone: '구절 제목(예: 에베소서 2:8-10 또는 Ephesians 2:8-10)을 함께 복사해서 붙여넣어 주세요!',
    openKoBible: '📖 개역개정 열기',
    hide0: '👀 다 보기',
    hide1: '🌤️ 일부 가리기',
    hide2: '🔤 초성 힌트',
    hide3: '🙈 다 가리기',
    peekTip: '가려진 단어를 톡 누르면 살짝 볼 수 있어요!',
    wordGuideTitle: '💡 쉬운 단어 풀이',
    wordGuideShow: '💡 쉬운 단어 풀이 보기',
    wordGuideHide: '숨기기',
    wordGuideTapTip: '점선 단어를 누르면 뜻이 반짝여요!',
    readCompleteBtn: '⭐ 다 읽었어요!',
    readDoneToast: '잘 읽었어요! 별 1개 획득 ⭐',
    puzzleTip: '아래 말씀 블록을 순서대로 눌러 보세요!',
    hintBtn: '💡 힌트',
    retryBtn: '🔄 다시',
    puzzleDone: '우와! 순서를 완벽하게 맞췄어요! ⭐',
    toBlanks: '다음: 빈칸 채우기 →',
    blanksTip: '반짝이는 빈칸에 알맞은 단어를 골라 보세요!',
    blanksDone: '최고예요! 빈칸을 모두 채웠어요! ⭐',
    toSpeak: '다음: 소리 내어 암송하기 →',
    // Speak tab
    speakHide: '🙈 안 보고',
    speakHint: '🔤 초성 힌트',
    speakShow: '👀 보고 읽기',
    speakPrompt: '아래 마이크 버튼을 누르고 큰 소리로 암송해 보세요!',
    micStart: '🎤 누르고 암송 시작',
    micStop: '⏹ 다 외웠어요! 채점하기',
    listeningNow: '듣고 있어요... 또박또박 말해 보세요!',
    heardPrefix: '방금 들린 말',
    speakGreat: '와우! 정말 정확하게 암송했어요! ⭐',
    speakKeepGoing: '아주 잘했어요! 빨간 단어를 톡 눌러 들어보고 다시 도전해 봐요!',
    legendOk: '🟢 맞은 단어',
    legendMiss: '🔴 틀리거나 빠진 단어 (누르면 읽어줘요!)',
    mySpokenLabel: '내가 말한 내용',
    speakRetry: '🔄 다시 말해보기',
    errUnsupported: '이 브라우저에서는 음성 인식을 지원하지 않아요. 크롬(Chrome)이나 사파리(Safari)에서 열어 주세요!',
    errPermission: '마이크 권한을 허용해 주세요! (주소창 왼쪽 아이콘에서 마이크 허용)',
    errEmpty: '목소리가 잘 안 들렸어요. 마이크 가까이에서 조금 더 크게 말해 볼까요?',
    errNetwork: '음성 인식은 인터넷 연결이 필요해요.',
    // Editor
    editorTitle: '개역개정 / NIV 본문 입력',
    editorDesc: '개역개정과 NIV 본문을 붙여넣고 저장하면 모든 게임과 듣기·음성 채점에 바로 적용돼요. 여러 절은 줄바꿈으로 구분해 주세요.',
    koLabel: '한국어 (개역개정)',
    enLabel: 'English (NIV)',
    shareBtn: '🔗 공유 링크 복사',
    saveBtn: '저장하기',
    cancelBtn: '닫기',
    savedToast: '본문이 저장되었어요!',
    copiedToast: '공유 링크를 복사했어요! 단톡방에 붙여넣어 공유하세요.',
    importedToast: '공유된 말씀 본문을 불러왔어요!'
  },
  en: {
    title: 'Bible Memory',
    sub: 'ICM (May–Dec)',
    back: '← Verses',
    homeTitle: 'Pick a verse to practice!',
    homeSub: 'Switch between English NIV & Korean anytime',
    doneSummary: (n) => `Mastered: ${n} / 8`,
    editVersesBtn: '✏️ Edit NIV / Korean Text',
    allScope: 'All',
    tabRead: 'Read',
    tabBlocks: 'Blocks',
    tabBlanks: 'Blanks',
    tabSpeak: 'Speak',
    listen: 'Normal',
    listenSlow: 'Slow',
    stop: 'Stop',
    bulkTitle: '⚡ Paste All 8 Verses at Once (Auto-Fill)',
    bulkDesc: 'Open all 8 NIV verses on one page, copy & paste below (or paste Korean verses too) to auto-fill every month!',
    openAllNiv: '🌐 Open All 8 NIV Verses',
    bulkPlaceholder: 'Paste copied NIV or Korean verses here...',
    bulkApplyBtn: '✨ Auto-Fill Boxes',
    bulkApplied: (n) => `Auto-filled ${n} passage(s)! Tap Save below.`,
    bulkNone: 'Include the reference headings (e.g., Ephesians 2:8-10) when pasting.',
    openKoBible: '📖 Open Korean Bible',
    hide0: '👀 Show All',
    hide1: '🌤️ Hide Some',
    hide2: '🔤 First Letters',
    hide3: '🙈 Hide All',
    peekTip: 'Tap any hidden word to peek!',
    wordGuideTitle: '💡 Easy Word Helper',
    wordGuideShow: '💡 Show Word Helper',
    wordGuideHide: 'Hide',
    wordGuideTapTip: 'Tap underlined words to highlight their meaning!',
    readCompleteBtn: '⭐ I Read It!',
    readDoneToast: 'Great reading! Earned a Star ⭐',
    puzzleTip: 'Tap the blocks in order to build the verse!',
    hintBtn: '💡 Hint',
    retryBtn: '🔄 Reset',
    puzzleDone: 'Awesome! You built the verse! ⭐',
    toBlanks: 'Next: Fill Blanks →',
    blanksTip: 'Pick the word that fits the glowing blank!',
    blanksDone: 'Amazing! You filled every blank! ⭐',
    toSpeak: 'Next: Speak & Check →',
    // Speak tab
    speakHide: '🙈 Memory',
    speakHint: '🔤 First Letters',
    speakShow: '👀 Read Aloud',
    speakPrompt: 'Tap the mic button below and say the verse out loud!',
    micStart: '🎤 Tap & Recite',
    micStop: '⏹ Done! Check Now',
    listeningNow: 'Listening... Speak clearly!',
    heardPrefix: 'Heard so far',
    speakGreat: 'Awesome! You recited it so clearly! ⭐',
    speakKeepGoing: 'Great try! Tap any red word to hear it, then try again!',
    legendOk: '🟢 Correct',
    legendMiss: '🔴 Missed / Wrong (Tap to hear!)',
    mySpokenLabel: 'What you said',
    speakRetry: '🔄 Try Again',
    errUnsupported: 'Voice check is not supported in this browser. Please open in Chrome or Safari!',
    errPermission: 'Please allow microphone access in your browser settings.',
    errEmpty: 'We could not hear you clearly. Try speaking a bit louder!',
    errNetwork: 'Voice recognition needs an internet connection.',
    // Editor
    editorTitle: 'Edit Korean (개역개정) & English (NIV)',
    editorDesc: 'Paste official NIV and Korean texts below. Put each verse on a new line—all games, audio, and voice check update automatically!',
    koLabel: 'Korean (개역개정)',
    enLabel: 'English (NIV)',
    shareBtn: '🔗 Copy Share Link',
    saveBtn: 'Save',
    cancelBtn: 'Close',
    savedToast: 'Verses saved!',
    copiedToast: 'Share link copied! Send it to families.',
    importedToast: 'Shared verses loaded!'
  }
};

const t = (key) => TEXT[state.lang][key];

function getStars(verseId, lang = state.lang) {
  if (!state.starsMap[verseId]) state.starsMap[verseId] = { ko: [], en: [] };
  if (!state.starsMap[verseId][lang]) state.starsMap[verseId][lang] = [];
  return state.starsMap[verseId][lang];
}

function awardStar(verseId, starNum) {
  const arr = getStars(verseId, state.lang);
  if (!arr.includes(starNum)) {
    arr.push(starNum);
    arr.sort();
    saveState(state);
    return true;
  }
  return false;
}

function renderStarsStr(arr) {
  return [1, 2, 3, 4].map((n) => (arr.includes(n) ? '⭐' : '☆')).join('');
}

function showToast(msg) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  root.innerHTML = `<div class="toast">${escapeHtml(msg)}</div>`;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => { root.innerHTML = ''; }, 2600);
}

// ============================================================================
// Verse Scope & Session Builders
// ============================================================================
function getScopedData() {
  const entry = getVerseEntry(state, ui.verseId);
  const ld = entry[state.lang];
  let verses = ld.verses;
  if (ui.scope !== 'all' && ld.verses[ui.scope]) {
    verses = [ld.verses[ui.scope]];
  }
  const text = verses.map((v) => v.text).join(' ');
  return { entry, ld, verses, text };
}

function getPoolWords(lang) {
  const words = [];
  for (const item of getAllVerses(state)) {
    for (const v of item[lang].verses) {
      tokenizeWords(v.text).forEach((tok) => {
        if (tok.core) words.push(tok.core);
      });
    }
  }
  return words;
}

function pickThreeChoices(answer, lang, pool) {
  const normAns = normalizeForCompare(answer, lang);
  const used = new Set([normAns]);
  const extras = [];
  const candidates = shuffleArray(pool).filter((w) => {
    const nw = normalizeForCompare(w, lang);
    if (!nw || used.has(nw)) return false;
    return lang === 'en' ? nw.length >= 3 : nw.length >= 2;
  });
  candidates.sort((a, b) => Math.abs(a.length - answer.length) - Math.abs(b.length - answer.length));
  for (const w of candidates) {
    const nw = normalizeForCompare(w, lang);
    if (!used.has(nw)) {
      used.add(nw);
      extras.push(w);
      if (extras.length === 2) break;
    }
  }
  return shuffleArray([answer, ...extras]);
}

function stopAudioAndMic() {
  stopSpeaking();
  stopVoiceCheck(false);
  ui.speakingMode = null;
  ui.speak.listening = false;
}

function initTabState() {
  stopAudioAndMic();
  ui.peekedSet = new Set();
  ui.activeGlossKey = null;

  const { ld } = getScopedData();
  if ((ui.tab === 'blocks' || ui.tab === 'blanks') && ui.scope === 'all' && ld.verses.length > 1) {
    ui.scope = 0;
  }

  const { text } = getScopedData();

  if (ui.tab === 'read') {
    const tokens = tokenizeWords(text);
    ui.hideIndices = new Set(pickBlankIndices(tokens, state.lang, 0.35, 2, Math.max(2, Math.floor(tokens.length * 0.4))));
  }

  if (ui.tab === 'blocks') {
    const chunks = buildPhraseChunks(text, state.lang);
    let bank = shuffleArray(chunks.map((c, i) => ({ id: i, text: c, used: false })));
    if (bank.length > 1 && bank.every((b, i) => b.id === i)) {
      [bank[0], bank[1]] = [bank[1], bank[0]];
    }
    ui.puzzle = { chunks, bank, placed: [], hintId: null, shakeId: null, done: false };
  }

  if (ui.tab === 'blanks') {
    const tokens = tokenizeWords(text);
    const blankIndices = pickBlankIndices(tokens, state.lang, 0.3, 2, 4);
    const pool = getPoolWords(state.lang);
    const choicesMap = {};
    blankIndices.forEach((bi) => {
      choicesMap[bi] = pickThreeChoices(tokens[bi].core, state.lang, pool);
    });
    ui.blanks = {
      tokens,
      blankIndices,
      selectedIdx: blankIndices[0] ?? null,
      filled: {},
      choicesMap,
      wrongWord: null,
      done: false
    };
  }

  if (ui.tab === 'speak') {
    ui.speak = {
      guideMode: ui.speak.guideMode || 'hide',
      listening: false,
      transcript: '',
      result: null,
      errorMsg: ''
    };
  }
}

// ============================================================================
// Topbar Renderer
// ============================================================================
function renderTopbar() {
  document.documentElement.lang = state.lang;
  const bar = document.getElementById('topbar');

  const leftHtml = ui.screen === 'home'
    ? `
      <div class="topbar-left">
        <img src="./icons/icon.svg" alt="" class="app-logo" />
        <div>
          <h1 class="app-title">${escapeHtml(t('title'))}</h1>
          <div class="app-sub">${escapeHtml(t('sub'))}</div>
        </div>
      </div>`
    : `<button class="back-btn" id="btn-go-home">${escapeHtml(t('back'))}</button>`;

  bar.innerHTML = `
    ${leftHtml}
    <div class="lang-toggle" role="group" aria-label="Language toggle">
      <button class="lang-btn ${state.lang === 'ko' ? 'active' : ''}" data-lang="ko">한국어</button>
      <button class="lang-btn ${state.lang === 'en' ? 'active' : ''}" data-lang="en">English</button>
    </div>
  `;

  const backBtn = bar.querySelector('#btn-go-home');
  if (backBtn) {
    backBtn.onclick = () => {
      stopAudioAndMic();
      playTap(true);
      ui.screen = 'home';
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  }

  bar.querySelectorAll('[data-lang]').forEach((btn) => {
    btn.onclick = () => {
      const next = btn.dataset.lang;
      if (state.lang === next) return;
      stopAudioAndMic();
      playTap(true);
      state.lang = next;
      saveState(state);
      if (ui.screen === 'practice') initTabState();
      render();
    };
  });
}

// ============================================================================
// Screen 1: Home (8 Clean Month Cards)
// ============================================================================
function renderHome() {
  const verses = getAllVerses(state);
  const doneCount = verses.filter((v) => getStars(v.id).length >= 3).length;
  const main = document.getElementById('main');

  main.innerHTML = `
    <div class="home-intro">
      <h2>${escapeHtml(t('homeTitle'))}</h2>
      <p>${escapeHtml(t('homeSub'))}</p>
    </div>

    <div class="month-grid">
      ${verses.map((v) => {
        const ld = v[state.lang];
        const stars = getStars(v.id);
        const allDone = stars.length === 4;
        return `
          <button class="month-card ${allDone ? 'all-done' : ''}" data-open="${v.id}">
            <div class="month-top">
              <span class="month-badge" style="background:${v.softBg}; color:${v.color};">
                ${v.emoji} ${escapeHtml(ld.monthLabel)}
              </span>
              <span class="month-stars">${renderStarsStr(stars)}</span>
            </div>
            <div class="month-ref">${escapeHtml(ld.ref)}</div>
            <div class="month-theme">${escapeHtml(ld.theme)}</div>
          </button>
        `;
      }).join('')}
    </div>

    <div class="home-footer">
      <span>🌟 ${escapeHtml(t('doneSummary')(doneCount))}</span>
      <button class="link-btn" id="btn-open-editor">${escapeHtml(t('editVersesBtn'))}</button>
    </div>
  `;

  main.querySelectorAll('[data-open]').forEach((card) => {
    card.onclick = () => {
      playTap(true);
      ui.verseId = card.dataset.open;
      ui.screen = 'practice';
      ui.tab = 'read';
      ui.scope = 'all';
      ui.hideLevel = 0;
      initTabState();
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  });

  main.querySelector('#btn-open-editor').onclick = () => {
    ui.editorOpen = true;
    renderModal();
  };
}

// ============================================================================
// Screen 2: Practice (4 Clean Tabs: Read, Blocks, Blanks, Speak)
// ============================================================================
function renderPractice() {
  const { entry, ld } = getScopedData();
  const stars = getStars(entry.id);
  const main = document.getElementById('main');

  main.innerHTML = `
    <div class="practice-head">
      <span class="month-badge" style="background:${entry.softBg}; color:${entry.color};">
        ${entry.emoji} ${escapeHtml(ld.monthLabel)} · ${state.lang === 'ko' ? '개역개정' : 'NIV'}
      </span>
      <h2 class="practice-ref">${escapeHtml(ld.ref)}</h2>
      <div class="practice-stars">${renderStarsStr(stars)}</div>
    </div>

    ${ld.verses.length > 1 ? `
      <div class="scope-row">
        <button class="pill ${ui.scope === 'all' ? 'active' : ''}" data-scope="all">${escapeHtml(t('allScope'))}</button>
        ${ld.verses.map((v, idx) => `
          <button class="pill ${ui.scope === idx ? 'active' : ''}" data-scope="${idx}">
            ${state.lang === 'ko' ? `${v.num}절` : `v.${v.num}`}
          </button>
        `).join('')}
      </div>
    ` : ''}

    <div class="mode-tabs">
      <button class="mode-tab ${ui.tab === 'read' ? 'active' : ''} ${stars.includes(1) ? 'done' : ''}" data-tab="read">
        <span class="tab-ico">📖</span>
        <span>${escapeHtml(t('tabRead'))}</span>
      </button>
      <button class="mode-tab ${ui.tab === 'blocks' ? 'active' : ''} ${stars.includes(2) ? 'done' : ''}" data-tab="blocks">
        <span class="tab-ico">🧩</span>
        <span>${escapeHtml(t('tabBlocks'))}</span>
      </button>
      <button class="mode-tab ${ui.tab === 'blanks' ? 'active' : ''} ${stars.includes(3) ? 'done' : ''}" data-tab="blanks">
        <span class="tab-ico">✏️</span>
        <span>${escapeHtml(t('tabBlanks'))}</span>
      </button>
      <button class="mode-tab ${ui.tab === 'speak' ? 'active' : ''} ${stars.includes(4) ? 'done' : ''}" data-tab="speak">
        <span class="tab-ico">🎤</span>
        <span>${escapeHtml(t('tabSpeak'))}</span>
      </button>
    </div>

    <div id="stage"></div>
  `;

  main.querySelectorAll('[data-scope]').forEach((btn) => {
    btn.onclick = () => {
      playTap(true);
      ui.scope = btn.dataset.scope === 'all' ? 'all' : parseInt(btn.dataset.scope, 10);
      initTabState();
      renderPractice();
    };
  });

  main.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.onclick = () => {
      playTap(true);
      ui.tab = btn.dataset.tab;
      if (ui.tab === 'read') ui.scope = 'all';
      initTabState();
      renderPractice();
    };
  });

  const stage = main.querySelector('#stage');
  if (ui.tab === 'read') renderReadStage(stage);
  else if (ui.tab === 'blocks') renderBlocksStage(stage);
  else if (ui.tab === 'blanks') renderBlanksStage(stage);
  else renderSpeakStage(stage);
}

function findGlossaryMatch(coreWord, lang, verseId) {
  const dict = GLOSSARY[lang] || {};
  const clean = normalizeForCompare(coreWord, lang);
  if (!clean) return null;

  // Keep John 1:1 special '말씀' / 'Word' definition scoped to December (John 1:1)
  if ((clean.startsWith('말씀') || clean === 'word') && verseId !== 'dec') {
    return null;
  }

  if (dict[clean]) return { key: clean, def: dict[clean] };

  if (lang === 'ko') {
    if (/^뜻($|을|이|은|에|으로|이니)/.test(clean) && dict['뜻']) {
      return { key: '뜻', def: dict['뜻'] };
    }
    const keys = Object.keys(dict).filter((k) => k.length >= 2).sort((a, b) => b.length - a.length);
    for (const k of keys) {
      if (k === '말씀' && verseId !== 'dec') continue;
      if (clean.startsWith(k)) return { key: k, def: dict[k] };
    }
  }
  return null;
}

// --- Tab 1: Read, Natural Voice Listen, Easy Word Helper & Progressive Hiding ---
function renderReadStage(stage) {
  const { entry, ld, verses } = getScopedData();

  const foundGlossary = [];
  const seenKeys = new Set();
  const guideVisible = ui.hideLevel === 0 && ui.showWordGuide;

  let globalWordIdx = 0;
  const verseHtml = verses.map((v) => {
    const tokens = tokenizeWords(v.text);
    const wordsHtml = tokens.map((tok) => {
      const idx = globalWordIdx++;
      if (ui.hideLevel === 0) {
        const gm = findGlossaryMatch(tok.core, state.lang, entry.id);
        if (gm) {
          if (!seenKeys.has(gm.key)) {
            seenKeys.add(gm.key);
            foundGlossary.push({ key: gm.key, display: tok.core, def: gm.def });
          }
          const isAct = ui.activeGlossKey === gm.key;
          return `${escapeHtml(tok.prefix)}<span class="gloss-hit ${isAct ? 'active' : ''}" data-gkey="${escapeHtml(gm.key)}">${escapeHtml(tok.core)}</span>${escapeHtml(tok.suffix)}`;
        }
        return escapeHtml(tok.raw);
      }

      const shouldHide = ui.hideLevel >= 2 || ui.hideIndices.has(idx);
      if (!shouldHide) return escapeHtml(tok.raw);

      const peeked = ui.peekedSet.has(idx);
      if (peeked) {
        return `<span class="mask-token peeked-word" data-peek="${idx}">${escapeHtml(tok.raw)}</span>`;
      }

      const masked = ui.hideLevel === 3
        ? '···'
        : `${tok.prefix}${maskWord(tok.core, state.lang)}${tok.suffix}`;

      return `<span class="mask-token hidden-word" data-peek="${idx}">${escapeHtml(masked)}</span>`;
    }).join(' ');
    return `<span class="v-num">${v.num}</span>${wordsHtml}`;
  }).join('<br/>');

  const hasGuideContent = Boolean(ld.context || foundGlossary.length > 0);
  const showSideCard = guideVisible && hasGuideContent;

  stage.innerHTML = `
    <div class="audio-row">
      <button class="btn ${ui.speakingMode === 'normal' ? 'btn-gold' : 'btn-primary'}" style="flex:1;" id="btn-listen-normal">
        ${ui.speakingMode === 'normal' ? '⏹ ' + escapeHtml(t('stop')) : '🔊 ' + escapeHtml(t('listen'))}
      </button>
      <button class="btn ${ui.speakingMode === 'slow' ? 'btn-gold' : 'btn-outline'}" style="flex:1;" id="btn-listen-slow">
        ${ui.speakingMode === 'slow' ? '⏹ ' + escapeHtml(t('stop')) : '🐢 ' + escapeHtml(t('listenSlow'))}
      </button>
    </div>

    ${ui.hideLevel === 0 && hasGuideContent && !ui.showWordGuide ? `
      <div class="guide-toggle-row">
        <button class="link-btn" id="btn-show-guide">${escapeHtml(t('wordGuideShow'))}</button>
      </div>
    ` : ''}

    <div class="read-layout ${showSideCard ? 'with-guide' : ''}">
      <div class="verse-card">
        <div class="verse-body">${verseHtml}</div>
        ${ui.hideLevel === 0 && foundGlossary.length > 0 ? `
          <div style="font-size:0.78rem; color:var(--muted); margin-top:12px; font-weight:700;">✨ ${escapeHtml(t('wordGuideTapTip'))}</div>
        ` : ''}
      </div>

      ${showSideCard ? `
        <aside class="word-guide-card" aria-label="Word explanations">
          <div class="word-guide-head">
            <h3 class="word-guide-title">${escapeHtml(t('wordGuideTitle'))}</h3>
            <button class="link-btn" style="padding:3px 9px; font-size:0.74rem;" id="btn-hide-guide">${escapeHtml(t('wordGuideHide'))}</button>
          </div>
          ${ld.context ? `<div class="easy-summary">${escapeHtml(ld.context)}</div>` : ''}
          ${foundGlossary.length > 0 ? `
            <div class="gloss-list">
              ${foundGlossary.map((g) => `
                <button class="gloss-item ${ui.activeGlossKey === g.key ? 'active' : ''}" data-gcard="${escapeHtml(g.key)}">
                  <span class="gloss-term">${escapeHtml(g.key)}</span>
                  <div class="gloss-def">${escapeHtml(g.def)}</div>
                </button>
              `).join('')}
            </div>
          ` : ''}
        </aside>
      ` : ''}
    </div>

    <div class="hide-bar">
      <button class="hide-btn ${ui.hideLevel === 0 ? 'active' : ''}" data-hide="0">${escapeHtml(t('hide0'))}</button>
      <button class="hide-btn ${ui.hideLevel === 1 ? 'active' : ''}" data-hide="1">${escapeHtml(t('hide1'))}</button>
      <button class="hide-btn ${ui.hideLevel === 2 ? 'active' : ''}" data-hide="2">${escapeHtml(t('hide2'))}</button>
      <button class="hide-btn ${ui.hideLevel === 3 ? 'active' : ''}" data-hide="3">${escapeHtml(t('hide3'))}</button>
    </div>

    ${ui.hideLevel > 0 ? `<p class="tip-line">💡 ${escapeHtml(t('peekTip'))}</p>` : ''}

    <button class="btn btn-gold btn-block" id="btn-read-star">${escapeHtml(t('readCompleteBtn'))}</button>
  `;

  const startPlay = (mode) => {
    if (ui.speakingMode === mode) {
      stopSpeaking();
      ui.speakingMode = null;
      renderReadStage(stage);
      return;
    }
    ui.speakingMode = mode;
    renderReadStage(stage);
    const hasUserOverride = Boolean(state.customTexts && state.customTexts[entry.id] && state.customTexts[entry.id][state.lang]);
    speakVerse(verses, state.lang, mode === 'slow', () => {
      ui.speakingMode = null;
      if (ui.screen === 'practice' && ui.tab === 'read') renderReadStage(stage);
    }, { verseId: entry.id, scope: ui.scope, hasUserOverride });
  };

  stage.querySelector('#btn-listen-normal').onclick = () => startPlay('normal');
  stage.querySelector('#btn-listen-slow').onclick = () => startPlay('slow');

  const showGuideBtn = stage.querySelector('#btn-show-guide');
  if (showGuideBtn) {
    showGuideBtn.onclick = () => {
      playTap(true);
      ui.showWordGuide = true;
      renderReadStage(stage);
    };
  }
  const hideGuideBtn = stage.querySelector('#btn-hide-guide');
  if (hideGuideBtn) {
    hideGuideBtn.onclick = () => {
      playTap(true);
      ui.showWordGuide = false;
      renderReadStage(stage);
    };
  }

  stage.querySelectorAll('[data-gkey]').forEach((el) => {
    el.onclick = () => {
      playTap(true);
      const key = el.dataset.gkey;
      ui.activeGlossKey = ui.activeGlossKey === key ? null : key;
      ui.showWordGuide = true;
      renderReadStage(stage);
      if (ui.activeGlossKey) {
        const card = stage.querySelector(`[data-gcard="${CSS.escape(ui.activeGlossKey)}"]`);
        if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    };
  });

  stage.querySelectorAll('[data-gcard]').forEach((el) => {
    el.onclick = () => {
      playTap(true);
      const key = el.dataset.gcard;
      ui.activeGlossKey = ui.activeGlossKey === key ? null : key;
      renderReadStage(stage);
    };
  });

  stage.querySelectorAll('[data-hide]').forEach((btn) => {
    btn.onclick = () => {
      playTap(true);
      ui.hideLevel = parseInt(btn.dataset.hide, 10);
      ui.peekedSet = new Set();
      ui.activeGlossKey = null;
      renderReadStage(stage);
    };
  });

  stage.querySelectorAll('[data-peek]').forEach((el) => {
    el.onclick = () => {
      playTap(true);
      const idx = parseInt(el.dataset.peek, 10);
      if (ui.peekedSet.has(idx)) ui.peekedSet.delete(idx);
      else ui.peekedSet.add(idx);
      renderReadStage(stage);
    };
  });

  stage.querySelector('#btn-read-star').onclick = () => {
    awardStar(entry.id, 1);
    playCelebrate(true);
    launchConfetti();
    showToast(t('readDoneToast'));
    renderPractice();
  };
}

// --- Tab 2: Word Block Puzzle ---
function renderBlocksStage(stage) {
  const { entry } = getScopedData();
  const pz = ui.puzzle;
  if (!pz) return;

  stage.innerHTML = `
    ${pz.done
      ? `<div class="banner-ok">${escapeHtml(t('puzzleDone'))}</div>`
      : `<p class="tip-line">👇 ${escapeHtml(t('puzzleTip'))}</p>`}

    <div class="tray ${pz.done ? 'solved' : ''}">
      ${pz.placed.map((item, idx) => `
        <button class="tile placed" data-undo="${idx}">${escapeHtml(item.text)}</button>
      `).join('')}
    </div>

    <div class="bank">
      ${pz.bank.filter((b) => !b.used).map((b) => `
        <button class="tile ${pz.hintId === b.id ? 'hint' : ''} ${pz.shakeId === b.id ? 'shake' : ''}" data-pick="${b.id}">
          ${escapeHtml(b.text)}
        </button>
      `).join('')}
    </div>

    <div style="display:flex; gap:10px;">
      ${!pz.done ? `
        <button class="btn btn-outline" style="flex:1;" id="btn-pz-hint">${escapeHtml(t('hintBtn'))}</button>
        <button class="btn btn-outline" style="flex:1;" id="btn-pz-reset">${escapeHtml(t('retryBtn'))}</button>
      ` : `
        <button class="btn btn-outline" id="btn-pz-reset">${escapeHtml(t('retryBtn'))}</button>
        <button class="btn btn-primary" style="flex:1;" id="btn-to-blanks">${escapeHtml(t('toBlanks'))}</button>
      `}
    </div>
  `;

  stage.querySelectorAll('[data-pick]').forEach((btn) => {
    btn.onclick = () => {
      const id = parseInt(btn.dataset.pick, 10);
      const item = pz.bank.find((b) => b.id === id);
      if (!item || item.used) return;
      const expected = pz.chunks[pz.placed.length];

      if (item.text === expected) {
        item.used = true;
        pz.placed.push(item);
        pz.hintId = null;
        pz.shakeId = null;

        if (pz.placed.length === pz.chunks.length) {
          pz.done = true;
          awardStar(entry.id, 2);
          playCelebrate(true);
          launchConfetti();
          renderPractice();
          return;
        } else {
          playCorrect(true);
        }
      } else {
        pz.shakeId = id;
        playSoftOops(true);
      }
      renderBlocksStage(stage);
    };
  });

  stage.querySelectorAll('[data-undo]').forEach((btn) => {
    btn.onclick = () => {
      if (pz.done) return;
      const idx = parseInt(btn.dataset.undo, 10);
      pz.placed.splice(idx).forEach((r) => { r.used = false; });
      playTap(true);
      renderBlocksStage(stage);
    };
  });

  const hintBtn = stage.querySelector('#btn-pz-hint');
  if (hintBtn) {
    hintBtn.onclick = () => {
      playTap(true);
      const expected = pz.chunks[pz.placed.length];
      const found = pz.bank.find((b) => !b.used && b.text === expected);
      pz.hintId = found ? found.id : null;
      renderBlocksStage(stage);
    };
  }

  stage.querySelector('#btn-pz-reset').onclick = () => {
    playTap(true);
    initTabState();
    renderBlocksStage(stage);
  };

  const nextBtn = stage.querySelector('#btn-to-blanks');
  if (nextBtn) {
    nextBtn.onclick = () => {
      playTap(true);
      ui.tab = 'blanks';
      initTabState();
      renderPractice();
    };
  }
}

// --- Tab 3: Tap-to-Fill Blanks (3 Big Friendly Word Buttons) ---
function renderBlanksStage(stage) {
  const { entry } = getScopedData();
  const bl = ui.blanks;
  if (!bl) return;

  const blankSet = new Set(bl.blankIndices);
  const bodyHtml = bl.tokens.map((tok, idx) => {
    if (!blankSet.has(idx)) return escapeHtml(tok.raw);
    const filled = bl.filled[idx];
    const selected = bl.selectedIdx === idx && !filled;
    const label = filled || maskWord(tok.core, state.lang);
    return `${escapeHtml(tok.prefix)}<button class="blank-pill ${filled ? 'filled' : ''} ${selected ? 'selected' : ''}" data-slot="${idx}">${escapeHtml(label)}</button>${escapeHtml(tok.suffix)}`;
  }).join(' ');

  const choices = bl.selectedIdx !== null && !bl.filled[bl.selectedIdx]
    ? bl.choicesMap[bl.selectedIdx] || []
    : [];

  stage.innerHTML = `
    ${bl.done
      ? `<div class="banner-ok">${escapeHtml(t('blanksDone'))}</div>`
      : `<p class="tip-line">👇 ${escapeHtml(t('blanksTip'))}</p>`}

    <div class="verse-card">
      <div class="verse-body">${bodyHtml}</div>
    </div>

    ${!bl.done && choices.length ? `
      <div class="choices-box">
        ${choices.map((w) => `
          <button class="choice-btn ${bl.wrongWord === w ? 'wrong' : ''}" data-choice="${escapeHtml(w)}">
            ${escapeHtml(w)}
          </button>
        `).join('')}
      </div>
    ` : ''}

    ${bl.done ? `
      <div style="display:flex; gap:10px;">
        <button class="btn btn-outline" id="btn-bl-retry">${escapeHtml(t('retryBtn'))}</button>
        <button class="btn btn-primary" style="flex:1;" id="btn-to-speak">${escapeHtml(t('toSpeak'))}</button>
      </div>
    ` : ''}
  `;

  stage.querySelectorAll('[data-slot]').forEach((btn) => {
    btn.onclick = () => {
      const idx = parseInt(btn.dataset.slot, 10);
      if (bl.filled[idx]) return;
      playTap(true);
      bl.selectedIdx = idx;
      bl.wrongWord = null;
      renderBlanksStage(stage);
    };
  });

  stage.querySelectorAll('[data-choice]').forEach((btn) => {
    btn.onclick = () => {
      const chosen = btn.dataset.choice;
      const target = bl.tokens[bl.selectedIdx];
      if (!target) return;

      if (normalizeForCompare(chosen, state.lang) === normalizeForCompare(target.core, state.lang)) {
        bl.filled[bl.selectedIdx] = target.core;
        bl.wrongWord = null;
        const nextOpen = bl.blankIndices.find((i) => !bl.filled[i]);
        if (nextOpen === undefined) {
          bl.done = true;
          bl.selectedIdx = null;
          awardStar(entry.id, 3);
          playCelebrate(true);
          launchConfetti();
          renderPractice();
          return;
        } else {
          bl.selectedIdx = nextOpen;
          playCorrect(true);
        }
      } else {
        bl.wrongWord = chosen;
        playSoftOops(true);
      }
      renderBlanksStage(stage);
    };
  });

  const retryBtn = stage.querySelector('#btn-bl-retry');
  if (retryBtn) {
    retryBtn.onclick = () => {
      playTap(true);
      initTabState();
      renderBlanksStage(stage);
    };
  }

  const nextSpeakBtn = stage.querySelector('#btn-to-speak');
  if (nextSpeakBtn) {
    nextSpeakBtn.onclick = () => {
      playTap(true);
      ui.tab = 'speak';
      initTabState();
      renderPractice();
    };
  }
}

// --- Tab 4: Voice Recognition (Recite Aloud & Highlight Missed/Wrong Words!) ---
function renderSpeakStage(stage) {
  const { entry, verses, text } = getScopedData();
  const sp = ui.speak;

  // Build prompt/hint verse box
  let guideBoxHtml = '';
  if (!sp.result) {
    if (sp.guideMode === 'hide') {
      guideBoxHtml = `
        <div class="verse-card" style="text-align:center; padding:26px 18px;">
          <div style="font-size:2rem; margin-bottom:6px;">${entry.emoji}</div>
          <div style="font-weight:800; color:var(--muted); font-size:0.98rem;">${escapeHtml(t('speakPrompt'))}</div>
        </div>`;
    } else if (sp.guideMode === 'hint') {
      const hintHtml = verses.map((v) => {
        const masked = tokenizeWords(v.text)
          .map((tok) => `${tok.prefix}${maskWord(tok.core, state.lang)}${tok.suffix}`)
          .join(' ');
        return `<span class="v-num">${v.num}</span>${escapeHtml(masked)}`;
      }).join('<br/>');
      guideBoxHtml = `<div class="verse-card"><div class="verse-body" style="color:var(--primary-dark); letter-spacing:0.04em;">${hintHtml}</div></div>`;
    } else {
      const fullHtml = verses.map((v) => `<span class="v-num">${v.num}</span>${escapeHtml(v.text)}`).join('<br/>');
      guideBoxHtml = `<div class="verse-card"><div class="verse-body">${fullHtml}</div></div>`;
    }
  }

  stage.innerHTML = `
    <div class="speak-mode-row">
      <button class="pill ${sp.guideMode === 'hide' ? 'active' : ''}" data-smode="hide">${escapeHtml(t('speakHide'))}</button>
      <button class="pill ${sp.guideMode === 'hint' ? 'active' : ''}" data-smode="hint">${escapeHtml(t('speakHint'))}</button>
      <button class="pill ${sp.guideMode === 'show' ? 'active' : ''}" data-smode="show">${escapeHtml(t('speakShow'))}</button>
    </div>

    ${guideBoxHtml}

    <button class="mic-btn ${sp.listening ? 'listening' : ''}" id="btn-mic-toggle">
      ${escapeHtml(sp.listening ? t('micStop') : t('micStart'))}
    </button>

    ${sp.listening ? `
      <div class="live-heard-box">
        <div class="live-heard-label"><span class="live-dot"></span> ${escapeHtml(sp.transcript ? t('heardPrefix') : t('listeningNow'))}</div>
        <div id="live-transcript-text">${escapeHtml(sp.transcript || '...')}</div>
      </div>
    ` : ''}

    ${sp.errorMsg ? `<div class="speak-error">⚠️ ${escapeHtml(sp.errorMsg)}</div>` : ''}

    ${sp.result ? `
      <div class="result-card">
        <div class="result-score-head">
          <div class="result-pct ${sp.result.score < 80 ? 'low' : ''}">
            ${sp.result.score >= 80 ? '🎉 ' : ''}${sp.result.score}% (${sp.result.matchedCount}/${sp.result.totalCount})
          </div>
          <div class="result-msg">${escapeHtml(sp.result.score >= 80 ? t('speakGreat') : t('speakKeepGoing'))}</div>
        </div>

        <div class="result-words">
          ${sp.result.results.map((r) =>
            r.matched
              ? `<span class="rw-ok">${escapeHtml(r.word)}</span>`
              : `<button class="rw-miss" data-hear-word="${escapeHtml(r.core)}" title="Tap to hear">🔊 ${escapeHtml(r.word)}</button>`
          ).join('')}
        </div>

        <div class="result-legend">
          <span>${escapeHtml(t('legendOk'))}</span>
          <span>${escapeHtml(t('legendMiss'))}</span>
        </div>

        <div class="spoken-echo">
          <strong>🗣️ ${escapeHtml(t('mySpokenLabel'))}:</strong> ${escapeHtml(sp.transcript)}
        </div>
      </div>

      <button class="btn btn-outline btn-block" id="btn-speak-retry">${escapeHtml(t('speakRetry'))}</button>
    ` : ''}
  `;

  stage.querySelectorAll('[data-smode]').forEach((btn) => {
    btn.onclick = () => {
      playTap(true);
      sp.guideMode = btn.dataset.smode;
      sp.result = null;
      renderSpeakStage(stage);
    };
  });

  stage.querySelectorAll('[data-hear-word]').forEach((btn) => {
    btn.onclick = () => {
      speakSingleWord(btn.dataset.hearWord, state.lang);
    };
  });

  const retryBtn = stage.querySelector('#btn-speak-retry');
  if (retryBtn) {
    retryBtn.onclick = () => {
      playTap(true);
      sp.result = null;
      sp.transcript = '';
      sp.errorMsg = '';
      renderSpeakStage(stage);
    };
  }

  stage.querySelector('#btn-mic-toggle').onclick = () => {
    if (sp.listening) {
      stopVoiceCheck(true);
      return;
    }

    if (!isVoiceRecognitionSupported()) {
      sp.errorMsg = t('errUnsupported');
      renderSpeakStage(stage);
      return;
    }

    playTap(true);
    sp.listening = true;
    sp.transcript = '';
    sp.result = null;
    sp.errorMsg = '';
    renderSpeakStage(stage);

    startVoiceCheck(state.lang, {
      onUpdate: (liveText) => {
        sp.transcript = liveText;
        const el = document.getElementById('live-transcript-text');
        if (el) el.textContent = liveText || '...';
      },
      onStop: (finalText) => {
        sp.listening = false;
        sp.transcript = (finalText || sp.transcript || '').trim();
        if (!sp.transcript) {
          sp.errorMsg = t('errEmpty');
          renderSpeakStage(stage);
          return;
        }
        const evaluated = evaluateSpokenRecitation(text, sp.transcript, state.lang);
        sp.result = evaluated;
        if (evaluated.score >= 80) {
          awardStar(entry.id, 4);
          playCelebrate(true);
          launchConfetti();
          renderPractice();
        } else {
          playTap(true);
          renderSpeakStage(stage);
        }
      },
      onError: (code) => {
        sp.listening = false;
        if (code === 'not-allowed' || code === 'service-not-allowed') sp.errorMsg = t('errPermission');
        else if (code === 'network') sp.errorMsg = t('errNetwork');
        else if (code === 'unsupported') sp.errorMsg = t('errUnsupported');
        else sp.errorMsg = t('errEmpty');
        renderSpeakStage(stage);
      }
    });
  };
}

// ============================================================================
// Discreet Teacher / Parent Verse Editor Modal
// ============================================================================
const BSKOREA_LINKS = {
  may: 'https://www.bskorea.or.kr/bible/korbibReadpage.php?version=GAE&book=eph&chap=2&sec=8',
  jun: 'https://www.bskorea.or.kr/bible/korbibReadpage.php?version=GAE&book=mat&chap=22&sec=37',
  jul: 'https://www.bskorea.or.kr/bible/korbibReadpage.php?version=GAE&book=1sa&chap=16&sec=7',
  aug: 'https://www.bskorea.or.kr/bible/korbibReadpage.php?version=GAE&book=jos&chap=1&sec=9',
  sep: 'https://www.bskorea.or.kr/bible/korbibReadpage.php?version=GAE&book=isa&chap=33&sec=22',
  oct: 'https://www.bskorea.or.kr/bible/korbibReadpage.php?version=GAE&book=1th&chap=5&sec=16',
  nov: 'https://www.bskorea.or.kr/bible/korbibReadpage.php?version=GAE&book=1sa&chap=15&sec=22',
  dec: 'https://www.bskorea.or.kr/bible/korbibReadpage.php?version=GAE&book=jhn&chap=1&sec=1'
};

const ALL_NIV_URL = 'https://www.biblegateway.com/passage/?search=Ephesians+2:8-10;Matthew+22:37-39;1+Samuel+16:7;Joshua+1:9;Isaiah+33:22;1+Thessalonians+5:16-18;1+Samuel+15:22;John+1:1&version=NIV';

function renderModal() {
  const root = document.getElementById('modal-root');
  if (!ui.editorOpen) {
    root.innerHTML = '';
    return;
  }

  root.innerHTML = `
    <div class="modal-backdrop" id="ed-backdrop">
      <div class="modal" role="dialog" aria-modal="true">
        <div class="modal-head">
          <h3>✏️ ${escapeHtml(t('editorTitle'))}</h3>
          <button class="back-btn" id="ed-close">✕</button>
        </div>
        <div class="modal-body">
          <div class="bulk-box">
            <h4>${escapeHtml(t('bulkTitle'))}</h4>
            <p>${escapeHtml(t('bulkDesc'))}</p>
            <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
              <a class="btn btn-outline" style="min-height:38px; padding:6px 12px; font-size:0.84rem; text-decoration:none;" href="${ALL_NIV_URL}" target="_blank" rel="noopener">
                ${escapeHtml(t('openAllNiv'))} ↗
              </a>
            </div>
            <textarea id="bulk-paste-input" placeholder="${escapeHtml(t('bulkPlaceholder'))}"></textarea>
            <button class="btn btn-primary btn-block" style="min-height:42px; padding:8px 14px; font-size:0.9rem; margin-top:8px;" id="btn-bulk-apply">
              ${escapeHtml(t('bulkApplyBtn'))}
            </button>
          </div>

          <p style="margin:0 0 12px; font-size:0.82rem; color:var(--muted); line-height:1.5;">${escapeHtml(t('editorDesc'))}</p>
          ${DEFAULT_VERSES.map((base) => {
            const cur = getVerseEntry(state, base.id);
            return `
              <div class="ed-item">
                <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
                  <h4 style="margin:0;">${base.emoji} ${escapeHtml(base.ko.monthLabel)} · ${escapeHtml(base.ko.ref)} / ${escapeHtml(base.en.ref)}</h4>
                  <a class="link-btn" style="text-decoration:none; font-size:0.74rem;" href="${BSKOREA_LINKS[base.id]}" target="_blank" rel="noopener">
                    ${escapeHtml(t('openKoBible'))} ↗
                  </a>
                </div>
                <label>${escapeHtml(t('koLabel'))}</label>
                <textarea data-ed-ko="${base.id}">${escapeHtml(formatVerseLines(cur.ko.verses))}</textarea>
                <label>${escapeHtml(t('enLabel'))}</label>
                <textarea data-ed-en="${base.id}">${escapeHtml(formatVerseLines(cur.en.verses))}</textarea>
              </div>
            `;
          }).join('')}
        </div>
        <div class="modal-foot">
          <button class="btn btn-outline" style="min-height:42px; padding:8px 14px; font-size:0.86rem;" id="ed-share">${escapeHtml(t('shareBtn'))}</button>
          <div style="display:flex; gap:8px;">
            <button class="btn btn-outline" style="min-height:42px; padding:8px 14px; font-size:0.86rem;" id="ed-cancel">${escapeHtml(t('cancelBtn'))}</button>
            <button class="btn btn-primary" style="min-height:42px; padding:8px 16px; font-size:0.86rem;" id="ed-save">${escapeHtml(t('saveBtn'))}</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const close = () => {
    ui.editorOpen = false;
    renderModal();
  };

  root.querySelector('#ed-close').onclick = close;
  root.querySelector('#ed-cancel').onclick = close;
  root.querySelector('#ed-backdrop').onclick = (e) => {
    if (e.target.id === 'ed-backdrop') close();
  };

  root.querySelector('#btn-bulk-apply').onclick = () => {
    const raw = root.querySelector('#bulk-paste-input').value;
    const { updates, matchedCount } = parseBulkBiblePaste(raw);
    if (matchedCount === 0) {
      showToast(t('bulkNone'));
      return;
    }
    Object.entries(updates).forEach(([id, langs]) => {
      if (langs.ko) {
        const ta = root.querySelector(`[data-ed-ko="${id}"]`);
        if (ta) ta.value = formatVerseLines(langs.ko);
      }
      if (langs.en) {
        const ta = root.querySelector(`[data-ed-en="${id}"]`);
        if (ta) ta.value = formatVerseLines(langs.en);
      }
    });
    playCorrect(true);
    showToast(t('bulkApplied')(matchedCount));
  };

  const collectCustom = () => {
    const nextCustom = {};
    DEFAULT_VERSES.forEach((base) => {
      const koRaw = root.querySelector(`[data-ed-ko="${base.id}"]`).value;
      const enRaw = root.querySelector(`[data-ed-en="${base.id}"]`).value;
      const koParsed = parseVerseLines(koRaw, base.ko.verses);
      const enParsed = parseVerseLines(enRaw, base.en.verses);
      const koChanged = formatVerseLines(koParsed) !== formatVerseLines(base.ko.verses);
      const enChanged = formatVerseLines(enParsed) !== formatVerseLines(base.en.verses);
      if (koChanged || enChanged) {
        nextCustom[base.id] = {
          ko: koChanged ? koParsed : null,
          en: enChanged ? enParsed : null
        };
      }
    });
    return nextCustom;
  };

  root.querySelector('#ed-save').onclick = () => {
    state.customTexts = collectCustom();
    saveState(state);
    close();
    if (ui.screen === 'practice') initTabState();
    render();
    showToast(t('savedToast'));
  };

  root.querySelector('#ed-share').onclick = async () => {
    state.customTexts = collectCustom();
    saveState(state);
    const hash = encodeCustomTextsToHash(state.customTexts);
    const url = `${window.location.origin}${window.location.pathname}${hash}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(t('copiedToast'));
    } catch (_) {
      window.prompt(t('shareBtn'), url);
    }
  };
}

// ============================================================================
// Render & Boot
// ============================================================================
function render() {
  renderTopbar();
  if (ui.screen === 'home') renderHome();
  else renderPractice();
  renderModal();
}

async function boot() {
  try {
    const res = await fetch('./data/verses.json?v=10');
    if (res.ok) {
      const bundled = await res.json();
      setBundledCustomTexts(bundled);
    }
  } catch (_) {
    // Fallback smoothly if bundled data file is unavailable
  }
  render();
  if (showImportedToast) {
    setTimeout(() => showToast(t('importedToast')), 350);
  }
}

boot();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
