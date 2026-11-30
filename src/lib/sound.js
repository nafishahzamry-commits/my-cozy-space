// Cozy ambient sounds: real field recordings (public domain / CC0), trimmed into
// seamless loops and loudness-matched. Audio only starts after a tap (no autoplay).
//
// Sources (see README for full credits):
//   rain  – "Rain (1).ogg", Wikimedia Commons, public domain
//   fire  – Piotrek Zyla, fireplace hiss and crackling, radio aporee / Internet Archive, public domain
//   birds – U.S. National Park Service, "Dawn Chorus", Yellowstone Sound Library, public domain
//   ocean – Josue Amador, surf at Chuburná (Mexico), radio aporee / Internet Archive, public domain
//   cafe  – dokmwc, Portland coffee shop, radio aporee / Internet Archive, public domain

let ctx = null; let master = null;
const buffers = {};
const loading = {};
const playing = {};

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.6; master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function decode(data) {
  // Promise form with a callback fallback for older Safari
  return new Promise((res, rej) => {
    const p = ctx.decodeAudioData(data, res, rej);
    if (p && p.then) p.then(res, rej);
  });
}

function loadBuffer(name) {
  if (buffers[name]) return Promise.resolve(buffers[name]);
  if (!loading[name]) {
    loading[name] = fetch(`./sounds/amb_${name}.mp4`)
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
      .then(decode)
      .then((b) => { buffers[name] = b; return b; })
      .finally(() => { delete loading[name]; });
  }
  return loading[name];
}

// Resolves true when the sound is playing, false if it could not load.
export async function startSound(name, vol = 0.6) {
  if (!audio() || playing[name]) return true;
  playing[name] = { pending: true };
  try {
    const buf = await loadBuffer(name);
    if (!playing[name]) return false; // stopped while loading
    const out = ctx.createGain(); out.gain.value = 0; out.connect(master);
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(out);
    // start at a random point so the loop feels less repetitive
    src.start(0, Math.random() * buf.duration);
    out.gain.setTargetAtTime(1, ctx.currentTime, 0.8);
    playing[name] = { out, src };
    setMasterVolume(vol);
    return true;
  } catch (e) {
    console.warn('sound failed', name, e);
    delete playing[name];
    return false;
  }
}

export function stopSound(name) {
  const p = playing[name]; if (!p) return;
  delete playing[name];
  if (p.pending) return;
  p.out.gain.setTargetAtTime(0, ctx.currentTime, 0.35);
  setTimeout(() => { try { p.src.stop(); } catch { /* already stopped */ } p.out.disconnect(); }, 1600);
}

export function setMasterVolume(v) { if (master) master.gain.setTargetAtTime(v, ctx.currentTime, 0.1); }
export const isPlaying = (n) => !!playing[n];

// gentle three-note chime for timers and reminders
export function chime() {
  if (!audio()) return;
  const t = ctx.currentTime;
  [[659.25, 0], [987.77, 0.18], [1318.5, 0.36]].forEach(([f, d]) => {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; const g = ctx.createGain(); g.gain.value = 0;
    g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.25, t + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 1.6);
    o.connect(g); g.connect(ctx.destination); o.start(t + d); o.stop(t + d + 1.7);
  });
}

// unlock audio on first interaction (iPad requires a tap before any sound)
export function primeAudio() { audio(); }
