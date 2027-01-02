// Shared backend helpers for ban-day-du/src/ext/*

export const EXT_REV = 78;
export const VN_MS = 7 * 3600000;

export function cleanStr(v, maxLen = 200) {
  return String(v == null ? '' : v).trim().slice(0, maxLen);
}

export function parseJsonSafe(s, fallback) {
  try {
    const v = JSON.parse(s);
    return v == null ? fallback : v;
  } catch {
    return fallback;
  }
}

export function round2(v) {
  return Math.round((Number(v) || 0) * 100) / 100;
}

export function monthNowVn(nowMs = Date.now()) {
  return new Date(nowMs + VN_MS).toISOString().slice(0, 7);
}

export function timingSafeEq(a, b) {
  const sa = String(a || '');
  const sb = String(b || '');
  if (sa.length !== sb.length) return false;
  let diff = 0;
  for (let i = 0; i < sa.length; i++) diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  return diff === 0;
}
