import { useMemo, useState } from 'react';
import { usePersist, uid } from '../lib/store.js';
import { useApp } from '../lib/app.js';
import { useT } from '../lib/i18n.js';
import { parseKey } from '../lib/time.js';
import { DUAS, DUA_CATS } from '../data/duas.js';
import Icon from './Icons.jsx';
import { Widget, Modal, useToast } from './ui.jsx';

function DuaCard({ d, fav, onFav, onCopy, onDelete, compact }) {
  const { t, lang } = useT();
  return (
    <article className={'dua-card' + (compact ? ' compact' : '')}>
      <div className="dua-tags">
        <span className={'tag t-' + d.type}>{t('t_' + d.type)}</span>
        {(d.cats || []).slice(0, 2).map((c) => <span key={c} className="tag soft">{t('c_' + c)}</span>)}
        <span className="grow" />
        <button className={'icon-btn xs fav' + (fav ? ' on' : '')} onClick={onFav} aria-pressed={fav} aria-label={t('dua_fav')}><Icon name="heart" size={16} /></button>
        <button className="icon-btn xs" onClick={onCopy} aria-label={t('dua_copy')} title={t('dua_copy')}><Icon name="copy" size={15} /></button>
        {onDelete && <button className="icon-btn xs" onClick={onDelete} aria-label={t('delete')}><Icon name="trash" size={15} /></button>}
      </div>
      {d.ar && <p className="arabic" lang="ar" dir="rtl">{d.ar}</p>}
      {d.rumi && <p className="rumi">{d.rumi}</p>}
      <p className="meaning">{lang === 'en' && d.en ? d.en : d.ms}</p>
      {d.ref && <p className="ref">— {d.ref}</p>}
      {d.note && <p className="dua-note">{lang === 'en' && d.note_en ? d.note_en : d.note}</p>}
    </article>
  );
}

const textOf = (d, lang) => [d.ar, d.rumi, lang === 'en' && d.en ? d.en : d.ms, d.ref].filter(Boolean).join('\n\n');

export default function Dua() {
  const { today } = useApp();
  const { t, lang } = useT();
  const toast = useToast();
  const [favs, setFavs] = usePersist('duaFavs', []);
  const [mine, setMine] = usePersist('duaMine', []);
  const [offset, setOffset] = useState(0);
  const [browse, setBrowse] = useState(false);
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [draft, setDraft] = useState({ ar: '', rumi: '', ms: '', ref: '' });

  const all = useMemo(() => [...DUAS, ...mine.map((m) => ({ ...m, type: 'personal', cats: [], en: m.ms }))], [mine]);
  const dayIndex = Math.floor(parseKey(today).getTime() / 86400000);
  const idx = (((dayIndex + offset) % DUAS.length) + DUAS.length) % DUAS.length;
  const d = DUAS[idx];

  const toggleFav = (id) => setFavs((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));
  const copy = async (x) => {
    const txt = textOf(x, lang);
    try { await navigator.clipboard.writeText(txt); } catch {
      const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    toast(t('dua_copied'), 'copy');
  };

  const filtered = all.filter((x) => {
    if (cat === 'fav' && !favs.includes(x.id)) return false;
    if (cat === 'mine' && x.type !== 'personal') return false;
    if (!['all', 'fav', 'mine'].includes(cat) && !(x.cats || []).includes(cat)) return false;
    if (q && !`${x.rumi} ${x.ms} ${x.en} ${x.ref} ${x.ar} ${x.note || ''} ${(x.cats || []).map((c) => t('c_' + c)).join(' ')}`.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });

  return (
    <Widget id="dua" title={offset === 0 ? t('dua_today') : t('w_dua')} icon="book" className="dua-w"
      deco={<span className="washi washi-tr" aria-hidden />}
      actions={<>
        <button className="icon-btn sm" onClick={() => setOffset((o) => o - 1)} aria-label={t('dua_prev')} title={t('dua_prev')}><Icon name="left" size={16} /></button>
        <button className="btn sm ghost" onClick={() => setOffset((o) => o + 1)}>{t('dua_next')}<Icon name="right" size={15} /></button>
      </>}>
      <DuaCard d={d} fav={favs.includes(d.id)} onFav={() => toggleFav(d.id)} onCopy={() => copy(d)} />
      <div className="dua-foot">
        <button className="btn sm ghost" onClick={() => { setCat('all'); setBrowse(true); }}><Icon name="list" size={15} />{t('dua_browse')}</button>
        <button className="btn sm ghost" onClick={() => { setCat('fav'); setBrowse(true); }}><Icon name="heart" size={15} />{t('dua_fav')} ({favs.length})</button>
        <button className="btn sm ghost" onClick={() => setAdding(true)}><Icon name="plus" size={15} />{t('dua_add')}</button>
      </div>

      {browse && (
        <Modal wide title={t('dua_browse')} onClose={() => setBrowse(false)}>
          <div className="browse-tools">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('dua_search')} aria-label={t('dua_search')} />
          </div>
          <div className="chips wrap">
            {['all', 'fav', 'mine', ...DUA_CATS].map((c) => (
              <button key={c} className={'chip' + (cat === c ? ' on' : '')} onClick={() => setCat(c)}>
                {c === 'all' ? t('dua_all') : c === 'fav' ? '♡ ' + t('dua_fav') : c === 'mine' ? t('dua_my') : t('c_' + c)}
              </button>
            ))}
          </div>
          <div className="dua-browse">
            {filtered.map((x) => (
              <DuaCard key={x.id} d={x} compact fav={favs.includes(x.id)} onFav={() => toggleFav(x.id)} onCopy={() => copy(x)}
                onDelete={x.type === 'personal' ? () => setMine((l) => l.filter((m) => m.id !== x.id)) : null} />
            ))}
            {filtered.length === 0 && <p className="muted">—</p>}
          </div>
        </Modal>
      )}

      {adding && (
        <Modal title={t('dua_add')} onClose={() => setAdding(false)} footer={<>
          <button className="btn ghost" onClick={() => setAdding(false)}>{t('cancel')}</button>
          <button className="btn primary" disabled={!draft.ms.trim()} onClick={() => {
            setMine((l) => [...l, { id: 'my-' + uid(), ...draft }]); setDraft({ ar: '', rumi: '', ms: '', ref: '' }); setAdding(false);
          }}>{t('save')}</button>
        </>}>
          <div className="form">
            <label className="field"><span>{t('dua_meaning')}</span><textarea rows={3} value={draft.ms} onChange={(e) => setDraft({ ...draft, ms: e.target.value })} /></label>
            <label className="field"><span>{t('dua_arabic')}</span><textarea dir="rtl" lang="ar" className="arabic-input" rows={2} value={draft.ar} onChange={(e) => setDraft({ ...draft, ar: e.target.value })} /></label>
            <label className="field"><span>{t('dua_rumi')}</span><input value={draft.rumi} onChange={(e) => setDraft({ ...draft, rumi: e.target.value })} /></label>
            <label className="field"><span>{t('dua_source')}</span><input value={draft.ref} onChange={(e) => setDraft({ ...draft, ref: e.target.value })} /></label>
          </div>
        </Modal>
      )}
    </Widget>
  );
}
