import { useEffect, useRef, useState } from 'react';
import { usePersist } from '../lib/store.js';
import { useT } from '../lib/i18n.js';
import { BACKGROUNDS, asset } from '../lib/app.js';
import { download } from '../lib/events.js';
import Icon from './Icons.jsx';
import { Modal, Seg, useToast } from './ui.jsx';

// Lock-screen wallpaper with emergency contacts, drawn on a canvas on the device.
// Layout keeps clear of the lock-screen clock (top ~38%) and the bottom buttons (last ~12%).

const SIZES = { iphone: [1290, 2796], android: [1080, 2400] };
const TEDDIES = ['teddy_cream', 'teddy_caramel', 'teddy_chocolate'];
const DEF = {
  owner: '', note: '', blood: '', medical: '',
  contacts: [{ label: '', phone: '' }, { label: '', phone: '' }, { label: '', phone: '' }],
  bg: 'bg_morning', teddy: 'teddy_cream', size: 'iphone', lang: 'ms',
};

const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function fitText(ctx, text, maxW, size, weight, family) {
  let s = size;
  do { ctx.font = `${weight} ${s}px ${family}`; s -= 2; } while (ctx.measureText(text).width > maxW && s > 20);
}

async function render(canvas, d) {
  const [W, H] = SIZES[d.size]; const k = W / 1290;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  try { await Promise.all(['600 40px Poppins', '700 40px Poppins', '500 40px Poppins', '700 40px Caveat'].map((f) => document.fonts.load(f))); } catch { /* fallback fonts */ }
  const [bg, teddy] = await Promise.all([loadImg(asset(d.bg)), loadImg(asset(d.teddy))]);
  const night = d.bg.includes('night');

  // background: cover-crop the landscape painting, keep the grass at the bottom
  const s = Math.max(W / bg.width, H / bg.height);
  const bw = bg.width * s; const bh = bg.height * s;
  ctx.filter = 'blur(2px)';
  ctx.drawImage(bg, (W - bw) / 2, H - bh, bw, bh);
  ctx.filter = 'none';
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, night ? 'rgba(30,18,12,0.10)' : 'rgba(255,250,243,0.05)');
  g.addColorStop(1, night ? 'rgba(30,18,12,0.35)' : 'rgba(82,56,43,0.18)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  const L = d.lang === 'en';
  const contacts = d.contacts.filter((c) => c.phone.trim());
  const info = [d.blood && `${L ? 'Blood type' : 'Jenis darah'}: ${d.blood}`, d.medical].filter(Boolean);

  // card
  const cx = 90 * k; const cw = W - 180 * k;
  const rowH = 150 * k;
  const ch = 210 * k + contacts.length * rowH + (info.length ? 40 * k + info.length * 62 * k : 0) + (d.note ? 90 * k : 0) + 50 * k;
  const bottomLimit = H * 0.86;
  const cy = Math.max(H * 0.42, bottomLimit - ch);

  ctx.save();
  ctx.shadowColor = 'rgba(52,34,24,0.35)'; ctx.shadowBlur = 50 * k; ctx.shadowOffsetY = 18 * k;
  roundRect(ctx, cx, cy, cw, ch, 56 * k); ctx.fillStyle = 'rgba(255,250,243,0.94)'; ctx.fill();
  ctx.restore();
  roundRect(ctx, cx, cy, cw, ch, 56 * k); ctx.strokeStyle = 'rgba(185,154,129,0.6)'; ctx.lineWidth = 3 * k; ctx.stroke();

  // washi tape
  ctx.save(); ctx.translate(cx + 120 * k, cy - 6 * k); ctx.rotate(-0.06);
  for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? 'rgba(248,241,231,0.95)' : 'rgba(221,200,179,0.95)'; ctx.fillRect(i * 16 * k, -20 * k, 16 * k, 40 * k); }
  ctx.restore();

  // teddy peeking from the top-right corner of the card
  const th = 420 * k; const tw = th * (teddy.width / teddy.height);
  ctx.drawImage(teddy, cx + cw - tw + 10 * k, cy - th + 130 * k, tw, th);

  let y = cy + 100 * k; const x = cx + 64 * k;
  ctx.fillStyle = '#9b4a3c'; ctx.font = `700 ${36 * k}px Poppins, sans-serif`;
  ctx.letterSpacing = `${6 * k}px`; ctx.fillText(L ? 'EMERGENCY CONTACT' : 'HUBUNGI KECEMASAN', x, y); ctx.letterSpacing = '0px';
  y += 70 * k;
  if (d.owner) {
    ctx.fillStyle = '#52382B'; fitText(ctx, d.owner, cw - 128 * k - tw * 0.55, 54 * k, 600, 'Poppins, sans-serif');
    ctx.fillText(d.owner, x, y); y += 20 * k;
  }
  y += 30 * k;

  contacts.forEach((c) => {
    ctx.strokeStyle = 'rgba(137,102,77,0.25)'; ctx.lineWidth = 2 * k;
    ctx.beginPath(); ctx.moveTo(x, y - 10 * k); ctx.lineTo(cx + cw - 64 * k, y - 10 * k); ctx.stroke();
    ctx.fillStyle = '#89664D'; ctx.font = `500 ${38 * k}px Poppins, sans-serif`;
    ctx.fillText(c.label || (L ? 'Contact' : 'Hubungi'), x, y + 46 * k);
    ctx.fillStyle = '#3f2a20'; fitText(ctx, c.phone, cw - 128 * k, 66 * k, 700, 'Poppins, sans-serif');
    ctx.fillText(c.phone, x, y + 118 * k);
    y += rowH;
  });

  if (info.length) {
    y += 30 * k;
    ctx.fillStyle = '#52382B';
    info.forEach((line) => { fitText(ctx, line, cw - 128 * k, 38 * k, 500, 'Poppins, sans-serif'); ctx.fillText(line, x, y); y += 62 * k; });
  }
  if (d.note) {
    y += 20 * k;
    ctx.fillStyle = '#89664D'; fitText(ctx, d.note, cw - 128 * k, 56 * k, 700, 'Caveat, cursive');
    ctx.fillText(d.note, x, y + 30 * k);
  }
}

