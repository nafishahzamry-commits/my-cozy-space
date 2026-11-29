// All "today" logic uses Malaysia time (Asia/Kuala_Lumpur, UTC+8, no DST).
export const TZ = 'Asia/Kuala_Lumpur';
const OFFSET = 8 * 3600e3;

export const klDate = (ms = Date.now()) => new Date(ms + OFFSET); // read with getUTC*
export const keyOf = (d) => d.toISOString().slice(0, 10);
export const todayKey = (ms = Date.now()) => keyOf(klDate(ms));
export const parseKey = (k) => new Date(k + 'T00:00:00Z');
export function addDays(k, n) { const d = parseKey(k); d.setUTCDate(d.getUTCDate() + n); return keyOf(d); }
export const weekday = (k) => parseKey(k).getUTCDay(); // 0 = Sunday
export function weekStart(k) { const wd = (weekday(k) + 6) % 7; return addDays(k, -wd); } // Monday
export const monthKey = (k) => k.slice(0, 7);
export function addMonths(mk, n) {
  let [y, m] = mk.split('-').map(Number);
  m += n; while (m > 12) { m -= 12; y++; } while (m < 1) { m += 12; y--; }
  return `${y}-${String(m).padStart(2, '0')}`;
}
export const daysInMonth = (mk) => { const [y, m] = mk.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };

// KL wall-clock string "YYYY-MM-DDTHH:MM" -> epoch ms
export const klLocalToMs = (s) => Date.parse(s + ':00+08:00');
export const msToKlLocal = (ms) => klDate(ms).toISOString().slice(0, 16);

export function periodOf(ms = Date.now()) {
  const d = klDate(ms);
  const h = d.getUTCHours() + d.getUTCMinutes() / 60;
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 16) return 'afternoon';
  if (h >= 16 && h < 19.5) return 'evening';
  return 'night';
}

export const locale = (lang) => (lang === 'ms' ? 'ms-MY' : 'en-GB');

export function fmtDate(k, lang, opts) {
  return new Intl.DateTimeFormat(locale(lang), { timeZone: 'UTC', ...opts }).format(parseKey(k));
}
