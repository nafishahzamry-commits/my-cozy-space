import { useEffect, useState } from 'react';
import { usePersist, uid } from '../lib/store.js';
import { useApp } from '../lib/app.js';
import { useT } from '../lib/i18n.js';
import { addDays, addMonths, fmtDate, monthKey, weekStart } from '../lib/time.js';
import Icon from './Icons.jsx';
import { Widget, Progress, Seg } from './ui.jsx';

const CATS = ['personal', 'business', 'family', 'spiritual'];

export default function Goals() {
  const { today } = useApp();
  const { t, lang } = useT();
  const [goals, setGoals] = usePersist('goals', []);
  const [period, setPeriod] = usePersist('goalsTab', 'week');
  const curKey = period === 'week' ? weekStart(today) : monthKey(today);
  const [pkey, setPkey] = useState(curKey);
  const [text, setText] = useState('');
  const [cat, setCat] = useState('personal');
  const [filter, setFilter] = useState('all');

  useEffect(() => { setPkey(curKey); }, [curKey]);

  const inPeriod = goals.filter((g) => g.period === period && g.pkey === pkey);
  const list = inPeriod.filter((g) => filter === 'all' || g.cat === filter);
  const pct = inPeriod.length ? inPeriod.reduce((s, g) => s + (g.done ? 100 : g.progress || 0), 0) / inPeriod.length : 0;

  const shift = (n) => setPkey(period === 'week' ? addDays(pkey, 7 * n) : addMonths(pkey, n));
  const label = pkey === curKey ? (period === 'week' ? t('this_week') : t('this_month'))
    : period === 'week' ? `${fmtDate(pkey, lang, { day: 'numeric', month: 'short' })} – ${fmtDate(addDays(pkey, 6), lang, { day: 'numeric', month: 'short' })}`
      : fmtDate(pkey + '-01', lang, { month: 'long', year: 'numeric' });

  const upd = (id, patch) => setGoals((l) => l.map((g) => (g.id === id ? { ...g, ...patch } : g)));

  const add = (e) => {
    e.preventDefault();
    const v = text.trim(); if (!v) return;
    setGoals((l) => [...l, { id: uid(), text: v, cat, period, pkey, progress: 0, done: false }]);
    setText('');
  };

  return (
    <Widget id="goals" title={t('w_goals')} icon="target"
      actions={<Seg small value={period} onChange={setPeriod} options={[['week', t('goals_week')], ['month', t('goals_month')]]} />}>
      <div className="period-nav">
        <button className="icon-btn sm" onClick={() => shift(-1)} aria-label="prev"><Icon name="left" size={16} /></button>
        <button className="chip" onClick={() => setPkey(curKey)}>{label}</button>
        <button className="icon-btn sm" onClick={() => shift(1)} aria-label="next"><Icon name="right" size={16} /></button>
        <span className="pct">{Math.round(pct)}%</span>
      </div>
      <Progress value={pct} label={t('progress')} />
      <div className="chips">
        {['all', ...CATS].map((c) => (
          <button key={c} className={'chip' + (filter === c ? ' on' : '') + ' gc-' + c} onClick={() => setFilter(c)}>{c === 'all' ? t('dua_all') : t('cat_' + c)}</button>
        ))}
      </div>
      <ul className="goal-list">
        {list.length === 0 && <li className="empty">{t('goal_empty')}</li>}
        {list.map((g) => (
          <li key={g.id} className={'goal gc-' + g.cat + (g.done ? ' done' : '')}>
            <label className="cbox">
              <input type="checkbox" checked={g.done} onChange={() => upd(g.id, { done: !g.done, progress: !g.done ? 100 : Math.min(g.progress, 75) })} />
              <span className="cbox-ui" />
            </label>
            <div className="goal-main">
              <span className="goal-text">{g.text}</span>
              <div className="goal-meta">
                <span className={'tag gc-' + g.cat}>{t('cat_' + g.cat)}</span>
                <input type="range" min={0} max={100} step={10} value={g.done ? 100 : g.progress || 0} aria-label={t('progress')}
                  onChange={(e) => upd(g.id, { progress: +e.target.value, done: +e.target.value === 100 })} />
                <span className="goal-pct">{g.done ? 100 : g.progress || 0}%</span>
              </div>
            </div>
            <button className="icon-btn xs" onClick={() => setGoals((l) => l.filter((x) => x.id !== g.id))} aria-label={t('delete')}><Icon name="trash" size={15} /></button>
          </li>
        ))}
      </ul>
      <form className="add-row" onSubmit={add}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t('goal_ph')} aria-label={t('goal_ph')} />
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label={t('ev_cat')}>
          {CATS.map((c) => <option key={c} value={c}>{t('cat_' + c)}</option>)}
        </select>
        <button className="btn primary icon-only" aria-label={t('add')}><Icon name="plus" /></button>
      </form>
    </Widget>
  );
}
