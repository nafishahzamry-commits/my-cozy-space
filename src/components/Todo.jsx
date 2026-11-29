import { useEffect, useRef, useState } from 'react';
import { usePersist, uid } from '../lib/store.js';
import { useApp } from '../lib/app.js';
import { useT } from '../lib/i18n.js';
import { addDays, fmtDate } from '../lib/time.js';
import Icon from './Icons.jsx';
import { Widget, Progress } from './ui.jsx';

const PRIOS = ['high', 'med', 'low'];

export default function Todo() {
  const { today } = useApp();
  const { t, lang } = useT();
  const [tasks, setTasks] = usePersist('tasks', {});
  const [day, setDay] = useState(today);
  const [text, setText] = useState('');
  const [prio, setPrio] = useState('med');
  const [editing, setEditing] = useState(null);
  const [celebrate, setCelebrate] = useState(false);
  const listRef = useRef(null);
  const drag = useRef(null);
  const [dragId, setDragId] = useState(null);

  useEffect(() => { setDay(today); }, [today]);

  const list = tasks[day] || [];
  const doneCount = list.filter((x) => x.done).length;
  const pct = list.length ? (doneCount / list.length) * 100 : 0;

  const setList = (fn) => setTasks((all) => ({ ...all, [day]: fn(all[day] || []) }));

  const add = (e) => {
    e.preventDefault();
    const v = text.trim(); if (!v) return;
    setList((l) => [...l, { id: uid(), text: v, done: false, prio }]);
    setText('');
  };

  const toggle = (id) => {
    const willAllDone = list.length > 0 && list.every((x) => (x.id === id ? !x.done : x.done));
    setList((l) => l.map((x) => (x.id === id ? { ...x, done: !x.done } : x)));
    if (willAllDone) { setCelebrate(true); setTimeout(() => setCelebrate(false), 3200); }
  };

  // pointer-based drag (works with mouse, Apple Pencil and touch)
  const onGripDown = (e, id) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id };
    setDragId(id);
  };
  const onGripMove = (e) => {
    if (!drag.current) return;
    const items = [...listRef.current.querySelectorAll('[data-id]')];
    const y = e.clientY;
    let target = items.length - 1;
    for (let i = 0; i < items.length; i++) {
      const r = items[i].getBoundingClientRect();
      if (y < r.top + r.height / 2) { target = i; break; }
    }
    setList((l) => {
      const from = l.findIndex((x) => x.id === drag.current.id);
      if (from < 0 || from === target) return l;
      const copy = [...l]; const [it] = copy.splice(from, 1); copy.splice(target, 0, it); return copy;
    });
  };
  const onGripUp = () => { drag.current = null; setDragId(null); };

  const dayLabel = day === today ? t('today') : day === addDays(today, -1) ? t('yesterday') : day === addDays(today, 1) ? t('tomorrow')
    : fmtDate(day, lang, { weekday: 'short', day: 'numeric', month: 'short' });

  return (
    <Widget id="todo" title={t('w_todo')} icon="check" className="notebook"
      actions={<div className="day-nav">
        <button className="icon-btn sm" onClick={() => setDay(addDays(day, -1))} aria-label="prev"><Icon name="left" size={16} /></button>
        <button className="chip" onClick={() => setDay(today)}>{dayLabel}</button>
        <button className="icon-btn sm" onClick={() => setDay(addDays(day, 1))} aria-label="next"><Icon name="right" size={16} /></button>
      </div>}>
      <div className="todo-stats">
        <span><b>{doneCount}</b>/{list.length} {t('completed')}</span>
        <span className="pct">{Math.round(pct)}%</span>
      </div>
      <Progress value={pct} label={t('progress')} />
      <ul className="todo-list lined" ref={listRef}>
        {list.length === 0 && <li className="empty">{t('todo_empty')}</li>}
        {list.map((x) => (
          <li key={x.id} data-id={x.id} className={'todo-item prio-' + x.prio + (x.done ? ' done' : '') + (dragId === x.id ? ' dragging' : '')}>
            <button className="grip" aria-label={t('drag')} title={t('drag')}
              onPointerDown={(e) => onGripDown(e, x.id)} onPointerMove={onGripMove} onPointerUp={onGripUp} onPointerCancel={onGripUp}>
              <Icon name="grip" size={16} stroke={3} />
            </button>
            <label className="cbox">
              <input type="checkbox" checked={x.done} onChange={() => toggle(x.id)} />
              <span className="cbox-ui" />
            </label>
            {editing === x.id ? (
              <form className="todo-edit" onSubmit={(e) => { e.preventDefault(); setEditing(null); }}>
                <input autoFocus value={x.text} onChange={(e) => setList((l) => l.map((y) => (y.id === x.id ? { ...y, text: e.target.value } : y)))} onBlur={() => setEditing(null)} />
              </form>
            ) : (
              <span className="todo-text" onDoubleClick={() => setEditing(x.id)}>
                {x.text}
                {x.carried && <small className="carried">↪ {t('carried')} {fmtDate(x.carried, lang, { day: 'numeric', month: 'short' })}</small>}
              </span>
            )}
            <button className={'prio-dot p-' + x.prio} title={t('prio') + ': ' + t('prio_' + x.prio)} aria-label={t('prio')}
              onClick={() => setList((l) => l.map((y) => (y.id === x.id ? { ...y, prio: PRIOS[(PRIOS.indexOf(y.prio) + 1) % 3] } : y)))} />
            <button className="icon-btn xs" onClick={() => setEditing(x.id)} aria-label={t('edit')}><Icon name="edit" size={15} /></button>
            <button className="icon-btn xs" onClick={() => setList((l) => l.filter((y) => y.id !== x.id))} aria-label={t('delete')}><Icon name="trash" size={15} /></button>
          </li>
        ))}
      </ul>
      <form className="add-row" onSubmit={add}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t('todo_ph')} aria-label={t('todo_ph')} />
        <button type="button" className={'prio-pick p-' + prio} onClick={() => setPrio(PRIOS[(PRIOS.indexOf(prio) + 1) % 3])}
          title={t('prio') + ': ' + t('prio_' + prio)} aria-label={t('prio') + ': ' + t('prio_' + prio)}><span />{t('prio_' + prio)}</button>
        <button className="btn primary icon-only" aria-label={t('add')}><Icon name="plus" /></button>
      </form>
      {celebrate && (
        <div className="celebrate" aria-live="polite">
          {Array.from({ length: 18 }).map((_, i) => <span key={i} className="confetti" style={{ '--i': i, '--x': ((i * 37) % 100) + '%', '--r': ((i * 47) % 360) + 'deg' }}>{i % 3 === 0 ? '♡' : i % 3 === 1 ? '✿' : '•'}</span>)}
          <p className="celebrate-msg hand">{t('all_done')}</p>
        </div>
      )}
    </Widget>
  );
}
