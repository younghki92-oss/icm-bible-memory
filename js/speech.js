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
    const suffix = slow ? '-slow' : '';
    const src = `./audio/${audioMeta.verseId}-${lang}-${scopeKey}${suffix}.mp3?v=14`;
    const audio = new Audio(src);
    audio.preload = 'auto';
    audio.playbackRate = 1.0;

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
// Kid-Friendly Speech Recognition (Android Chrome duplication-proof!)
// ============================================================================
let activeRec = null;
let wantListening = false;
let committedSegments = [];
let latestCombined = '';
let stopCallback = null;

function normSeg(str) {
  return (str || '').toLowerCase().replace(/[“”‘’"'.,;:!?—–\-()\[\]·]/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Deduplicates Android Chrome's cumulative progressive results within one recognition session
 * (e.g. "for", "for it", "for it is", "for it is by Grace") WITHOUT ever dropping distinct
 * parallel clauses like John 1:1 ("and the Word was with God" / "and the Word was God")
 * or Isaiah 33:22 ("the Lord is our judge" / "the Lord is our lawgiver" / "the Lord is our king").
 */
export function mergeSpeechSegments(segments) {
  const kept = [];

  for (const raw of segments) {
    const seg = (raw || '').replace(/\s+/g, ' ').trim();
    const nSeg = normSeg(seg);
    if (!nSeg) continue;

    if (kept.length === 0) {
      kept.push(seg);
      continue;
    }

    const prev = kept[kept.length - 1];
    const nPrev = normSeg(prev);

    // 1. Exact duplicate or shorter prefix regression within the same utterance -> skip
    if (nSeg === nPrev || nPrev.startsWith(nSeg + ' ')) {
      continue;
    }

    // 2. Strict progressive prefix extension (Android Chrome bug!) -> replace previous with extended version
    if (nSeg.startsWith(nPrev + ' ') || (nSeg.startsWith(nPrev) && nSeg.length > nPrev.length)) {
      kept[kept.length - 1] = seg;
      continue;
    }

    // 3. Genuine distinct clause -> keep both!
    kept.push(seg);
  }

  return kept;
}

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

  const isAndroid = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent || '');

  wantListening = true;
  committedSegments = [];
  latestCombined = '';
  stopCallback = onStop;

  const launch = () => {
    const rec = new SR();
    rec.lang = lang === 'ko' ? 'ko-KR' : 'en-US';
    // Android Chrome has a well-known bug duplicating progressive results when continuous=true.
    // Using continuous=false on Android with seamless auto-restart avoids duplicate bursts cleanly!
    rec.continuous = !isAndroid;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    let sessionFinals = [];

    rec.onresult = (event) => {
      const finals = [];
      let interim = '';

      for (let i = 0; i < event.results.length; i++) {
        const piece = (event.results[i][0].transcript || '').trim();
        if (!piece) continue;
        if (event.results[i].isFinal) {
          finals.push(piece);
        } else {
          interim = piece;
        }
      }

      sessionFinals = mergeSpeechSegments(finals);
      const currentSession = mergeSpeechSegments([
        ...sessionFinals,
        ...(interim ? [interim] : [])
      ]);

      latestCombined = [...committedSegments, ...currentSession].join(' ').replace(/\s+/g, ' ').trim();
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
      if (sessionFinals.length > 0) {
        committedSegments.push(...sessionFinals);
        latestCombined = committedSegments.join(' ').replace(/\s+/g, ' ').trim();
      }
      if (wantListening) {
        setTimeout(() => {
          if (!wantListening) return;
          try {
            launch();
          } catch (_) {
            wantListening = false;
            activeRec = null;
            if (stopCallback) {
              const cb = stopCallback;
              stopCallback = null;
              cb(latestCombined);
            }
          }
        }, isAndroid ? 120 : 40);
      } else {
        activeRec = null;
        if (stopCallback) {
          const cb = stopCallback;
          stopCallback = null;
          cb(latestCombined);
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
        cb(latestCombined);
      }
    }
  } else if (triggerCallback && stopCallback) {
    const cb = stopCallback;
    stopCallback = null;
    cb(latestCombined);
  }
}
