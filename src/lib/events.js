import { parseKey, weekday } from './time.js';

// Does a (possibly recurring) event happen on date key k?
export function occursOn(ev, k) {
  if (k < ev.date) return false;
  if (ev.until && k > ev.until) return false;
  switch (ev.repeat) {
    case 'daily': return true;
    case 'weekly': return weekday(k) === weekday(ev.date);
    case 'monthly': return k.slice(8) === ev.date.slice(8);
    case 'yearly': return k.slice(5) === ev.date.slice(5);
    default: return k === ev.date;
  }
}

export function eventsOn(events, k) {
  return events.filter((e) => occursOn(e, k)).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
}

// ---------- ICS export ----------
const esc = (s = '') => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function fold(line) {
  const out = []; let s = line;
  while (s.length > 74) { out.push(s.slice(0, 74)); s = ' ' + s.slice(74); }
  out.push(s); return out.join('\r\n');
}
const compact = (k) => k.replace(/-/g, '');
function addHour(time) { const [h, m] = time.split(':').map(Number); const t = Math.min(h * 60 + m + 60, 23 * 60 + 59); return `${String(Math.floor(t / 60)).padStart(2, '0')}${String(t % 60).padStart(2, '0')}00`; }
function nextDay(k) { const d = parseKey(k); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); }

export function toICS(events) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Omma Sha//My Cozy Space//MS', 'CALSCALE:GREGORIAN',
    'BEGIN:VTIMEZONE', 'TZID:Asia/Kuala_Lumpur', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:+0800', 'TZOFFSETTO:+0800', 'TZNAME:MYT', 'END:STANDARD', 'END:VTIMEZONE'];
  for (const e of events) {
    lines.push('BEGIN:VEVENT', `UID:${e.uid || e.id}@mycozyspace`, `DTSTAMP:${stamp}`);
    if (e.time) {
      lines.push(`DTSTART;TZID=Asia/Kuala_Lumpur:${compact(e.date)}T${e.time.replace(':', '')}00`);
      lines.push(`DTEND;TZID=Asia/Kuala_Lumpur:${compact(e.date)}T${e.end ? e.end.replace(':', '') + '00' : addHour(e.time)}`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${compact(e.date)}`, `DTEND;VALUE=DATE:${compact(nextDay(e.date))}`);
    }
    if (e.repeat && e.repeat !== 'none') lines.push(`RRULE:FREQ=${e.repeat.toUpperCase()}${e.until ? ';UNTIL=' + compact(e.until) : ''}`);
    lines.push(fold('SUMMARY:' + esc(e.title)));
    if (e.notes) lines.push(fold('DESCRIPTION:' + esc(e.notes)));
    if (e.cat) lines.push('CATEGORIES:' + esc(e.cat));
    if (e.important) lines.push('PRIORITY:1');
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

// ---------- ICS import ----------
const unesc = (s = '') => s.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');

function parseDT(value, params) {
  // returns { date: 'YYYY-MM-DD', time: 'HH:MM' | '' } in Malaysia time
  const v = value.trim();
  if (/^\d{8}$/.test(v) || params.VALUE === 'DATE') {
    return { date: `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}`, time: '' };
  }
  const m = v.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/);
  if (!m) return null;
  if (m[7]) { // UTC -> Malaysia
    const ms = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) + 8 * 3600e3;
    const iso = new Date(ms).toISOString();
    return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
  }
  return { date: `${m[1]}-${m[2]}-${m[3]}`, time: `${m[4]}:${m[5]}` }; // floating / TZID: keep wall-clock time
}

export function fromICS(text) {
  const raw = text.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/);
  const out = []; let cur = null;
  for (const line of raw) {
    if (line === 'BEGIN:VEVENT') { cur = {}; continue; }
    if (line === 'END:VEVENT') { if (cur) out.push(cur); cur = null; continue; }
    if (!cur) continue;
    const i = line.indexOf(':'); if (i < 0) continue;
    const left = line.slice(0, i); const value = line.slice(i + 1);
    const [name, ...ps] = left.split(';');
    const params = Object.fromEntries(ps.map((p) => p.split('=')));
    cur[name.toUpperCase()] = { value, params };
  }
  const events = [];
  for (const c of out) {
    if (!c.DTSTART) continue;
    const s = parseDT(c.DTSTART.value, c.DTSTART.params); if (!s) continue;
    const e = c.DTEND && parseDT(c.DTEND.value, c.DTEND.params);
    let repeat = 'none'; let until = '';
    if (c.RRULE) {
      const r = Object.fromEntries(c.RRULE.value.split(';').map((p) => p.split('=')));
      const f = (r.FREQ || '').toLowerCase();
      if (!r.INTERVAL || r.INTERVAL === '1') repeat = f;
      if (r.UNTIL) { const u = parseDT(r.UNTIL, {}); if (u) until = u.date; }
    }
    events.push({
      uid: c.UID?.value || '', title: unesc(c.SUMMARY?.value || '(tanpa tajuk)'), date: s.date, time: s.time,
      end: e && e.date === s.date && s.time ? e.time : '', notes: unesc(c.DESCRIPTION?.value || ''),
      cat: 'personal', important: c.PRIORITY?.value === '1', repeat: ['daily', 'weekly', 'monthly', 'yearly'].includes(repeat) ? repeat : 'none', until,
    });
  }
  return events;
}

// Saves a file. Inside the Claude artifact viewer, files go through its "downloads"
// capability; elsewhere a normal browser download is used.
export async function download(name, text, type = 'text/plain') {
  if (window.self !== window.top && window.claude?.use) {
    const d = await window.claude.use('downloads');
    if (d) {
      try { await d.save({ filename: name, data: text }); return 'saved'; } catch (e) { return e?.code || 'error'; }
    }
  }
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return 'saved';
}
