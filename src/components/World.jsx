import { asset } from '../lib/app.js';

// Eye positions measured on the supplied teddy PNGs (percent of the trimmed image),
// used for the eyelid overlays that make the bears blink / sleep.
const TEDDIES = {
  cream: { img: 'teddy_cream', ratio: 456 / 520, fur: '#ecd0b0', eyes: [[49.14, 26.85, 4.64], [65.72, 23.23, 4.3]] },
  caramel: { img: 'teddy_caramel', ratio: 501 / 520, fur: '#c67d47', eyes: [[45.53, 38.12, 4.97], [64.16, 33.65, 4.64]] },
  chocolate: { img: 'teddy_chocolate', ratio: 472 / 520, fur: '#a05c39', eyes: [[46.22, 30.11, 4.71], [64.12, 25.91, 4.2]] },
};

function Teddy({ kind, className = '', delay = 0 }) {
  const t = TEDDIES[kind];
  return (
    <div className={'teddy ' + className} style={{ aspectRatio: t.ratio }}>
      <img src={asset(t.img)} alt="" draggable="false" />
      {t.eyes.map(([x, y, d], i) => {
        const w = d * 1.45; const h = w * t.ratio;
        return <span key={i} className="lid" style={{ left: x - w / 2 + '%', top: y - h / 2 + '%', width: w + '%', height: h + '%', background: t.fur, animationDelay: delay + 's' }} />;
      })}
    </div>
  );
}

function Sprite({ img, frames, ratio, className = '', dur }) {
  return (
    <div className={'sprite ' + className} style={{ aspectRatio: ratio }}>
      <img src={asset(img)} alt="" draggable="false" style={{ width: frames * 100 + '%', '--frames': frames, '--fdur': dur + 's' }} />
    </div>
  );
}

const Deco = ({ name, className, style }) => <img src={asset(name)} alt="" draggable="false" className={'deco ' + className} style={style} />;

export function Sky({ env }) {
  const leaves = env === 'evening' ? 9 : env === 'night' ? 0 : 4;
  return (
    <div className={'sky cozy env-' + env} aria-hidden>
      {env !== 'night' && <div className="sunglow" />}
      {env === 'night' && (
        <div className="stars">
          {Array.from({ length: 34 }).map((_, i) => (
            <i key={i} style={{ left: ((i * 53) % 100) + '%', top: ((i * 29) % 52) + 2 + '%', animationDelay: (i % 7) * 0.6 + 's', '--s': 1 + (i % 3) }} />
          ))}
        </div>
      )}
      {[1, 2, 3, 1].map((c, i) => (
        <img key={i} src={asset('cloud' + c)} alt="" className={'cloud c' + i} />
      ))}
      {Array.from({ length: leaves }).map((_, i) => (
        <div key={i} className="leaf-fall" style={{ left: ((i * 37 + 8) % 96) + '%', animationDelay: -i * 3.1 + 's', '--ld': 15 + (i % 4) * 3 + 's' }}>
          <img src={asset('leaf' + ((i % 3) + 1))} alt="" style={{ animationDelay: -i * 0.7 + 's' }} />
        </div>
      ))}
    </div>
  );
}

export default function World({ env }) {
  const night = env === 'night';
  return (
    <div className={'world cozy env-' + env + (night ? ' sleepy' : '')} aria-hidden>
      <div className="ground-fade" />
      {/* back row decorations */}
      <Deco name="fence" className="d-fence" />
      <Deco name="flower_basket" className="d-basket sway" />
      <div className="d-lantern"><Deco name="lantern" className="" /><span className="glow" /></div>
      <Deco name="bench" className="d-bench hide-sm" />
      <Deco name="garden_sign" className="d-sign" />
      <Deco name="stump" className="d-stump hide-sm" />
      <Deco name="rocks" className="d-rocks" />

      {/* sitting bears */}
      <div className="spot s-caramel"><Teddy kind="caramel" className="read" delay={1.3} /><Deco name="books" className="d-books" /></div>
      <div className="spot s-cream"><Teddy kind="cream" className="bob" delay={0} /></div>
      {night && <><span className="zzz z1">z</span><span className="zzz z2">z</span></>}

      {/* walking chocolate bear: walks, stops to wave, turns around */}
      <div className="walk-track">
        <div className="walk-pos">
          <div className="walk-flip">
            <Sprite img="teddy_walk" frames={8} ratio={192 / 240} className="walk-sprite" dur={0.95} />
            <Teddy kind="chocolate" className="wave-pose" delay={2.1} />
          </div>
        </div>
      </div>

      {/* bunny hops now and then */}
      <div className="bunny-track">
        <div className="bunny-pos">
          <div className="bunny-flip">
            <Sprite img="bunny_hop" frames={6} ratio={158 / 200} className="bunny-hop" dur={0.66} />
            <div className="sprite bunny-idle" style={{ aspectRatio: 158 / 200 }}><img src={asset('bunny_hop')} alt="" style={{ width: '600%' }} /></div>
          </div>
        </div>
      </div>

      {/* orange cat strolls across */}
      <div className="cat-track"><Sprite img="oyen_walk" frames={8} ratio={262 / 200} className="cat" dur={0.9} /></div>

      {/* front flowers */}
      <Deco name="flowers" className="d-fl1 sway" />
      <Deco name="flowers" className="d-fl2 sway hide-sm" style={{ animationDelay: '-1.5s' }} />
      <Deco name="flowers" className="d-fl3 sway" style={{ animationDelay: '-2.6s' }} />

      {!night && [0, 1, 2].map((i) => (
        <div key={i} className={'bfly-path p' + i}><img src={asset('butterfly')} alt="" className="bfly" /></div>
      ))}
    </div>
  );
}
