import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AppCtx, NowCtx, defaultSettings, WIDGETS, WIDGET_ICON, AUTO_BG, asset } from './lib/app.js';
import { usePersist, load, save } from './lib/store.js';
import { LangContext, makeT } from './lib/i18n.js';
import { todayKey, periodOf, klLocalToMs } from './lib/time.js';
import { notify } from './lib/notify.js';
import { chime, primeAudio } from './lib/sound.js';
import Icon from './components/Icons.jsx';
import { ToastProvider, useToast } from './components/ui.jsx';
import Hero from './components/Hero.jsx';
import Todo from './components/Todo.jsx';
import Calendar from './components/Calendar.jsx';
import Goals from './components/Goals.jsx';
import Dua from './components/Dua.jsx';
import Solat from './components/Solat.jsx';
import Pomodoro from './components/Pomodoro.jsx';
import Habits from './components/Habits.jsx';
import Notes from './components/Notes.jsx';
import Photos from './components/Photos.jsx';
import Sound from './components/Sound.jsx';
import Settings from './components/Settings.jsx';
import World, { Sky } from './components/World.jsx';

const COMPONENTS = { todo: Todo, calendar: Calendar, goals: Goals, dua: Dua, solat: Solat, pomodoro: Pomodoro, habits: Habits, notes: Notes, photos: Photos, sound: Sound };
const SPAN = { dua: 2, notes: 2 };
const FOCUS_SET = ['pomodoro', 'todo', 'dua', 'sound'];
const ROW = 8; const GAP = 16;

// Masonry cell: measures its content and spans just enough grid rows.
function Cell({ id, span, children }) {
  const ref = useRef(null);
  const [rows, setRows] = useState(40);
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const ro = new ResizeObserver(() => setRows(Math.max(1, Math.ceil(((el.firstElementChild?.offsetHeight || 0) + GAP) / (ROW + GAP)))));
    ro.observe(el.firstElementChild || el);
    return () => ro.disconnect();
  }, []);
  return <div ref={ref} className="cell" data-w={id} style={{ gridRowEnd: `span ${rows}`, gridColumnEnd: `span ${span}` }}>{children}</div>;
}

function Reminders() {
  const toast = useToast();
  useEffect(() => {
    const check = () => {
      const notes = load('notes', []);
      const now = Date.now(); let changed = false;
      const next = notes.map((n) => {
        if (n.remindAt && !n.notified && klLocalToMs(n.remindAt) <= now) {
          changed = true;
          const text = n.text.split('\n')[0].slice(0, 80);
          chime(); notify('My Cozy Space ♡', text); toast(text, 'bell');
          return { ...n, notified: true };
        }
        return n;
      });
      if (changed) save('notes', next);
    };
    check();
    const id = setInterval(check, 15000);
    return () => clearInterval(id);
  }, [toast]);
  return null;
}

