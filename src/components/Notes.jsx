import { useState } from 'react';
import { usePersist, uid } from '../lib/store.js';
import { useT } from '../lib/i18n.js';
import { klLocalToMs, locale, TZ } from '../lib/time.js';
import { askNotif, notifGranted, notifSupported } from '../lib/notify.js';
import Icon from './Icons.jsx';
import { Widget, Modal, Toggle, useToast } from './ui.jsx';

export const NOTE_CATS = ['quick', 'shopping', 'reminder', 'idea', 'thought'];
const COLORS = ['cream', 'latte', 'beige', 'caramel'];

function NoteEditor({ initial, onSave, onDelete, onClose }) {
  const { t } = useT();
  const toast = useToast();
  const [n, setN] = useState(initial);
  return (
    <Modal title={initial.text ? t('edit') : t('notes_add')} onClose={onClose} footer={<>
      {onDelete && <button className="btn danger ghost" onClick={onDelete}><Icon name="trash" size={16} />{t('delete')}</button>}
      <span className="grow" />
      <button className="btn ghost" onClick={onClose}>{t('cancel')}</button>
      <button className="btn primary" disabled={!n.text.trim()} onClick={() => onSave(n)}>{t('save')}</button>
    </>}>
      <div className="form">
        <div className="chips wrap">
          {NOTE_CATS.map((c) => <button key={c} className={'chip' + (n.cat === c ? ' on' : '')} onClick={() => setN({ ...n, cat: c })}>{t('n_' + c)}</button>)}
        </div>
        <textarea rows={6} className={'note-input nc-' + n.color} value={n.text} placeholder={t('note_ph')} onChange={(e) => setN({ ...n, text: e.target.value })} aria-label={t('note_ph')} />
        {n.cat === 'shopping' && <p className="muted small">{t('shopping_hint')}</p>}
        <div className="field-row">
          <div className="field"><span>{t('note_color')}</span>
            <div className="swatches">{COLORS.map((c) => <button key={c} className={'swatch nc-' + c + (n.color === c ? ' on' : '')} onClick={() => setN({ ...n, color: c })} aria-label={c} />)}</div>
          </div>
          <div className="field"><span>&nbsp;</span><Toggle checked={n.pinned} label={t('note_pin')} onChange={(v) => setN({ ...n, pinned: v })} /></div>
        </div>
        <label className="field"><span>{t('note_remind')}</span>
          <input type="datetime-local" value={n.remindAt || ''} onChange={(e) => setN({ ...n, remindAt: e.target.value, notified: false })} />
        </label>
        {n.remindAt && !notifGranted() && (
          notifSupported()
            ? <button className="btn sm ghost" onClick={async () => { const r = await askNotif(); if (r === 'granted') toast(t('notif_on'), 'bell'); }}><Icon name="bell" size={15} />{t('notif_enable')}</button>
            : <p className="muted small">{t('notif_unsupported')}</p>
        )}
      </div>
    </Modal>
  );
}

export default function Notes() {
  const { t, lang } = useT();
  const [notes, setNotes] = usePersist('notes', []);
  const [filter, setFilter] = useState('all');
  const [ed, setEd] = useState(null);

  const list = notes.filter((n) => filter === 'all' || n.cat === filter).sort((a, b) => (b.pinned - a.pinned) || b.created - a.created);
  const save = (n) => { setNotes((l) => (l.some((x) => x.id === n.id) ? l.map((x) => (x.id === n.id ? n : x)) : [...l, n])); setEd(null); };
  const toggleLine = (n, i) => {
    const lines = n.text.split('\n');
    lines[i] = lines[i].startsWith('✓ ') ? lines[i].slice(2) : '✓ ' + lines[i];
    setNotes((l) => l.map((x) => (x.id === n.id ? { ...x, text: lines.join('\n') } : x)));
  };
  const fmtRemind = (s) => new Intl.DateTimeFormat(locale(lang), { timeZone: TZ, day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(klLocalToMs(s));

  return (
    <Widget id="notes" title={t('w_notes')} icon="note"
      actions={<button className="btn sm primary" onClick={() => setEd({ id: uid(), cat: filter === 'all' ? 'quick' : filter, text: '', color: 'cream', pinned: false, remindAt: '', notified: false, created: Date.now() })}><Icon name="plus" size={15} />{t('add')}</button>}>
      <div className="chips">
        {['all', ...NOTE_CATS].map((c) => <button key={c} className={'chip' + (filter === c ? ' on' : '')} onClick={() => setFilter(c)}>{c === 'all' ? t('dua_all') : t('n_' + c)}</button>)}
      </div>
      <div className="notes-grid">
        {list.length === 0 && <p className="empty">{t('note_empty')}</p>}
        {list.map((n, i) => (
          <div key={n.id} className={'sticky nc-' + n.color} style={{ '--tilt': ((i % 3) - 1) * 1.2 + 'deg' }}>
            {n.pinned ? <span className="pin" aria-label={t('note_pin')} /> : <span className="tape" aria-hidden />}
            <div className="sticky-top">
              <small>{t('n_' + n.cat)}</small>
              <button className="icon-btn xs" onClick={() => setEd(n)} aria-label={t('edit')}><Icon name="edit" size={14} /></button>
            </div>
            {n.cat === 'shopping' ? (
              <ul className="shop">
                {n.text.split('\n').filter((x) => x.trim()).map((line, j) => (
                  <li key={j} className={line.startsWith('✓ ') ? 'got' : ''} onClick={() => toggleLine(n, n.text.split('\n').indexOf(line))}>
                    <span className="sq">{line.startsWith('✓ ') ? '✓' : ''}</span>{line.replace(/^✓ /, '')}
                  </li>
                ))}
              </ul>
            ) : <p className="sticky-text" onClick={() => setEd(n)}>{n.text}</p>}
            {n.remindAt && <small className={'remind' + (n.notified ? ' past' : '')}><Icon name="bell" size={12} /> {fmtRemind(n.remindAt)}</small>}
          </div>
        ))}
      </div>
      {ed && <NoteEditor initial={ed} onClose={() => setEd(null)} onSave={save}
        onDelete={notes.some((x) => x.id === ed.id) ? () => { setNotes((l) => l.filter((x) => x.id !== ed.id)); setEd(null); } : null} />}
    </Widget>
  );
}
