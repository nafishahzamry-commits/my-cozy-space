// Tiny persistent store: every key lives in localStorage under "mcs:" and is
// shared live between all components that use it.
import { useEffect, useState, useCallback } from 'react';

export const PREFIX = 'mcs:';
const cache = new Map();
const listeners = new Map();

export function load(key, def) {
  if (cache.has(key)) return cache.get(key);
  let v = def;
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw != null) v = JSON.parse(raw);
  } catch { /* storage blocked: use default */ }
  cache.set(key, v);
  return v;
}

export function save(key, value) {
  cache.set(key, value);
  try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch (e) { console.warn('save failed', e); }
  listeners.get(key)?.forEach((fn) => fn(value));
}

export function usePersist(key, def) {
  const [value, setValue] = useState(() => load(key, typeof def === 'function' ? def() : def));
  useEffect(() => {
    let set = listeners.get(key);
    if (!set) { set = new Set(); listeners.set(key, set); }
    set.add(setValue);
    setValue(load(key, typeof def === 'function' ? def() : def));
    return () => set.delete(setValue);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const update = useCallback((upd) => {
    const prev = load(key, typeof def === 'function' ? def() : def);
    const next = typeof upd === 'function' ? upd(prev) : upd;
    save(key, next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return [value, update];
}

export function exportAll() {
  const out = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PREFIX)) out[k.slice(PREFIX.length)] = JSON.parse(localStorage.getItem(k));
    }
  } catch { /* ignore */ }
  return out;
}

export function importAll(data) {
  clearAll();
  Object.entries(data || {}).forEach(([k, v]) => {
    try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch { /* ignore */ }
  });
  cache.clear();
}

export function clearAll() {
  try {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PREFIX)) keys.push(k);
    }
    keys.forEach((k) => localStorage.removeItem(k));
  } catch { /* ignore */ }
  cache.clear();
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