export default function App() {
  const [stored, setStored] = usePersist('settings', defaultSettings);
  const settings = useMemo(() => ({ ...defaultSettings(), ...stored }), [stored]);
  const setSettings = useCallback((fn) => setStored((s) => (typeof fn === 'function' ? fn({ ...defaultSettings(), ...s }) : fn)), [setStored]);

  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    let id;
    const tick = () => { setNow(Date.now()); id = setTimeout(tick, 1000 - (Date.now() % 1000) + 5); };
    tick();
    const vis = () => document.visibilityState === 'visible' && setNow(Date.now());
    document.addEventListener('visibilitychange', vis);
    return () => { clearTimeout(id); document.removeEventListener('visibilitychange', vis); };
  }, []);

  const today = todayKey(now);
  const period = periodOf(now);
  const env = settings.env === 'auto' ? period : settings.env;
  const bg = settings.bg === 'auto' ? AUTO_BG[env] : settings.bg;
  const [photosVersion, setPV] = useState(0);
  const bumpPhotos = useCallback(() => setPV((v) => v + 1), []);
  const [showSettings, setShowSettings] = useState(false);
  const [focus, setFocus] = useState(false);
  const mainRef = useRef(null);
  const gridRef = useRef(null);
  const [cols, setCols] = useState(3);

  // carry unfinished tasks forward to today (once per day)
  useEffect(() => {
    if (!settings.carry) return;
    if (load('lastCarry', '') === today) return;
    const tasks = load('tasks', {});
    const moved = [];
    const next = {};
    for (const [k, list] of Object.entries(tasks)) {
      if (k < today) {
        next[k] = list.filter((x) => x.done);
        list.filter((x) => !x.done).forEach((x) => moved.push({ ...x, carried: x.carried || k }));
      } else next[k] = list;
    }
    if (moved.length) next[today] = [...moved, ...(next[today] || [])];
    save('tasks', next);
    save('lastCarry', today);
  }, [today, settings.carry]);

  // responsive column count for the widget grid
  useLayoutEffect(() => {
    const el = gridRef.current; if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setCols(Math.max(1, Math.min(4, Math.floor((e.contentRect.width + GAP) / (300 + GAP))))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => { document.documentElement.lang = settings.lang; }, [settings.lang]);
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape' && focus && !document.querySelector('.modal')) setFocus(false); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [focus]);
  useEffect(() => {
    const once = () => primeAudio();
    window.addEventListener('pointerdown', once, { once: true });
    return () => window.removeEventListener('pointerdown', once);
  }, []);

  const fsEl = document.documentElement;
  const canFullscreen = !!(fsEl.requestFullscreen || fsEl.webkitRequestFullscreen);
  const toggleFullscreen = () => {
    const isFs = document.fullscreenElement || document.webkitFullscreenElement;
    if (isFs) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else (fsEl.requestFullscreen || fsEl.webkitRequestFullscreen).call(fsEl)?.catch?.(() => {});
  };

  const t = useMemo(() => makeT(settings.lang), [settings.lang]);
  const lang = useMemo(() => ({ lang: settings.lang, t }), [settings.lang, t]);
  const app = useMemo(() => ({ today, period, env, settings, setSettings, photosVersion, bumpPhotos }), [today, period, env, settings, setSettings, photosVersion, bumpPhotos]);

  const animOn = settings.anim && !settings.reduced;
  const shown = settings.widgets.filter((w) => w.on && WIDGETS.includes(w.id) && (!focus || FOCUS_SET.includes(w.id)));
  // newly added widgets (after an update) still appear
  WIDGETS.forEach((id) => { if (!settings.widgets.some((w) => w.id === id) && (!focus || FOCUS_SET.includes(id))) shown.push({ id, on: true }); });

  const jump = (id) => {
    const el = document.getElementById('w-' + id); if (!el) return;
    el.scrollIntoView({ behavior: settings.reduced ? 'auto' : 'smooth', block: 'start' });
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  };

  return (
    <LangContext.Provider value={lang}>
      <AppCtx.Provider value={app}>
        <NowCtx.Provider value={now}>
          <ToastProvider>
            <Reminders />
            <div className={`app env-${env}${animOn ? '' : ' anim-off'}${settings.reduced ? ' reduced' : ''}${focus ? ' focus' : ''}`}
              style={{ '--spd': settings.speed }}>
              <div className="bg" key={bg} style={{ backgroundImage: `url(${asset(bg)})` }} />
              <div className="bg-veil" />
              <Sky env={env} />

              {!focus && (
                <nav className="rail paper" aria-label="My Cozy Space">
                  <button className="rail-logo" onClick={() => mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="My Cozy Space">
                    <img src="./icon-192.png" alt="" />
                  </button>
                  {shown.map((w) => (
                    <button key={w.id} className="rail-btn" onClick={() => jump(w.id)} title={t('w_' + w.id)} aria-label={t('w_' + w.id)}>
                      <Icon name={WIDGET_ICON[w.id]} size={20} />
                    </button>
                  ))}
                  <span className="grow" />
                  <button className="rail-btn" onClick={() => setShowSettings(true)} title={t('settings')} aria-label={t('settings')}><Icon name="gear" size={20} /></button>
                </nav>
              )}

              <main className="main" ref={mainRef}>
                <Hero onFocus={() => setFocus((f) => !f)} onSettings={() => setShowSettings(true)} onFullscreen={toggleFullscreen} canFullscreen={canFullscreen} />
                {focus && <button className="btn exit-focus" onClick={() => setFocus(false)}><Icon name="x" size={16} />{t('exit_focus')}</button>}
                <div className="grid" ref={gridRef} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridAutoRows: ROW + 'px' }}>
                  {shown.map((w) => {
                    const C = COMPONENTS[w.id];
                    return <Cell key={w.id} id={w.id} span={cols >= 3 ? (SPAN[w.id] || 1) : 1}><C /></Cell>;
                  })}
                </div>
                <footer className="foot">
                  <span>Made with love <span className="heart">♡</span> Omma Sha</span>
                </footer>
              </main>

              <World env={env} />
            </div>
            {showSettings && <Settings onClose={() => setShowSettings(false)} />}
          </ToastProvider>
        </NowCtx.Provider>
      </AppCtx.Provider>
    </LangContext.Provider>
  );
}
