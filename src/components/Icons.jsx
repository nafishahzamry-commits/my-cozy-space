// Hand-tuned line icons in the cozy brown style (matching the asset pack's UI sheet).
const P = {
  home: 'M4 11.5 12 5l8 6.5M6.5 10v9h11v-9M10 19v-5h4v5',
  check: 'M5 5h14v14H5zM8.5 12.5l2.5 2.5 4.5-5',
  calendar: 'M5 6.5h14V19H5zM5 10h14M9 4v4M15 4v4',
  target: 'M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0M12 12m-4.5 0a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0M12 12l6-6M15.5 5.5H18.5V8.5',
  moon: 'M16.5 15.5A7 7 0 0 1 9 5.2a7 7 0 1 0 7.5 10.3zM17 4.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z',
  book: 'M12 7c-2-1.5-5-2-8-1.5V18c3-.5 6 0 8 1.5M12 7c2-1.5 5-2 8-1.5V18c-3-.5-6 0-8 1.5M12 7v12.5',
  heart: 'M12 19s-7-4.4-7-9.5A3.8 3.8 0 0 1 12 7.4a3.8 3.8 0 0 1 7 2.1C19 14.6 12 19 12 19z',
  drop: 'M12 4s6 6.6 6 10.5A6 6 0 0 1 6 14.5C6 10.6 12 4 12 4z',
  note: 'M5 5h14v9l-5 5H5zM14 19v-5h5',
  camera: 'M4 8h4l1.5-2h5L16 8h4v11H4zM12 13.5m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  timer: 'M12 13.5m-6.5 0a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0M12 13.5V10M10 4h4M12 4v3',
  music: 'M9 17V6l10-2v11M9 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 15a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',
  gear: 'M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M6 18l1.6-1.6M16.4 7.6 18 6',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  x: 'M6 6l12 12M18 6 6 18',
  left: 'M14.5 6 8.5 12l6 6',
  right: 'M9.5 6l6 6-6 6',
  up: 'M6 14.5 12 8.5l6 6',
  down: 'M6 9.5l6 6 6-6',
  trash: 'M5 7h14M9.5 7V5h5v2M7 7l1 12h8l1-12',
  edit: 'M5 19l1-4L15.5 5.5l3 3L9 18zM13.5 7.5l3 3',
  pin: 'M9 4h6l-1 5 3 3H7l3-3zM12 12v8',
  copy: 'M8 8h11v11H8zM5 16V5h11',
  star: 'M12 4.5l2.3 4.7 5.2.7-3.8 3.6.9 5.1L12 16.2l-4.6 2.4.9-5.1-3.8-3.6 5.2-.7z',
  play: 'M8 5.5v13l10-6.5z',
  pause: 'M8 5.5v13M16 5.5v13',
  reset: 'M5 12a7 7 0 1 0 2-4.9M5 5v4h4',
  volume: 'M5 10h3l4-3.5v11L8 14H5zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11',
  mute: 'M5 10h3l4-3.5v11L8 14H5zM16 10l4 4M20 10l-4 4',
  expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  focus: 'M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M12 12m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0',
  grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  bell: 'M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5L19 18H5zM10 20.5a2 2 0 0 0 4 0',
  download: 'M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14',
  upload: 'M12 15V4M7.5 8.5 12 4l4.5 4.5M5 19.5h14',
  pill: 'M8.5 15.5l7-7a3.5 3.5 0 0 0-5-5l-7 7a3.5 3.5 0 0 0 5 5zM7 7l5 5',
  dumbbell: 'M3.5 12h17M6 8.5v7M18 8.5v7M3.5 10v4M20.5 10v4',
  leaf: 'M5 19C5 10 10 5 19 5c0 9-5 14-14 14zM5 19l7-7',
  sun: 'M12 12m-3.5 0a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4',
  sparkle: 'M12 4l1.8 5.2L19 11l-5.2 1.8L12 18l-1.8-5.2L5 11l5.2-1.8z',
  cart: 'M4 5h2l2 10h10l2-7H7M10 19.5h.01M17 19.5h.01',
  list: 'M9 7h10M9 12h10M9 17h10M5 7h.01M5 12h.01M5 17h.01',
  history: 'M4 12a8 8 0 1 0 2.3-5.6M4 5v4h4M12 8v4l3 2',
};

export default function Icon({ name, size = 20, stroke = 1.8, className = '', title }) {
  return (
    <svg className={'ic ' + className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden={title ? undefined : true} role={title ? 'img' : undefined}>
      {title && <title>{title}</title>}
      <path d={P[name] || P.sparkle} />
    </svg>
  );
}
