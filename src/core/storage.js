// localStorage 只存一个静音偏好。答案不进任何存储。
// 默认静音：没手动开过，就当关着。

const MUTE_KEY = 'dreamer-muted';

function safeGet(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // 隐私模式或存储被禁用时静默降级
  }
}

export function loadMuted() {
  return safeGet(MUTE_KEY) !== '0';
}

export function saveMuted(muted) {
  safeSet(MUTE_KEY, muted ? '1' : '0');
}
