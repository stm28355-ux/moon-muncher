// 音：足音（どすん）・のど（ごくん）・ふくらみが節を通る木琴・チューバ・速報のチャイム。
import { makeTune, noise, setSounds, tone } from './audio.js';

const PENTA = [0, 2, 4, 7, 9], note = (n, base = 262) => base * 2 ** ((PENTA[n % 5] + 12 * Math.floor(n / 5)) / 12);
const wood = (f, at = 0, vol = 0.3) => { tone(f, at, 0.16, { type: 'sine', vol }); tone(f * 3.9, at, 0.05, { type: 'sine', vol: vol * 0.35 }); };
const tuba = (f, at = 0, dur = 0.22, vol = 0.36) => { tone(f, at, dur, { type: 'sawtooth', vol: vol * 0.32, slide: 0.97 }); tone(f, at, dur, { type: 'triangle', vol }); };
const stomp = (at = 0, vol = 0.5) => { tone(92, at, 0.16, { type: 'sine', vol, slide: 0.5 }); noise(at, 0.08, { f: 420, to: 120, type: 'lowpass', vol: vol * 0.5 }); };
setSounds({
  step: () => stomp(0, 0.34),
  bite: () => { noise(0, 0.07, { f: 1400, to: 500, vol: 0.4 }); tone(300, 0.05, 0.13, { type: 'sine', vol: 0.4, slide: 0.42 }); }, // ごくん
  work: (n) => wood(note(Math.min(19, n)), 0, 0.3),
  grab: (n) => { wood(note(Math.min(19, n)), 0, 0.3); tone(520, 0, 0.09, { type: 'sine', vol: 0.18, slide: 1.9 }); },
  gain: () => tuba(98, 0, 0.2),
  big: () => { stomp(0, 0.7); [0, 2, 4, 5].forEach((n, i) => wood(note(n + 5), 0.05 + i * 0.07, 0.3)); tuba(131, 0.05, 0.4, 0.4); },
  grow: () => { [0, 2, 4, 7].forEach((n, i) => wood(note(n + 3), i * 0.075, 0.32)); tuba(131, 0.3, 0.3); },
  drop: () => { tone(900, 0, 0.12, { type: 'sine', vol: 0.12, slide: 0.4 }); stomp(0.1, 0.3); },
  no: () => { tuba(82, 0, 0.12, 0.28); tuba(77, 0.13, 0.16, 0.28); },
  undo: () => { wood(392, 0, 0.2); wood(294, 0.07, 0.2); },
  tail: () => { noise(0, 0.1, { f: 2200, to: 700, vol: 0.45 }); noise(0.12, 0.1, { f: 1800, to: 500, vol: 0.4 }); tuba(110, 0.2, 0.25); },
  news: () => { wood(784, 0, 0.26); wood(988, 0.11, 0.26); wood(1175, 0.22, 0.26); }, // 速報のチャイム
  cut: () => { noise(0, 0.05, { f: 3000, to: 1500, vol: 0.6 }); tone(1500, 0, 0.04, { type: 'square', vol: 0.12 }); }, // カチンコ
  pick: () => wood(523, 0, 0.18), put: () => wood(392, 0, 0.24),
  gulp: () => { tone(420, 0, 0.75, { type: 'sine', vol: 0.4, slide: 0.16 }); noise(0, 0.7, { f: 1800, to: 160, vol: 0.4 }); stomp(0.78, 0.9); tuba(65, 0.8, 0.7, 0.5); [0, 2, 4, 7, 9].forEach((n, i) => wood(note(n + 5), 0.95 + i * 0.09, 0.3)); },
  end: () => { [0, 2, 4, 5, 7, 9, 10].forEach((n, i) => wood(note(n + 4), i * 0.13, 0.34)); [98, 131, 98, 147, 196].forEach((f, i) => tuba(f, i * 0.24, 0.3)); stomp(1.2, 0.8); },
});
// 流れる音：チューバの行進と木琴。8小節なったら4小節休む。場所が大きいほど低く、ゆっくり
const BASS = [1, 0, 1.5, 0, 1, 0, 1.5, 0, 1.33, 0, 2, 0, 1.33, 0, 1.12, 0], TOP = [0, 0, 7, 0, 4, 0, 9, 7, 0, 0, 5, 0, 7, 4, 2, 0];
let tier = 0;
export const setTier = (n) => { tier = n; };
export const tune = makeTune({ beat: () => 0.2 + tier * 0.012, play: (i, at, voice) => {
  const bar = Math.floor(i / 16) % 6; if (bar > 3) return; const k = i % 16, base = 98 * 2 ** (-tier / 12) * (bar === 2 ? 1.33 : 1);
  if (BASS[k]) voice(base * BASS[k], at, 0.2, { type: 'triangle', vol: 0.34 });
  if (bar && TOP[(k + bar * 5) % 16]) voice(base * 4 * 2 ** (TOP[(k + bar * 5) % 16] / 12), at, 0.13, { type: 'sine', vol: 0.12, attack: 0.004 });
} });
