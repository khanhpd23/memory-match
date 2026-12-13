import { loadMuted, saveMuted } from './storage.js';

let isMuted = loadMuted();
let audioCtx = null;

export function getMuted() {
  return isMuted;
}

export function toggleMute() {
  isMuted = !isMuted;
  saveMuted(isMuted);
  return isMuted;
}

function getAudioContext() {
  if (isMuted) return null;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) audioCtx = new AudioContextClass();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

function playTone(freq, { type = 'sine', duration = 0.14, volume = 0.1, delay = 0, endFreq = null } = {}) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + duration);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.01);
}

export function playClickSound() {
  playTone(520, { type: 'triangle', duration: 0.06, volume: 0.08, endFreq: 360 });
}

export function playFlipSound() {
  playTone(340, { type: 'sine', duration: 0.09, volume: 0.09, endFreq: 560 });
}

export function playMatchSound() {
  playTone(523.25, { duration: 0.16, volume: 0.1 });
  playTone(659.25, { duration: 0.2, volume: 0.1, delay: 0.07 });
  playTone(783.99, { duration: 0.22, volume: 0.08, delay: 0.14 });
}

export function playMismatchSound() {
  playTone(250, { type: 'triangle', duration: 0.12, volume: 0.09, endFreq: 175 });
}

export function playWinSound() {
  const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
  notes.forEach((note, index) => {
    playTone(note, { duration: 0.24, volume: 0.11, delay: index * 0.08 });
  });
}

export function playLoseSound() {
  playTone(329.63, { type: 'triangle', duration: 0.22, volume: 0.09, endFreq: 293.66 });
  playTone(261.63, { type: 'triangle', duration: 0.28, volume: 0.09, delay: 0.18, endFreq: 220 });
}
