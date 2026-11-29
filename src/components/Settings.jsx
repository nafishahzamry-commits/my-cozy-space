import { useRef, useState } from 'react';
import { useApp, WIDGETS, WIDGET_ICON, BACKGROUNDS, asset } from '../lib/app.js';
import { useT } from '../lib/i18n.js';
import { exportAll, importAll, clearAll } from '../lib/store.js';
import { photosGetAll, photoPut, photosClear, blobToDataURL, dataURLToBlob } from '../lib/idb.js';
import { download } from '../lib/events.js';
import { askNotif, notifGranted, notifSupported } from '../lib/notify.js';
import Icon from './Icons.jsx';
import { Modal, Seg, Toggle, Confirm, useToast } from './ui.jsx';
import Wallpaper from './Wallpaper.jsx';

export default function Settings({ onClose }) {
  const { settings, setSettings, bumpPhotos } = useApp();
  const { t } = useT();
  const toast = useToast();
  const fileRef = useRef(null);
  const [confirm, setConfirm] = useState(null);
  const [wp, setWp] = useState(false);
  const set = (patch) => setSettings((s) => ({ ...s, ...patch }));

  const widgets = settings.widgets;
  const move = (i, d) => {
    const l = [...widgets]; const j = i + d; if (j < 0 || j >= l.length) return;
    [l[i], l[j]] = [l[j], l[i]]; set({ widgets: l });
  };

  const doExport = async () => {
    let photos = [];
    try { photos = await Promise.all((await photosGetAll()).map(async (p) => ({ id: p.id, caption: p.caption, order: p.order, created: p.created, data: await blobToDataURL(p.blob) }))); } catch { /* none */ }
    const stamp = new Date().toISOString().slice(0, 10);
    download(`my-cozy-space-backup-${stamp}.json`, JSON.stringify({ app: 'my-cozy-space', version: 1, exported: new Date().toISOString(), data: exportAll(), photos }), 'application/json');
  };

  const doImport = async (f) => {
    if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      if (j.app !== 'my-cozy-space' || !j.data) throw new Error('bad');
      setConfirm({
        text: t('s_import_q'), onYes: async () => {
          importAll(j.data);
          await photosClear();
          for (const p of j.photos || []) await photoPut({ id: p.id, caption: p.caption, order: p.order, created: p.created, blob: await dataURLToBlob(p.data) });
          toast(t('s_imported'), 'check');
          setTimeout(() => location.reload(), 600);
        },
      });
    } catch { toast(t('s_bad'), 'x'); }
    fileRef.current.value = '';
  };

  const doReset = () => setConfirm({
    danger: true, text: t('s_reset_q'), onYes: async () => {
      clearAll(); try { await photosClear(); } catch { /* ignore */ }
      bumpPhotos(); location.reload();
    },
  });

  return (
    <Modal wide title={t('settings')} onClose={onClose} footer={<button className="btn primary" onClick={onClose}>{t('done')}</button>}>
      <div className="settings">
        <section>
          <h3>{t('s_profile')}</h3>
          <label className="field"><span>{t('s_name')}</span><input value={settings.name} maxLength={30} onChange={(e) => set({ name: e.target.value })} /></label>
          <div className="field"><span>{t('s_lang')}</span><Seg value={settings.lang} onChange={(v) => set({ lang: v })} options={[['ms', 'Bahasa Melayu'], ['en', 'English']]} /></div>
          <div className="field"><span>{t('s_clock')}</span><Seg value={settings.clock24 ? '24' : '12'} onChange={(v) => set({ clock24: v === '24' })} options={[['12', '12h (2:30 PM)'], ['24', '24h (14:30)']]} /></div>
        </section>

        <section>
          <h3>{t('s_look')}</h3>
          <div className="field"><span>{t('s_env')}</span>
            <Seg small value={settings.env} onChange={(v) => set({ env: v })} options={['auto', 'morning', 'afternoon', 'evening', 'night'].map((e) => [e, t('env_' + e)])} />
          </div>
          <div className="field"><span>{t('s_bg')}</span>
            <div className="bg-pick">
              <button className={'bg-opt auto' + (settings.bg === 'auto' ? ' on' : '')} onClick={() => set({ bg: 'auto' })}>{t('s_bg_auto')}</button>
              {BACKGROUNDS.map((b) => (
                <button key={b.id} className={'bg-opt' + (settings.bg === b.id ? ' on' : '')} onClick={() => set({ bg: b.id })} aria-label={b.id} style={{ backgroundImage: `url(${asset(b.id)})` }} />
              ))}
            </div>
          </div>
          <Toggle checked={settings.anim} label={t('s_anim_on')} onChange={(v) => set({ anim: v })} />
          <Toggle checked={settings.reduced} label={t('s_reduced')} onChange={(v) => set({ reduced: v })} />
          <div className="field"><span>{t('s_speed')}</span>
            <Seg small value={String(settings.speed)} onChange={(v) => set({ speed: +v })} options={[['0.5', '0.5×'], ['0.75', '0.75×'], ['1', '1×'], ['1.5', '1.5×']]} />
          </div>
        </section>

        <section>
          <h3>{t('wp_title')}</h3>
          <button className="btn ghost" onClick={() => setWp(true)}><Icon name="bell" size={16} />{t('wp_open')}</button>
        </section>

        <section>
          <h3>{t('s_widgets')}</h3>
          <p className="muted small">{t('s_widgets_hint')}</p>
          <ul className="w-order">
            {widgets.filter((w) => WIDGETS.includes(w.id)).map((w, i) => (
              <li key={w.id} className={w.on ? '' : 'off'}>
                <Icon name={WIDGET_ICON[w.id]} size={18} />
                <span className="grow">{t('w_' + w.id)}</span>
                <button className="icon-btn xs" onClick={() => move(i, -1)} disabled={i === 0} aria-label="up"><Icon name="up" size={15} /></button>
                <button className="icon-btn xs" onClick={() => move(i, 1)} disabled={i === widgets.length - 1} aria-label="down"><Icon name="down" size={15} /></button>
                <label className="toggle mini"><input type="checkbox" checked={w.on} onChange={() => set({ widgets: widgets.map((x) => (x.id === w.id ? { ...x, on: !x.on } : x)) })} /><span className="toggle-track"><span className="toggle-dot" /></span></label>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h3>{t('s_tasks')} & {t('reminder')}</h3>
          <Toggle checked={settings.carry} label={t('s_carry')} onChange={(v) => set({ carry: v })} />
          {notifSupported()
            ? (notifGranted() ? <p className="muted small"><Icon name="bell" size={14} /> {t('notif_on')}</p>
              : <button className="btn sm ghost" onClick={async () => { if (await askNotif() === 'granted') toast(t('notif_on'), 'bell'); }}><Icon name="bell" size={15} />{t('notif_enable')}</button>)
            : <p className="muted small">{t('notif_unsupported')}</p>}
        </section>

        <section>
          <h3>{t('s_data')}</h3>
          <p className="muted small">{t('s_storage')}</p>
          <div className="btn-row">
            <button className="btn ghost" onClick={doExport}><Icon name="download" size={16} />{t('s_export')}</button>
            <button className="btn ghost" onClick={() => fileRef.current.click()}><Icon name="upload" size={16} />{t('s_import')}</button>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => doImport(e.target.files[0])} />
            <button className="btn danger ghost" onClick={doReset}><Icon name="trash" size={16} />{t('s_reset')}</button>
          </div>
          <h3>{t('s_install')}</h3>
          <p className="muted small">{t('s_install_hint')}</p>
        </section>
      </div>
      {wp && <Wallpaper onClose={() => setWp(false)} />}
      {confirm && <Confirm text={confirm.text} danger={confirm.danger} onNo={() => setConfirm(null)} onYes={() => { const f = confirm.onYes; setConfirm(null); f(); }} />}
    </Modal>
  );
}
