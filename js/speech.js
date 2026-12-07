// Natural Voice TTS Engine (with true Slow chunked playback) + Kid-Friendly Speech Recognition

import { buildPhraseChunks } from './utils.js';

const BAD_VOICE_RE = /(albert|bad news|bahh|bells|boing|bubbles|cellos|wobble|eddy|flo|fred|good news|grandma|grandpa|jester|junior|kathy|organ|superstar|ralph|reed|rocko|sandy|shelley|trinoids|whisper|zarvox|espeak)/i;

const PREFERRED_PATTERNS = {
  ko: [
    /google.*한국/i,
    /sunhi/i,
    /yuna.*(enhanced|premium)/i,
    /yuna/i,
    /sora/i,
    /seoyeon/i,
    /heami/i,
    /siri/i
  ],
  en: [
    /google us english/i,
    /aria|jenny/i,
    /samantha.*(enhanced|premium)/i,
    /ava|allison|nicky/i,
    /samantha/i,
    /alex/i,
    /siri/i,
    /karen|daniel|moira|tessa/i
  ]
};

let cachedVoices = [];
let playbackToken = 0;

function refreshVoices() {
  if (!('speechSynthesis' in window)) return [];
  const list = window.speechSynthesis.getVoices() || [];
  if (list.length > 0) cachedVoices = list;
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoices();
  window.speechSynthesis.onvoiceschanged = refreshVoices;
}

export function pickNaturalVoice(lang) {
  const voices = refreshVoices();
  if (!voices.length) return null;

  const prefix = lang === 'ko' ? 'ko' : 'en';
  const langMatches = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith(prefix));
  const cleanVoices = langMatches.filter((v) => !BAD_VOICE_RE.test(v.name || ''));
  const pool = cleanVoices.length > 0 ? cleanVoices : langMatches;
  if (!pool.length) return null;

  const targetLocale = lang === 'ko' ? 'ko-kr' : 'en-us';
  const localePool = pool.filter((v) => v.lang.toLowerCase().startsWith(targetLocale));
  const searchPool = localePool.length > 0 ? localePool : pool;

  const patterns = PREFERRED_PATTERNS[lang] || [];
  for (const re of patterns) {
    const found = searchPool.find((v) => re.test(v.name || ''));
    if (found) return found;
  }

  return searchPool.find((v) => v.default) || searchPool[0] || pool[0];
}

export function stopSpeaking() {
  playbackToken += 1;
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch (_) {}
  }
}

function speakChunkPromise(text, lang, rate, token) {
  return new Promise((resolve) => {
    if (token !== playbackToken || !('speechSynthesis' in window)) {
      resolve();
      return;
    }
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang === 'ko' ? 'ko-KR' : 'en-US';
    utter.rate = rate;
    utter.pitch = 1.0;

    const voice = pickNaturalVoice(lang);
    if (voice) {
      utter.voice = voice;
      utter.lang = voice.lang;
    }

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };

    utter.onend = finish;
    utter.onerror = finish;
    window.speechSynthesis.speak(utter);
  });
}

function waitMs(ms, token) {
  return new Promise((resolve) => {
    setTimeout(() => resolve(token === playbackToken), ms);
  });
}

/**
 * Speak verses naturally.
 * In slow mode, uses a noticeably slower rate (0.62–0.65) AND splits into short phrases
 * with clear 420ms breathing pauses so EVERY browser & voice sounds unmistakably slow!
 */
export function speakVerse(verses, lang, slow = false, onEnd = null) {
  stopSpeaking();
  if (!('speechSynthesis' in window)) {
    if (onEnd) onEnd();
    return false;
  }

  const token = ++playbackToken;

  const run = async () => {
    // Brief yield after cancel() prevents Chrome/Safari from dropping the next utterance
    await waitMs(50, token);
    if (token !== playbackToken) return;

    if (!slow) {
      const fullText = verses
        .map((v) => {
          const s = (v.text || '').trim();
          return /[.!?。]$/.test(s) ? s : s + '.';
        })
        .join(' ');
      await speakChunkPromise(fullText, lang, 0.98, token);
    } else {
      const rate = lang === 'ko' ? 0.65 : 0.62;
      const chunks = [];
      for (const v of verses) {
        const sub = buildPhraseChunks(v.text, lang);
        chunks.push(...sub);
      }
      for (let i = 0; i < chunks.length; i++) {
        if (token !== playbackToken) return;
        await speakChunkPromise(chunks[i], lang, rate, token);
        if (token !== playbackToken) return;
        if (i < chunks.length - 1) {
          await waitMs(420, token);
        }
      }
    }

    if (token === playbackToken && onEnd) onEnd();
  };

  run();
  return true;
}

export function speakSingleWord(word, lang) {
  if (!word) return;
  speakVerse([{ text: word }], lang, true);
}

// ============================================================================
// Kid-Friendly Speech Recognition (with seamless pause-restart while listening)
// ============================================================================
let activeRec = null;
let wantListening = false;
let accumulatedFinal = '';
let latestCombined = '';
let stopCallback = null;

export function isVoiceRecognitionSupported() {
  return typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function startVoiceCheck(lang, { onUpdate, onStop, onError }) {
  stopVoiceCheck(false);
  stopSpeaking();

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    if (onError) onError('unsupported');
    return false;
  }

  wantListening = true;
  accumulatedFinal = '';
  latestCombined = '';
  stopCallback = onStop;

  const launch = () => {
    const rec = new SR();
    rec.lang = lang === 'ko' ? 'ko-KR' : 'en-US';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    let sessionFinal = '';

    rec.onresult = (event) => {
      let interim = '';
      sessionFinal = '';
      for (let i = 0; i < event.results.length; i++) {
        const piece = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          sessionFinal += piece + ' ';
        } else {
          interim += piece;
        }
      }
      latestCombined = (accumulatedFinal + ' ' + sessionFinal + interim).replace(/\s+/g, ' ').trim();
      if (onUpdate) onUpdate(latestCombined);
    };

    rec.onerror = (e) => {
      const code = e.error || 'unknown';
      if (code === 'no-speech' && wantListening) return;
      if (code === 'aborted' && !wantListening) return;
      wantListening = false;
      activeRec = null;
      if (onError) onError(code);
    };

    rec.onend = () => {
      if (sessionFinal.trim()) {
        accumulatedFinal = (accumulatedFinal + ' ' + sessionFinal).replace(/\s+/g, ' ').trim();
      }
      if (wantListening) {
        try {
          launch();
        } catch (_) {
          wantListening = false;
          activeRec = null;
          if (stopCallback) stopCallback(latestCombined || accumulatedFinal);
        }
      } else {
        activeRec = null;
        if (stopCallback) {
          const cb = stopCallback;
          stopCallback = null;
          cb(latestCombined || accumulatedFinal);
        }
      }
    };

    activeRec = rec;
    try {
      rec.start();
    } catch (_) {
      wantListening = false;
      activeRec = null;
      if (onError) onError('start-failed');
    }
  };

  launch();
  return true;
}

export function stopVoiceCheck(triggerCallback = true) {
  wantListening = false;
  if (!triggerCallback) stopCallback = null;
  if (activeRec) {
    try {
      activeRec.stop();
    } catch (_) {
      activeRec = null;
      if (triggerCallback && stopCallback) {
        const cb = stopCallback;
        stopCallback = null;
        cb(latestCombined || accumulatedFinal);
      }
    }
  } else if (triggerCallback && stopCallback) {
    const cb = stopCallback;
    stopCallback = null;
    cb(latestCombined || accumulatedFinal);
  }
}
