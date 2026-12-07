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

export function playSound(freq, duration = 0.14) {
  if (isMuted) return;

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;

  if (!audioCtx) audioCtx = new AudioContextClass();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});

  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.12, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + duration);
}
