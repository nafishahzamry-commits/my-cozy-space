import { createContext, useContext } from 'react';
export const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);
export const NowCtx = createContext(Date.now());
export const useNow = () => useContext(NowCtx);

export const WIDGETS = ['todo', 'calendar', 'dua', 'solat', 'pomodoro', 'habits', 'goals', 'notes', 'photos', 'sound'];
export const WIDGET_ICON = { clock: 'sun', todo: 'check', calendar: 'calendar', goals: 'target', dua: 'book', solat: 'moon', pomodoro: 'timer', habits: 'drop', notes: 'note', photos: 'camera', sound: 'music' };

export const BACKGROUNDS = [
  { id: 'bg_morning', env: 'morning' },
  { id: 'bg_afternoon', env: 'afternoon' },
  { id: 'bg_golden', env: 'evening' },
  { id: 'bg_evening', env: 'evening' },
  { id: 'bg_night', env: 'night' },
  { id: 'bg_night2', env: 'night' },
];
export const AUTO_BG = { morning: 'bg_morning', afternoon: 'bg_afternoon', evening: 'bg_evening', night: 'bg_night' };

export const defaultSettings = () => ({
  name: 'Omma Sha',
  lang: 'ms',
  clock24: false,
  env: 'auto',
  bg: 'auto',
  anim: true,
  speed: 1,
  reduced: typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  carry: true,
  slideSecs: 6,
  widgets: WIDGETS.map((id) => ({ id, on: true })),
});

export const asset = (n) => `./assets/${n}.webp`;
