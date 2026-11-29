import { useEffect, useState } from 'react';
import { usePersist } from '../lib/store.js';
import { useT } from '../lib/i18n.js';
import { startSound, stopSound, setMasterVolume, isPlaying } from '../lib/sound.js';
import Icon from './Icons.jsx';
import { Widget } from './ui.jsx';

const SOUNDS = [['rain', 'drop'], ['fire', 'sparkle'], ['birds', 'leaf'], ['ocean', 'sun'], ['cafe', 'heart']];

export default function Sound() {
  const { t } = useT();
  const [vol, setVol] = usePersist('soundVol', 0.6);
  const [muted, setMuted] = useState(false);
  const [on, setOn] = useState(() => SOUNDS.map(([s]) => s).filter(isPlaying)); // never autoplay: starts empty

  useEffect(() => { if (on.length) setMasterVolume(muted ? 0 : vol); }, [vol, muted, on.length]);

  const toggle = (s) => {
    if (on.includes(s)) { stopSound(s); setOn((l) => l.filter((x) => x !== s)); }
    else { startSound(s, muted ? 0 : vol); setOn((l) => [...l, s]); }
  };
  const stopAll = () => { on.forEach(stopSound); setOn([]); };

  return (
    <Widget id="sound" title={t('w_sound')} icon="music">
      <div className="sound-grid">
        {SOUNDS.map(([s, ic]) => (
          <button key={s} className={'sound-btn' + (on.includes(s) ? ' on' : '')} aria-pressed={on.includes(s)} onClick={() => toggle(s)}>
            <span className="sound-ic"><Icon name={on.includes(s) ? 'pause' : ic} size={18} /></span>
            <span>{t('s_' + s)}</span>
            {on.includes(s) && <span className="eq" aria-hidden><i /><i /><i /></span>}
          </button>
        ))}
      </div>
      <div className="sound-ctrl">
        <button className="icon-btn sm" onClick={() => setMuted((m) => !m)} aria-label={muted ? t('unmute') : t('mute')} title={muted ? t('unmute') : t('mute')}>
          <Icon name={muted ? 'mute' : 'volume'} size={17} />
        </button>
        <input type="range" min={0} max={1} step={0.05} value={vol} onChange={(e) => setVol(+e.target.value)} aria-label={t('volume')} />
        <button className="btn xs ghost" onClick={stopAll} disabled={!on.length}>{t('stop_all')}</button>
      </div>
      <p className="muted tiny">{t('sound_hint')}</p>
    </Widget>
  );
}
