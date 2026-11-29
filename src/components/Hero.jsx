import { useApp, useNow } from '../lib/app.js';
import { useT } from '../lib/i18n.js';
import { klDate, locale, TZ } from '../lib/time.js';
import Icon from './Icons.jsx';

export default function Hero({ onFocus, onSettings, onFullscreen, canFullscreen }) {
  const { period, env, settings, setSettings } = useApp();
  const now = useNow();
  const { t, lang } = useT();
  const d = klDate(now);
  let h = d.getUTCHours(); const m = String(d.getUTCMinutes()).padStart(2, '0'); const s = String(d.getUTCSeconds()).padStart(2, '0');
  let ampm = '';
  if (!settings.clock24) { ampm = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; }
  const hh = settings.clock24 ? String(h).padStart(2, '0') : String(h);
  const dateStr = new Intl.DateTimeFormat(locale(lang), { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now);
  const animOn = settings.anim && !settings.reduced;

  return (
    <section className="hero paper" id="w-clock" aria-label={t('w_clock')}>
      <span className="washi washi-tr" />
      <span className="clip" aria-hidden />
      <div className="hero-left">
        <p className="brand hand">My Cozy Space <span>by Omma Sha</span></p>
        <h1 className="greet">{t('greet_' + period)}{settings.name ? <>, <b>{settings.name}</b></> : ''} <span className="heart">♡</span></h1>
        <p className="tagline">{t('tagline')}</p>
      </div>
      <div className="hero-clock">
        <div className="time" aria-live="off">
          <span>{hh}</span><span className="colon">:</span><span>{m}</span>
          <span className="time-side"><small className="secs">{s}</small>{ampm && <small className="ampm">{ampm}</small>}</span>
        </div>
        <p className="date">{dateStr}</p>
      </div>
      <div className="hero-tools">
        <span className="env-chip" title={t('s_env')}><Icon name={env === 'night' ? 'moon' : 'sun'} size={16} />{t('env_' + env)}{settings.env !== 'auto' && ' •'}</span>
        <div className="hero-btns">
          <button className="icon-btn" onClick={() => setSettings((x) => ({ ...x, anim: !animOn, reduced: false }))} aria-label={animOn ? t('pause_anim') : t('play_anim')} title={animOn ? t('pause_anim') : t('play_anim')}><Icon name={animOn ? 'pause' : 'play'} /></button>
          <button className="icon-btn" onClick={onFocus} aria-label={t('focus_mode')} title={t('focus_mode')}><Icon name="focus" /></button>
          {canFullscreen && <button className="icon-btn" onClick={onFullscreen} aria-label={t('fullscreen')} title={t('fullscreen')}><Icon name="expand" /></button>}
          <button className="icon-btn" onClick={onSettings} aria-label={t('settings')} title={t('settings')}><Icon name="gear" /></button>
        </div>
      </div>
    </section>
  );
}