export default function Wallpaper({ onClose }) {
  const { t, lang } = useT();
  const toast = useToast();
  const [d, setD] = usePersist('emergency', () => ({ ...DEF, lang }));
  const canvasRef = useRef(null);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (patch) => setD((x) => ({ ...DEF, ...x, ...patch }));
  const data = { ...DEF, ...d };
  const setContact = (i, k, v) => set({ contacts: data.contacts.map((c, j) => (j === i ? { ...c, [k]: v } : c)) });
  const hasPhone = data.contacts.some((c) => c.phone.trim());

  useEffect(() => {
    if (!hasPhone) { setUrl(''); return undefined; }
    let alive = true;
    const id = setTimeout(async () => {
      try {
        await render(canvasRef.current, data);
        canvasRef.current.toBlob((b) => { if (alive && b) setUrl((old) => { if (old) URL.revokeObjectURL(old); return URL.createObjectURL(b); }); }, 'image/png');
      } catch (e) { console.warn(e); }
    }, 350);
    return () => { alive = false; clearTimeout(id); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(data)]);

  const save = async () => {
    setBusy(true);
    try {
      const blob = await new Promise((r) => canvasRef.current.toBlob(r, 'image/png'));
      const file = new File([blob], 'wallpaper-kecemasan.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] }) && window.self === window.top) {
        await navigator.share({ files: [file] }).catch(() => {});
      } else {
        const r = await download('wallpaper-kecemasan.png', blob, 'image/png');
        if (r !== 'saved' && r !== 'declined') toast(t('wp_longpress'), 'camera');
      }
    } finally { setBusy(false); }
  };

  return (
    <Modal wide title={t('wp_title')} onClose={onClose}>
      <div className="wp">
        <div className="form wp-form">
          <p className="muted small">{t('wp_intro')}</p>
          <label className="field"><span>{t('wp_owner')}</span><input id="wp-owner" value={data.owner} maxLength={40} onChange={(e) => set({ owner: e.target.value })} /></label>
          {data.contacts.map((c, i) => (
            <div className="field-row" key={i}>
              <label className="field"><span>{t('wp_label')} {i + 1}</span><input id={'wp-l' + i} value={c.label} maxLength={30} placeholder={[t('wp_eg1'), t('wp_eg2'), t('wp_eg3')][i]} onChange={(e) => setContact(i, 'label', e.target.value)} /></label>
              <label className="field"><span>{t('wp_phone')}</span><input id={'wp-p' + i} type="tel" inputMode="tel" value={c.phone} maxLength={20} placeholder="012-345 6789" onChange={(e) => setContact(i, 'phone', e.target.value)} /></label>
            </div>
          ))}
          <div className="field-row">
            <label className="field"><span>{t('wp_blood')}</span><input id="wp-blood" value={data.blood} maxLength={6} placeholder="O+" onChange={(e) => set({ blood: e.target.value })} /></label>
            <label className="field"><span>{t('wp_medical')}</span><input id="wp-med" value={data.medical} maxLength={50} onChange={(e) => set({ medical: e.target.value })} /></label>
          </div>
          <label className="field"><span>{t('wp_note')}</span><input id="wp-note" value={data.note} maxLength={50} placeholder={t('wp_note_ph')} onChange={(e) => set({ note: e.target.value })} /></label>
          <div className="field"><span>{t('wp_phone_type')}</span>
            <Seg small value={data.size} onChange={(v) => set({ size: v })} options={[['iphone', 'iPhone'], ['android', 'Android']]} />
          </div>
          <div className="field"><span>{t('s_lang')}</span>
            <Seg small value={data.lang} onChange={(v) => set({ lang: v })} options={[['ms', 'BM'], ['en', 'English']]} />
          </div>
          <div className="field"><span>{t('s_bg')}</span>
            <div className="bg-pick">
              {BACKGROUNDS.map((b) => <button key={b.id} className={'bg-opt' + (data.bg === b.id ? ' on' : '')} onClick={() => set({ bg: b.id })} aria-label={b.id} style={{ backgroundImage: `url(${asset(b.id)})` }} />)}
            </div>
          </div>
          <div className="field"><span>{t('wp_teddy')}</span>
            <div className="wp-teddies">
              {TEDDIES.map((n) => <button key={n} className={'wp-teddy' + (data.teddy === n ? ' on' : '')} onClick={() => set({ teddy: n })} aria-label={n}><img src={asset(n)} alt="" /></button>)}
            </div>
          </div>
        </div>
        <div className="wp-preview">
          <canvas ref={canvasRef} hidden />
          {url ? <img src={url} alt={t('wp_title')} className="wp-img" /> : <div className="wp-empty">{t('wp_need_phone')}</div>}
          <button className="btn primary" disabled={!url || busy} onClick={save}><Icon name="download" size={16} />{t('wp_save')}</button>
          <p className="muted tiny">{t('wp_longpress')}</p>
        </div>
      </div>
      <div className="wp-help">
        <p className="sub-label">{t('wp_how')}</p>
        <p className="small"><b>iPhone:</b> {t('wp_how_ios')}</p>
        <p className="small"><b>Android:</b> {t('wp_how_android')}</p>
        <p className="small muted">{t('wp_medical_id')}</p>
      </div>
    </Modal>
  );
}
