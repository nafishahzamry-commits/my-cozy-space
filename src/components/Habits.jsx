import { useState } from 'react';
import { usePersist, uid } from '../lib/store.js';
import { useApp } from '../lib/app.js';
import { useT } from '../lib/i18n.js';
import Icon from './Icons.jsx';
import { Widget, Modal } from './ui.jsx';

const ICONS = ['drop', 'pill', 'dumbbell', 'book', 'moon', 'heart', 'leaf', 'star', 'sun', 'sparkle'];

export const defaultHabits = (lang) => [
  { id: 'water', name: lang === 'en' ? 'Drink water' : 'Minum air', icon: 'drop', target: 8, unit: lang === 'en' ? 'glasses' : 'gelas', water: true },
  { id: 'vitamin', name: lang === 'en' ? 'Vitamins' : 'Ambil vitamin', icon: 'pill', target: 1, unit: '' },
  { id: 'exercise', name: lang === 'en' ? 'Exercise' : 'Senaman', icon: 'dumbbell', target: 1, unit: '' },
  { id: 'reading', name: lang === 'en' ? 'Reading' : 'Membaca', icon: 'book', target: 1, unit: '' },
  { id: 'sleep', name: lang === 'en' ? 'Sleep early' : 'Tidur awal', icon: 'moon', target: 1, unit: '' },
  { id: 'selfcare', name: lang === 'en' ? 'Self-care' : 'Rawat diri', icon: 'heart', target: 1, unit: '' },
];

function Ring({ value, target, icon }) {
  const f = target ? Math.min(1, value / target) : 0; const R = 15; const C = 2 * Math.PI * R;
  return (
    <span className={'h-ring' + (f >= 1 ? ' full' : '')}>
      <svg viewBox="0 0 36 36" aria-hidden><circle cx="18" cy="18" r={R} className="ring-bg" /><circle cx="18" cy="18" r={R} className="ring-fg" strokeDasharray={C} strokeDashoffset={C * (1 - f)} transform="rotate(-90 18 18)" /></svg>
      <Icon name={icon} size={15} />
    </span>
  );
}

export default function Habits() {
  const { today } = useApp();
  const { t, lang } = useT();
  const [habits, setHabits] = usePersist('habits', () => defaultHabits(lang));
  const [log, setLog] = usePersist('habitLog', {});
  const [edit, setEdit] = useState(false);
  const day = log[today] || {};

  const setCount = (id, v) => setLog((l) => ({ ...l, [today]: { ...(l[today] || {}), [id]: Math.max(0, v) } }));
  const water = habits.find((h) => h.water);
  const others = habits.filter((h) => !h.water);

  return (
    <Widget id="habits" title={t('w_habits')} icon="drop"
      actions={<button className="icon-btn sm" onClick={() => setEdit(true)} aria-label={t('habits_edit')} title={t('habits_edit')}><Icon name="edit" size={16} /></button>}>
      {water && (
        <div className="water">
          <div className="water-head">
            <span><Icon name="drop" size={16} /> {water.name}</span>
            <b>{day[water.id] || 0}/{water.target} {water.unit}</b>
          </div>
          <div className="glasses">
            {Array.from({ length: water.target }).map((_, i) => {
              const full = i < (day[water.id] || 0);
              return (
                <button key={i} className={'glass' + (full ? ' full' : '')} aria-label={`${i + 1}`}
                  onClick={() => setCount(water.id, full && i + 1 === (day[water.id] || 0) ? i : i + 1)}>
                  <svg viewBox="0 0 24 30" aria-hidden><path d="M3 3h18l-2.2 24H5.2z" className="g-out" /><path d="M4.6 12h14.8l-1.4 14.2H6z" className="g-water" /></svg>
                </button>
              );
            })}
          </div>
        </div>
      )}
      <ul className="habit-list">
        {others.map((h) => {
          const v = day[h.id] || 0;
          return (
            <li key={h.id} className={'habit' + (v >= h.target ? ' done' : '')}>
              <button className="habit-main" onClick={() => setCount(h.id, v >= h.target ? 0 : v + 1)}>
                <Ring value={v} target={h.target} icon={h.icon} />
                <span className="habit-name">{h.name}</span>
              </button>
              <span className="habit-count">{v}/{h.target}{h.unit ? ' ' + h.unit : ''}</span>
              {h.target > 1 && <>
                <button className="icon-btn xs" onClick={() => setCount(h.id, v - 1)} aria-label="-"><Icon name="minus" size={14} /></button>
                <button className="icon-btn xs" onClick={() => setCount(h.id, v + 1)} aria-label="+"><Icon name="plus" size={14} /></button>
              </>}
            </li>
          );
        })}
      </ul>

      {edit && (
        <Modal title={t('habits_edit')} onClose={() => setEdit(false)} footer={<button className="btn primary" onClick={() => setEdit(false)}>{t('done')}</button>}>
          <div className="habit-edit">
            {habits.map((h) => (
              <div key={h.id} className="he-row">
                <select value={h.icon} onChange={(e) => setHabits((l) => l.map((x) => (x.id === h.id ? { ...x, icon: e.target.value } : x)))} aria-label="icon">
                  {ICONS.map((i) => <option key={i} value={i}>{i}</option>)}
                </select>
                <input value={h.name} onChange={(e) => setHabits((l) => l.map((x) => (x.id === h.id ? { ...x, name: e.target.value } : x)))} aria-label={t('habit_name')} />
                <input type="number" min={1} max={30} value={h.target} className="num" aria-label={t('habit_target')}
                  onChange={(e) => setHabits((l) => l.map((x) => (x.id === h.id ? { ...x, target: Math.max(1, Math.min(30, +e.target.value || 1)) } : x)))} />
                <input value={h.unit} placeholder={t('habit_unit')} className="unit" aria-label={t('habit_unit')}
                  onChange={(e) => setHabits((l) => l.map((x) => (x.id === h.id ? { ...x, unit: e.target.value } : x)))} />
                <button className="icon-btn xs" onClick={() => setHabits((l) => l.filter((x) => x.id !== h.id))} aria-label={t('delete')}><Icon name="trash" size={15} /></button>
              </div>
            ))}
            <button className="btn ghost" onClick={() => setHabits((l) => [...l, { id: uid(), name: lang === 'en' ? 'New habit' : 'Tabiat baharu', icon: 'star', target: 1, unit: '' }])}>
              <Icon name="plus" size={16} />{t('habit_add')}
            </button>
          </div>
        </Modal>
      )}
    </Widget>
  );
}
