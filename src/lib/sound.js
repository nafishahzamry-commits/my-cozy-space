// Original ambient sounds synthesised live with the Web Audio API — no audio files,
// so there is nothing to license. Audio only starts after a tap (no autoplay).
let ctx = null; let master = null;
const buffers = {};

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.6; master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function noise(kind) {
  if (buffers[kind]) return buffers[kind];
  const len = ctx.sampleRate * 4; const buf = ctx.createBuffer(1, len, ctx.sampleRate); const d = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === 'white') d[i] = w * 0.5;
    else if (kind === 'pink') { b0 = 0.997 * b0 + w * 0.029591; b1 = 0.985 * b1 + w * 0.032534; b2 = 0.95 * b2 + w * 0.048056; d[i] = (b0 + b1 + b2 + w * 0.05) * 1.6; }
    else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
  }
  // crossfade the loop seam
  const f = 2000; for (let i = 0; i < f; i++) { const a = i / f; d[i] = d[i] * a + d[len - f + i] * (1 - a); }
  buffers[kind] = buf; return buf;
}

function loopNoise(kind, out) { const s = ctx.createBufferSource(); s.buffer = noise(kind); s.loop = true; s.connect(out); s.start(); return s; }
function filter(type, freq, q = 0.7) { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; return f; }
function gain(v) { const g = ctx.createGain(); g.gain.value = v; return g; }
function lfo(rate, depth, target) { const o = ctx.createOscillator(); o.frequency.value = rate; const g = gain(depth); o.connect(g); g.connect(target); o.start(); return o; }
const rnd = (a, b) => a + Math.random() * (b - a);

function burst(out, { freq = 3000, q = 1, dur = 0.05, level = 0.2, type = 'bandpass' }) {
  const t = ctx.currentTime; const s = ctx.createBufferSource(); s.buffer = noise('white');
  const f = filter(type, freq, q); const g = gain(0);
  g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 3); s.stop(t + dur + 0.05);
}

function tone(out, f0, f1, dur, level, type = 'sine') {
  const t = ctx.currentTime; const o = ctx.createOscillator(); o.type = type; const g = gain(0);
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(level, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
}

function scheduler(fn, min, max) {
  let alive = true; let id;
  const tick = () => { if (!alive) return; fn(); id = setTimeout(tick, rnd(min, max)); };
  id = setTimeout(tick, rnd(min, max));
  return () => { alive = false; clearTimeout(id); };
}

const RECIPES = {
  rain(out) {
    const bed = gain(0.5); const hp = filter('highpass', 500); const lp = filter('lowpass', 7000);
    const src = loopNoise('pink', hp); hp.connect(lp); lp.connect(bed); bed.connect(out);
    const stop = scheduler(() => burst(out, { freq: rnd(2500, 6000), q: 2, dur: rnd(0.02, 0.06), level: rnd(0.05, 0.18) }), 30, 110);
    return () => { stop(); src.stop(); };
  },
  fire(out) {
    const bed = gain(0.9); const lp = filter('lowpass', 500);
    const src = loopNoise('brown', lp); lp.connect(bed); bed.connect(out);
    const o = lfo(0.3, 0.25, bed.gain);
    const stop = scheduler(() => { const n = Math.random() < 0.3 ? 3 : 1; for (let i = 0; i < n; i++) setTimeout(() => burst(out, { freq: rnd(1500, 5000), q: 0.8, dur: rnd(0.01, 0.04), level: rnd(0.1, 0.4), type: 'highpass' }), i * rnd(15, 50)); }, 60, 420);
    return () => { stop(); src.stop(); o.stop(); };
  },
  birds(out) {
    const wind = gain(0.12); const lp = filter('lowpass', 700);
    const src = loopNoise('pink', lp); lp.connect(wind); wind.connect(out);
    const o = lfo(0.07, 0.06, wind.gain);
    const stop = scheduler(() => {
      const base = rnd(2200, 3800); const n = Math.floor(rnd(2, 6)); const style = Math.random();
      for (let i = 0; i < n; i++) setTimeout(() => {
        if (style < 0.5) tone(out, base, base * rnd(1.2, 1.5), rnd(0.07, 0.12), 0.07);
        else tone(out, base * 1.4, base * 0.9, rnd(0.1, 0.18), 0.06);
      }, i * rnd(110, 170));
    }, 1400, 5200);
    return () => { stop(); src.stop(); o.stop(); };
  },
  ocean(out) {
    const lp = filter('lowpass', 600); const g = gain(0.55);
    const src = loopNoise('brown', lp); lp.connect(g); g.connect(out);
    const src2 = loopNoise('pink', (() => { const f = filter('lowpass', 1400); const g2 = gain(0.15); f.connect(g2); g2.connect(g); return f; })());
    const o1 = lfo(0.09, 450, lp.frequency); const o2 = lfo(0.09, 0.35, g.gain);
    return () => { src.stop(); src2.stop(); o1.stop(); o2.stop(); };
  },
  cafe(out) {
    const bp = filter('bandpass', 600, 0.6); const g = gain(0.5);
    const src = loopNoise('pink', bp); bp.connect(g); g.connect(out);
    const o = lfo(0.5, 0.12, g.gain); const o2 = lfo(0.23, 180, bp.frequency);
    const stop = scheduler(() => { const f = rnd(2300, 3600); tone(out, f, f * 0.995, rnd(0.5, 0.9), 0.025); tone(out, f * 2.7, f * 2.69, 0.4, 0.01); }, 2500, 8000);
    return () => { stop(); src.stop(); o.stop(); o2.stop(); };
  },
};

const playing = {};

export function startSound(name, vol = 0.6) {
  if (!audio() || playing[name]) return;
  const out = gain(0); out.connect(master);
  out.gain.setTargetAtTime(1, ctx.currentTime, 0.6);
  const stop = RECIPES[name](out);
  playing[name] = { out, stop };
  setMasterVolume(vol);
}

export function stopSound(name) {
  const p = playing[name]; if (!p) return;
  delete playing[name];
  p.out.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
  setTimeout(() => { p.stop(); p.out.disconnect(); }, 1200);
}

export function setMasterVolume(v) { if (master) master.gain.setTargetAtTime(v, ctx.currentTime, 0.1); }
export const isPlaying = (n) => !!playing[n];

// gentle two-note chime for timers and reminders
export function chime() {
  if (!audio()) return;
  const t = ctx.currentTime;
  [[659.25, 0], [987.77, 0.18], [1318.5, 0.36]].forEach(([f, d]) => {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; const g = gain(0);
    g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.25, t + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 1.6);
    o.connect(g); g.connect(ctx.destination); o.start(t + d); o.stop(t + d + 1.7);
  });
}

// unlock audio on first interaction (iPad requires a tap before any sound)
export function primeAudio() { audio(); }
