// Rock-Solid Dual-Layer Audio Engine:
// 1) Primary: Pre-generated crisp M4A audio (./audio/{id}-{lang}-{scope}.m4a) via HTML5 <audio>
//    -> Works on EVERY device (iPhone Silent Switch ON, KakaoTalk in-app browser, iOS Safari, Android Chrome, Samsung Internet)
//    -> Supports crystal-clear pitch-preserved Slow mode (playbackRate = 0.72)!
// 2) Fallback: Synchronous iOS-safe Web Speech API (for custom-edited verses & single-word playback)
// + Kid-Friendly Speech Recognition (Web Speech API)

import { buildPhraseChunks } from './utils.js';

const BAD_VOICE_RE = /(albert|bad news|bahh|bells|boing|bubbles|cellos|wobble|eddy|flo|fred|good news|grandma|grandpa|jester|junior|kathy|organ|superstar|ralph|reed|rocko|sandy|shelley|trinoids|whisper|zarvox|espeak)/i;

const PREFERRED_PATTERNS = {
  ko: [
    /yuna.*(enhanced|premium)/i,
    /yuna/i,
    /sora/i,
    /google.*한국/i,
    /sunhi/i,
    /seoyeon/i,
    /heami/i,
    /siri/i
  ],
  en: [
    /samantha.*(enhanced|premium)/i,
    /samantha/i,
    /ava|allison|nicky/i,
    /google us english/i,
    /aria|jenny/i,
    /alex/i,
    /siri/i,
    /karen|daniel|moira|tessa/i
  ]
};

let cachedVoices = [];
let activeAudio = null;

function refreshVoices() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const list = window.speechSynthesis.getVoices() || [];
  if (list.length > 0) cachedVoices = list;
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoices();
  window.speechSynthesis.onvoiceschanged = refreshVoices;
}

export function pickNaturalVoice(lang, preferLocal = true) {
  const voices = refreshVoices();
  if (!voices.length) return null;

  const prefix = lang === 'ko' ? 'ko' : 'en';
  const langMatches = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith(prefix));
  const cleanVoices = langMatches.filter((v) => !BAD_VOICE_RE.test(v.name || ''));
  let pool = cleanVoices.length > 0 ? cleanVoices : langMatches;
  if (!pool.length) return null;

  // On mobile, localService voices are far more reliable than cloud voices
  if (preferLocal) {
    const localPool = pool.filter((v) => v.localService);
    if (localPool.length > 0) pool = localPool;
  }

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
  if (activeAudio) {
    try {
      activeAudio.onended = null;
      activeAudio.onerror = null;
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch (_) {}
    activeAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
    } catch (_) {}
  }
}

/**
 * Synchronous iOS-safe Web Speech API fallback (never delays before speak() so user gesture stays valid!).
 */
function speakViaTtsSync(verses, lang, slow, onEnd) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    if (onEnd) onEnd();
    return false;
  }

  const synth = window.speechSynthesis;
  try {
    if (synth.paused) synth.resume();
    if (synth.speaking || synth.pending) synth.cancel();
  } catch (_) {}

  const voice = pickNaturalVoice(lang, true);
  const rate = slow ? (lang === 'ko' ? 0.68 : 0.65) : 0.96;

  const chunks = slow
    ? verses.flatMap((v) => buildPhraseChunks(v.text, lang))
    : [
        verses
          .map((v) => {
            const s = (v.text || '').trim();
            return /[.!?。]$/.test(s) ? s : s + '.';
          })
          .join(' ')
      ];

  let retriedDefault = false;

  const queueAll = (useVoice) => {
    chunks.forEach((text, idx) => {
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = lang === 'ko' ? 'ko-KR' : 'en-US';
      utter.rate = rate;
      utter.pitch = 1.0;
      if (useVoice) {
        utter.voice = useVoice;
        utter.lang = useVoice.lang;
      }

      if (idx === chunks.length - 1) {
        utter.onend = () => { if (onEnd) onEnd(); };
      }
      utter.onerror = () => {
        if (useVoice && !retriedDefault) {
          retriedDefault = true;
          try { synth.cancel(); } catch (_) {}
          queueAll(null);
        } else if (idx === chunks.length - 1 && onEnd) {
          onEnd();
        }
      };

      synth.speak(utter);
    });
  };

  queueAll(voice);
  return true;
}

/**
 * Speak verses using pre-generated crisp M4A audio (universal iPhone/Android/KakaoTalk support!)
 * with seamless fallback to synchronous Web Speech API if custom-edited or offline missing.
 */
export function speakVerse(verses, lang, slow = false, onEnd = null, audioMeta = null) {
  stopSpeaking();

  const canUseBundledAudio =
    audioMeta &&
    audioMeta.verseId &&
    !audioMeta.hasUserOverride &&
    typeof Audio !== 'undefined';

  if (canUseBundledAudio) {
    const scopeKey = audioMeta.scope === 'all' ? 'all' : String(audioMeta.scope);
    const src = `./audio/${audioMeta.verseId}-${lang}-${scopeKey}.m4a`;
    const audio = new Audio(src);
    audio.preload = 'auto';
    audio.playbackRate = slow ? 0.72 : 1.0;
    if ('preservesPitch' in audio) audio.preservesPitch = true;
    if ('webkitPreservesPitch' in audio) audio.webkitPreservesPitch = true;
    if ('mozPreservesPitch' in audio) audio.mozPreservesPitch = true;

    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      if (activeAudio === audio) activeAudio = null;
      if (onEnd) onEnd();
    };

    audio.onended = done;
    audio.onerror = () => {
      if (activeAudio === audio) activeAudio = null;
      if (!finished) {
        finished = true;
        speakViaTtsSync(verses, lang, slow, onEnd);
      }
    };

    activeAudio = audio;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        if (activeAudio === audio) activeAudio = null;
        if (!finished) {
          finished = true;
          speakViaTtsSync(verses, lang, slow, onEnd);
        }
      });
    }
    return true;
  }

  return speakViaTtsSync(verses, lang, slow, onEnd);
}

export function speakSingleWord(word, lang) {
  if (!word) return;
  stopSpeaking();
  speakViaTtsSync([{ text: word }], lang, true, null);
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
