import { useEffect, useMemo, useRef, useState } from 'react';
import { usePersist, uid } from '../lib/store.js';
import { useApp } from '../lib/app.js';
import { useT } from '../lib/i18n.js';
import { addDays, addMonths, daysInMonth, fmtDate, monthKey, weekday } from '../lib/time.js';
import { eventsOn, occursOn, toICS, fromICS, download } from '../lib/events.js';
import Icon from './Icons.jsx';
import { Widget, Modal, useToast, Toggle } from './ui.jsx';

export const EV_CATS = ['personal', 'work', 'business', 'family', 'ibadah', 'health'];
const REPEATS = ['none', 'daily', 'weekly', 'monthly', 'yearly'];

function EventForm({ initial, onSave, onDelete, onClose }) {
  const { t } = useT();
  const [ev, setEv] = useState(initial);
  const set = (k) => (e) => setEv((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const allDay = !ev.time;
  return (
    <Modal title={initial.title ? t('edit') : t('cal_add')} onClose={onClose} footer={<>
      {onDelete && <button className="btn danger ghost" onClick={onDelete}><Icon name="trash" size={16} />{t('delete')}</button>}
      <span className="grow" />
      <button className="btn ghost" onClick={onClose}>{t('cancel')}</button>
      <button className="btn primary" disabled={!ev.title.trim() || !ev.date} onClick={() => onSave({ ...ev, title: ev.title.trim() })}>{t('save')}</button>
    </>}>
      <div className="form">
        <label className="field"><span>{t('ev_title')}</span><input value={ev.title} onChange={set('title')} /></label>
        <div className="field-row">
          <label className="field"><span>{t('ev_date')}</span><input type="date" value={ev.date} onChange={set('date')} /></label>
          <label className="field"><span>{t('ev_time')}</span><input type="time" value={ev.time} disabled={allDay && ev._allDayLock} onChange={set('time')} /></label>
        </div>
        <Toggle checked={allDay} label={t('ev_allday')} onChange={(v) => setEv((x) => ({ ...x, time: v ? '' : '09:00' }))} />
        <div className="field-row">
          <label className="field"><span>{t('ev_cat')}</span>
            <select value={ev.cat} onChange={set('cat')}>{EV_CATS.map((c) => <option key={c} value={c}>{t('cat_' + c)}</option>)}</select>
          </label>
          <label className="field"><span>{t('ev_repeat')}</span>
            <select value={ev.repeat} onChange={set('repeat')}>{REPEATS.map((r) => <option key={r} value={r}>{t('rep_' + r)}</option>)}</select>
          </label>
        </div>
        {ev.repeat !== 'none' && <label className="field"><span>{t('ev_until')}</span><input type="date" value={ev.until || ''} onChange={set('until')} /></label>}
        <Toggle checked={ev.important} label={t('ev_important')} onChange={(v) => setEv((x) => ({ ...x, important: v }))} />
        <label className="field"><span>{t('ev_notes')}</span><textarea rows={2} value={ev.notes} onChange={set('notes')} /></label>
      </div>
    </Modal>
  );
}

export default function Calendar() {
  const { today } = useApp();
  const { t, lang } = useT();
  const toast = useToast();
  const [events, setEvents] = usePersist('events', []);
  const [month, setMonth] = useState(monthKey(today));
  const [sel, setSel] = useState(today);
  const [form, setForm] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => { setSel(today); setMonth(monthKey(today)); }, [today]);

  const first = month + '-01';
  const lead = (weekday(first) + 6) % 7; // Monday first
  const n = daysInMonth(month);
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let d = 1; d <= n; d++) cells.push(`${month}-${String(d).padStart(2, '0')}`);

  const marks = useMemo(() => {
    const m = {};
    for (const k of cells) if (k) {
      const evs = events.filter((e) => occursOn(e, k));
      if (evs.length) m[k] = { count: evs.length, important: evs.some((e) => e.important) };
    }
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events, month]);

  const agenda = eventsOn(events, sel);
  const upcoming = useMemo(() => {
    const out = [];
    for (let i = 1; i <= 60 && out.length < 4; i++) {
      const k = addDays(today, i);
      for (const e of eventsOn(events, k)) { if (out.length < 4) out.push({ e, k }); }
    }
    return out;
  }, [events, today]);

  const save = (ev) => {
    setEvents((l) => (l.some((x) => x.id === ev.id) ? l.map((x) => (x.id === ev.id ? ev : x)) : [...l, ev]));
    setForm(null);
  };

  const importFile = async (f) => {
    if (!f) return;
    try {
      const evs = fromICS(await f.text());
      if (!evs.length) throw new Error('empty');
      setEvents((l) => {
        const uids = new Set(l.map((x) => x.uid).filter(Boolean));
        return [...l, ...evs.filter((e) => !e.uid || !uids.has(e.uid)).map((e) => ({ ...e, id: uid() }))];
      });
      toast(`${evs.length} ${t('ics_imported')}`, 'calendar');
    } catch { toast(t('ics_bad'), 'x'); }
    fileRef.current.value = '';
  };

  const monthLabel = fmtDate(first, lang, { month: 'long', year: 'numeric' });
  const wd = t('week_days');
  const order = [1, 2, 3, 4, 5, 6, 0];

  return (
    <Widget id="calendar" title={t('w_calendar')} icon="calendar" className="calendar-w"
      deco={<><span className="paperclip pc-1" aria-hidden /><span className="paperclip pc-2" aria-hidden /></>}
      actions={<>
        <button className="icon-btn sm" title={t('ics_import')} aria-label={t('ics_import')} onClick={() => fileRef.current.click()}><Icon name="upload" size={16} /></button>
        <button className="icon-btn sm" title={t('ics_export')} aria-label={t('ics_export')} onClick={async () => { const r = await download('my-cozy-space.ics', toICS(events), 'text/calendar'); if (r === 'rejected_extension' || r === 'extension_not_enabled') toast(t('ics_viewer'), 'calendar'); }}><Icon name="download" size={16} /></button>
        <input ref={fileRef} type="file" accept=".ics,text/calendar" hidden onChange={(e) => importFile(e.target.files[0])} />
      </>}>
      <div className="cal-head">
        <button className="icon-btn sm" onClick={() => setMonth(addMonths(month, -1))} aria-label="prev"><Icon name="left" size={16} /></button>
        <button className="cal-month hand" onClick={() => { setMonth(monthKey(today)); setSel(today); }}>{monthLabel}</button>
        <button className="icon-btn sm" onClick={() => setMonth(addMonths(month, 1))} aria-label="next"><Icon name="right" size={16} /></button>
      </div>
      <div className="cal-grid" role="grid">
        {order.map((i) => <span key={i} className="cal-wd">{wd[i]}</span>)}
        {cells.map((k, i) => k ? (
          <button key={k} className={'cal-day' + (k === today ? ' today' : '') + (k === sel ? ' sel' : '') + (marks[k]?.important ? ' imp' : '')}
            onClick={() => setSel(k)} onDoubleClick={() => setForm({ id: uid(), title: '', date: k, time: '', end: '', cat: 'personal', important: false, repeat: 'none', until: '', notes: '' })}
            aria-label={k + (marks[k] ? ` (${marks[k].count})` : '')}>
            {Number(k.slice(8))}
            {marks[k] && <span className="dots">{Array.from({ length: Math.min(3, marks[k].count) }).map((_, j) => <i key={j} />)}</span>}
          </button>
        ) : <span key={'e' + i} />)}
      </div>
      <div className="agenda">
        <div className="agenda-head">
          <b>{fmtDate(sel, lang, { weekday: 'long', day: 'numeric', month: 'long' })}</b>
          <button className="btn sm primary" onClick={() => setForm({ id: uid(), title: '', date: sel, time: '', end: '', cat: 'personal', important: false, repeat: 'none', until: '', notes: '' })}><Icon name="plus" size={15} />{t('add')}</button>
        </div>
        {agenda.length === 0 ? <p className="muted small">{t('cal_none')}</p> : (
          <ul className="ev-list">
            {agenda.map((e) => (
              <li key={e.id} className={'ev cat-' + e.cat} onClick={() => setForm(e)} role="button" tabIndex={0} onKeyDown={(k) => k.key === 'Enter' && setForm(e)}>
                <span className="ev-time">{e.time || '•'}</span>
                <span className="ev-title">{e.important && <Icon name="star" size={13} className="star" />}{e.title}{e.repeat !== 'none' && <Icon name="reset" size={12} className="rep" />}</span>
                <span className="ev-cat">{t('cat_' + e.cat)}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="upcoming-title">{t('upcoming')}</p>
        {upcoming.length === 0 ? <p className="muted small">{t('no_upcoming')}</p> : (
          <ul className="ev-list compact">
            {upcoming.map(({ e, k }) => (
              <li key={e.id + k} className={'ev cat-' + e.cat} onClick={() => { setSel(k); setMonth(monthKey(k)); }} role="button" tabIndex={0}>
                <span className="ev-time">{fmtDate(k, lang, { day: 'numeric', month: 'short' })}</span>
                <span className="ev-title">{e.important && <Icon name="star" size={13} className="star" />}{e.title}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {form && <EventForm initial={form} onClose={() => setForm(null)} onSave={save}
        onDelete={events.some((x) => x.id === form.id) ? () => { setEvents((l) => l.filter((x) => x.id !== form.id)); setForm(null); } : null} />}
    </Widget>
  );
}
