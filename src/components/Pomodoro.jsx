import { useEffect, useRef } from 'react';
import { usePersist } from '../lib/store.js';
import { useApp, useNow } from '../lib/app.js';
import { useT } from '../lib/i18n.js';
import { chime } from '../lib/sound.js';
import { notify } from '../lib/notify.js';
import Icon from './Icons.jsx';
import { Widget, Seg, useToast } from './ui.jsx';

const MODES = ['focus', 'short', 'long', 'custom'];
const DEF = { mode: 'focus', mins: { focus: 25, short: 5, long: 15, custom: 45 }, running: false, endAt: 0, remaining: 25 * 60000, streak: 0 };

export default function Pomodoro() {
  const { today } = useApp();
  const now = useNow();
  const { t } = useT();
  const toast = useToast();
  const [st, setSt] = usePersist('pomodoro', DEF);
  const [counts, setCounts] = usePersist('pomoCount', {});
  const firing = useRef(false);

  const total = st.mins[st.mode] * 60000;
  const left = st.running ? Math.max(0, st.endAt - now) : st.remaining;

  // timer is timestamp-based, so it stays correct across tab switches, sleep and reloads
  useEffect(() => {
    if (!st.running || now < st.endAt || firing.current) return;
    firing.current = true;
    const wasFocus = st.mode === 'focus' || st.mode === 'custom';
    chime();
    const msg = wasFocus ? t('focus_done') : t('break_done');
    notify('My Cozy Space', msg); toast(msg, 'timer');
    if (wasFocus) setCounts((c) => ({ ...c, [today]: (c[today] || 0) + 1 }));
    setSt((s) => {
      const streak = wasFocus ? s.streak + 1 : s.streak;
      const next = wasFocus ? (streak % 4 === 0 ? 'long' : 'short') : 'focus';
      return { ...s, streak, mode: next, running: false, endAt: 0, remaining: s.mins[next] * 60000 };
    });
    setTimeout(() => { firing.current = false; }, 500);
  }, [now, st, today, t, toast, setCounts, setSt]);

  const setMode = (mode) => setSt((s) => ({ ...s, mode, running: false, endAt: 0, remaining: s.mins[mode] * 60000 }));
  const start = () => setSt((s) => ({ ...s, running: true, endAt: Date.now() + s.remaining }));
  const pause = () => setSt((s) => ({ ...s, running: false, remaining: Math.max(0, s.endAt - Date.now()) }));
  const reset = () => setSt((s) => ({ ...s, running: false, endAt: 0, remaining: s.mins[s.mode] * 60000 }));
  const setMins = (v) => {
    const m = Math.max(1, Math.min(180, Number(v) || 1));
    setSt((s) => ({ ...s, mins: { ...s.mins, [s.mode]: m }, ...(s.running ? {} : { remaining: m * 60000 }) }));
  };

  const secs = Math.ceil(left / 1000);
  const mm = String(Math.floor(secs / 60)).padStart(2, '0'); const ss = String(secs % 60).padStart(2, '0');
  const frac = total ? 1 - left / total : 0;
  const R = 52; const C = 2 * Math.PI * R;
  const paused = !st.running && st.remaining < total && st.remaining > 0;

  return (
    <Widget id="pomodoro" title={t('w_pomodoro')} icon="timer">
      <Seg small value={st.mode} onChange={setMode} options={MODES.map((m) => [m, t('p_' + m)])} />
      <div className="pomo">
        <svg viewBox="0 0 120 120" className="pomo-ring" aria-hidden>
          <circle cx="60" cy="60" r={R} className="ring-bg" />
          <circle cx="60" cy="60" r={R} className="ring-fg" strokeDasharray={C} strokeDashoffset={C * (1 - frac)} transform="rotate(-90 60 60)" />
        </svg>
        <div className="pomo-time" role="timer" aria-live="off">{mm}:{ss}</div>
        <img src="./assets/coffee.webp" alt="" className={'pomo-cup' + (st.running ? ' steam' : '')} />
      </div>
      <div className="pomo-ctrl">
        {st.running
          ? <button className="btn primary" onClick={pause}><Icon name="pause" size={16} />{t('pause')}</button>
          : <button className="btn primary" onClick={start} disabled={left <= 0}><Icon name="play" size={16} />{paused ? t('resume') : t('start')}</button>}
        <button className="btn ghost" onClick={reset}><Icon name="reset" size={16} />{t('reset')}</button>
      </div>
      <div className="pomo-foot">
        <label className="mins">
          <input type="number" min={1} max={180} value={st.mins[st.mode]} onChange={(e) => setMins(e.target.value)} aria-label={t('minutes')} />
          <span>{t('minutes')}</span>
        </label>
        <span className="pomo-count"><Icon name="heart" size={14} /> <b>{counts[today] || 0}</b> {t('sessions_today')}</span>
      </div>
    </Widget>
  );
}
