// Gentle Web Audio API sound effects + lightweight celebratory confetti

let audioCtx = null;

function getCtx() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, duration = 0.14, type = 'sine', volume = 0.12, delay = 0) {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);

    gain.gain.setValueAtTime(0.0001, ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + delay + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + duration + 0.02);
  } catch (_) {
    // Ignore audio errors
  }
}

export function playTap(enabled) {
  if (!enabled) return;
  playTone(540, 0.07, 'triangle', 0.09);
}

export function playCorrect(enabled) {
  if (!enabled) return;
  playTone(523.25, 0.12, 'sine', 0.12, 0);
  playTone(659.25, 0.16, 'sine', 0.12, 0.08);
}

export function playSoftOops(enabled) {
  if (!enabled) return;
  playTone(280, 0.14, 'triangle', 0.08, 0);
  playTone(240, 0.16, 'triangle', 0.07, 0.09);
}

export function playCelebrate(enabled) {
  if (!enabled) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, idx) => {
    playTone(n, 0.24, 'sine', 0.13, idx * 0.09);
  });
}

export function playStampThud(enabled) {
  if (!enabled) return;
  playTone(160, 0.12, 'sine', 0.18, 0);
  playTone(587.33, 0.18, 'triangle', 0.12, 0.1);
  playTone(880, 0.28, 'sine', 0.13, 0.19);
}

/**
 * Lightweight celebratory confetti burst overlay.
 */
export function launchConfetti() {
  const container = document.createElement('div');
  container.className = 'confetti-layer';
  const colors = ['#2F9E66', '#FFB703', '#FF6B6B', '#3B5BDB', '#EC4899', '#0CA678'];

  for (let i = 0; i < 36; i++) {
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';
    const color = colors[i % colors.length];
    const left = Math.random() * 100;
    const delay = Math.random() * 0.35;
    const size = 7 + Math.random() * 7;
    const rotate = Math.random() * 360;
    piece.style.cssText = `
      left: ${left}%;
      background: ${color};
      width: ${size}px;
      height: ${size * 0.65}px;
      animation-delay: ${delay}s;
      transform: rotate(${rotate}deg);
    `;
    container.appendChild(piece);
  }

  document.body.appendChild(container);
  setTimeout(() => container.remove(), 2200);
}
