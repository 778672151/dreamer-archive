// 音效：默认静音，只有用户点过开关才出声。
// 不依赖任何音频文件，全部用 WebAudio 现场合成，体积为零。

let ctx = null;
let muted = true;

export function setMuted(value) {
  muted = Boolean(value);
}

export function isMuted() {
  return muted;
}

// 必须在用户手势里调用一次，浏览器才允许出声。
export function unlock() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return;
  }
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  try {
    ctx = new AudioCtx();
  } catch {
    ctx = null;
  }
}

function tone(freq, duration, gain, type = 'sine', delay = 0) {
  if (muted || !ctx || ctx.state !== 'running') return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export const sfx = {
  pick() {
    tone(660, 0.09, 0.05);
    tone(990, 0.06, 0.03, 'sine', 0.035);
  },
  back() {
    tone(420, 0.08, 0.04);
  },
  turn() {
    tone(520, 0.5, 0.03, 'triangle');
    tone(780, 0.6, 0.02, 'sine', 0.06);
  },
  finish() {
    tone(523.25, 0.5, 0.045, 'sine');
    tone(659.25, 0.55, 0.035, 'sine', 0.1);
    tone(783.99, 0.7, 0.03, 'sine', 0.2);
  }
};
