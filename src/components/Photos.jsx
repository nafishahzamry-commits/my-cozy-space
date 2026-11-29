import { useEffect, useRef, useState } from 'react';
import { useApp } from '../lib/app.js';
import { useT } from '../lib/i18n.js';
import { photosGetAll, photoPut, photoDelete, shrinkImage } from '../lib/idb.js';
import { uid } from '../lib/store.js';
import Icon from './Icons.jsx';
import { Widget } from './ui.jsx';

export default function Photos() {
  const { settings, setSettings, photosVersion } = useApp();
  const { t } = useT();
  const [photos, setPhotos] = useState([]);
  const [urls, setUrls] = useState({});
  const [i, setI] = useState(0);
  const [editCap, setEditCap] = useState(false);
  const addRef = useRef(null); const repRef = useRef(null);

  const refresh = async () => {
    try {
      const all = await photosGetAll();
      setPhotos(all);
      setUrls((old) => {
        Object.values(old).forEach((u) => URL.revokeObjectURL(u));
        return Object.fromEntries(all.map((p) => [p.id, URL.createObjectURL(p.blob)]));
      });
    } catch (e) { console.warn('photos unavailable', e); }
  };
  useEffect(() => { refresh(); }, [photosVersion]);

  const n = photos.length; const cur = photos[n ? i % n : 0];
  useEffect(() => {
    if (n < 2 || editCap) return undefined;
    const id = setInterval(() => setI((x) => (x + 1) % n), Math.max(2, settings.slideSecs) * 1000);
    return () => clearInterval(id);
  }, [n, settings.slideSecs, editCap]);

  const add = async (files) => {
    const base = photos.length ? Math.max(...photos.map((p) => p.order)) + 1 : 0;
    let k = 0;
    for (const f of files) {
      if (!f.type.startsWith('image/') && !/\.(heic|heif)$/i.test(f.name)) continue;
      const blob = await shrinkImage(f);
      await photoPut({ id: uid(), blob, caption: '', order: base + k++, created: Date.now() });
    }
    await refresh(); setI(photos.length);
    addRef.current.value = '';
  };
  const replace = async (f) => {
    if (!f || !cur) return;
    await photoPut({ ...cur, blob: await shrinkImage(f) }); await refresh(); repRef.current.value = '';
  };
  const remove = async () => { if (!cur) return; await photoDelete(cur.id); setI(0); refresh(); };
  const setCaption = async (caption) => {
    if (!cur) return;
    const p = { ...cur, caption };
    setPhotos((l) => l.map((x) => (x.id === p.id ? p : x)));
    await photoPut(p);
  };

  return (
    <Widget id="photos" title={t('w_photos')} icon="camera" className="photos-w"
      actions={<button className="btn sm primary" onClick={() => addRef.current.click()}><Icon name="plus" size={15} />{t('add')}</button>}>
      <input ref={addRef} type="file" accept="image/*" multiple hidden onChange={(e) => add([...e.target.files])} />
      <input ref={repRef} type="file" accept="image/*" hidden onChange={(e) => replace(e.target.files[0])} />
      <div className="polaroid" style={{ '--tilt': n ? ((i % 3) - 1) * 2 + 'deg' : '-2deg' }}>
        <span className="washi washi-photo" aria-hidden />
        <div className="polaroid-img">
          {n === 0 ? (
            <button className="photo-empty" onClick={() => addRef.current.click()}>
              <img src="./assets/teddy_cream.webp" alt="" />
              <span>{t('photos_empty')}</span>
            </button>
          ) : photos.map((p, j) => (
            <img key={p.id} src={urls[p.id]} alt={p.caption || ''} className={j === i % n ? 'show' : ''} />
          ))}
        </div>
        {n > 0 && (editCap ? (
          <input className="caption-input hand" autoFocus value={cur.caption} placeholder={t('caption_ph')} maxLength={60}
            onChange={(e) => setCaption(e.target.value)} onBlur={() => setEditCap(false)} onKeyDown={(e) => e.key === 'Enter' && setEditCap(false)} />
        ) : (
          <button className="caption hand" onClick={() => setEditCap(true)}>{cur.caption || t('caption_ph')}</button>
        ))}
      </div>
      {n > 0 && (
        <div className="photo-ctrl">
          <button className="icon-btn sm" onClick={() => setI((x) => (x - 1 + n) % n)} aria-label="prev"><Icon name="left" size={16} /></button>
          <span className="muted small">{(i % n) + 1}/{n}</span>
          <button className="icon-btn sm" onClick={() => setI((x) => (x + 1) % n)} aria-label="next"><Icon name="right" size={16} /></button>
          <span className="grow" />
          <button className="btn xs ghost" onClick={() => repRef.current.click()}>{t('replace')}</button>
          <button className="btn xs ghost" onClick={remove}>{t('remove')}</button>
        </div>
      )}
      <label className="slide-secs">
        <span>{t('slide_secs')}</span>
        <input type="number" min={2} max={120} value={settings.slideSecs} onChange={(e) => setSettings((s) => ({ ...s, slideSecs: Math.max(2, Math.min(120, +e.target.value || 6)) }))} />
      </label>
    </Widget>
  );
}
