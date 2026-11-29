import { useState } from 'react';
import { usePersist } from '../lib/store.js';
import { useApp } from '../lib/app.js';
import { useT } from '../lib/i18n.js';
import { addDays, addMonths, daysInMonth, fmtDate, monthKey, weekday } from '../lib/time.js';
import Icon from './Icons.jsx';
import { Widget, Modal, Progress } from './ui.jsx';

export const FARDU = ['subuh', 'zohor', 'asar', 'maghrib', 'isyak'];
export const EXTRAS = ['dhuha', 'tahajud', 'quran', 'zikir_pagi', 'zikir_petang', 'sedekah'];

const dayScore = (r) => (r && !r.paused ? FARDU.filter((p) => r[p]).length : 0);

export default function Solat() {
  const { today } = useApp();
  const { t, lang } = useT();
  const [log, setLog] = usePersist('solat', {});
  const [extrasOn, setExtrasOn] = usePersist('solatExtras', EXTRAS);
  const [hist, setHist] = useState(false);
  const [hMonth, setHMonth] = useState(monthKey(today));
  const rec = log[today] || {};

  const flip = (k) => setLog((l) => ({ ...l, [today]: { ...(l[today] || {}), [k]: !(l[today] || {})[k] } }));

  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const counted = week.filter((k) => log[k] && !log[k].paused);
  const weekPct = counted.length ? (counted.reduce((s, k) => s + dayScore(log[k]), 0) / (counted.length * 5)) * 100 : 0;

  const mk = monthKey(today);
  const monthDays = Array.from({ length: Number(today.slice(8)) }, (_, i) => `${mk}-${String(i + 1).padStart(2, '0')}`);
  const mCounted = monthDays.filter((k) => log[k] && !log[k].paused);
  const monthPct = mCounted.length ? (mCounted.reduce((s, k) => s + dayScore(log[k]), 0) / (mCounted.length * 5)) * 100 : 0;

  const hn = daysInMonth(hMonth);
  const hLead = (weekday(hMonth + '-01') + 6) % 7;

  return (
    <Widget id="solat" title={t('w_solat')} icon="moon"
      actions={<button className="btn sm ghost" onClick={() => { setHMonth(monthKey(today)); setHist(true); }}><Icon name="history" size={15} />{t('solat_history')}</button>}>
      {rec.paused ? (
        <p className="paused-msg hand">{t('solat_paused')}</p>
      ) : (
        <div className="solat-row">
          {FARDU.map((p) => (
            <button key={p} className={'solat-btn' + (rec[p] ? ' on' : '')} aria-pressed={!!rec[p]} onClick={() => flip(p)}>
              <span className="solat-circle">{rec[p] ? '✓' : ''}</span>
              <span className="solat-name">{t(p)}</span>
            </button>
          ))}
        </div>
      )}
      {!rec.paused && extrasOn.length > 0 && (
        <>
          <p className="sub-label">{t('solat_extra')}</p>
          <div className="chips wrap">
            {EXTRAS.filter((e) => extrasOn.includes(e)).map((e) => (
              <button key={e} className={'chip check' + (rec[e] ? ' on' : '')} aria-pressed={!!rec[e]} onClick={() => flip(e)}>{rec[e] ? '✓ ' : ''}{t(e)}</button>
            ))}
          </div>
        </>
      )}
      <div className="solat-week" aria-label={t('solat_week')}>
        {week.map((k) => {
          const r = log[k];
          return (
            <div key={k} className={'wk-day' + (k === today ? ' today' : '')} title={k}>
              <span className="wk-dots">{r?.paused ? <em className="leaf">❀</em> : FARDU.map((p) => <i key={p} className={r?.[p] ? 'on' : ''} />)}</span>
              <small>{t('week_days')[weekday(k)]}</small>
            </div>
          );
        })}
      </div>
      <label className="toggle small-toggle">
        <input type="checkbox" checked={!!rec.paused} onChange={() => flip('paused')} />
        <span className="toggle-track"><span className="toggle-dot" /></span>
        <span>{t('solat_pause')}</span>
      </label>

      {hist && (
        <Modal title={t('solat_history')} onClose={() => setHist(false)}>
          <div className="hist-stats">
            <div><small>{t('solat_week')}</small><b>{Math.round(weekPct)}%</b><Progress value={weekPct} /></div>
            <div><small>{t('solat_month')}</small><b>{Math.round(monthPct)}%</b><Progress value={monthPct} /></div>
          </div>
          <div className="cal-head">
            <button className="icon-btn sm" onClick={() => setHMonth(addMonths(hMonth, -1))} aria-label="prev"><Icon name="left" size={16} /></button>
            <span className="cal-month hand">{fmtDate(hMonth + '-01', lang, { month: 'long', year: 'numeric' })}</span>
            <button className="icon-btn sm" onClick={() => setHMonth(addMonths(hMonth, 1))} aria-label="next"><Icon name="right" size={16} /></button>
          </div>
          <div className="hist-grid">
            {[1, 2, 3, 4, 5, 6, 0].map((i) => <span key={i} className="cal-wd">{t('week_days')[i]}</span>)}
            {Array.from({ length: hLead }).map((_, i) => <span key={'e' + i} />)}
            {Array.from({ length: hn }, (_, i) => {
              const k = `${hMonth}-${String(i + 1).padStart(2, '0')}`; const r = log[k]; const sc = dayScore(r);
              return (
                <div key={k} className={'hist-day' + (r?.paused ? ' paused' : '') + (k === today ? ' today' : '')} style={{ '--lvl': sc / 5 }}
                  title={r?.paused ? t('paused_day') : `${sc}/5`}>
                  <span>{i + 1}</span>
                  <small>{r?.paused ? '❀' : r ? `${sc}/5` : ''}</small>
                </div>
              );
            })}
          </div>
          <p className="sub-label">{t('solat_extra')}</p>
          <div className="chips wrap">
            {EXTRAS.map((e) => (
              <button key={e} className={'chip' + (extrasOn.includes(e) ? ' on' : '')} onClick={() => setExtrasOn((l) => (l.includes(e) ? l.filter((x) => x !== e) : [...l, e]))}>
                {extrasOn.includes(e) ? '✓ ' : ''}{t(e)}
              </button>
            ))}
          </div>
          <p className="muted small">{t('solat_private')}</p>
        </Modal>
      )}
    </Widget>
  );
}
