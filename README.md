# My Cozy Space ♡ by Omma Sha

*A little space for a beautiful, peaceful and productive life.*

A cozy personal dashboard (laptop + iPad) with a live animated teddy-bear world, built with React + Vite.

## Features
- Live clock & greeting in Malaysia time (Asia/Kuala_Lumpur), 12h/24h, Bahasa Melayu / English
- To-do list: add/edit/delete, priority, drag to reorder, progress, carry unfinished tasks forward, celebration
- Calendar: month view, agenda, events with time/category/important flag, recurring events, `.ics` import & export
- Weekly & monthly goals (personal, business, family, spiritual) with progress and history
- Duas & reminders: Quran duas, verses, authentic hadith — Arabic, Rumi, BM/EN meaning, reference; favourites, copy, browse, personal duas
- Solat tracker (5 fardu + optional deeds), 7-day view, monthly history, gentle "rest / excused" mode
- Pomodoro (25/5/15 + custom), timestamp-based so it stays accurate in background tabs
- Habit & water tracker with editable habits and targets
- Sticky notes (quick, shopping list, reminders, ideas, thoughts), colours, pin, reminders (browser notifications when allowed)
- Polaroid photo slideshow (photos stored in IndexedDB on the device)
- Ambient sounds (rain, fireplace, forest birds, ocean, cafe) synthesised live with Web Audio — original, no audio files, never autoplays
- Animated cozy world: bears blink, walk, wave and bob; sleep at night; orange cat strolls; bunny hops; butterflies, clouds, falling leaves, stars, lantern glow
- Morning / afternoon / evening / night environments (auto or manual), 6 backgrounds
- Settings: name, language, clock format, widgets on/off + reorder, background, animation on/off, speed, reduced motion
- JSON backup & restore (including photos), reset with confirmation
- Installable PWA with offline support

Data is stored only in the browser of each device (localStorage + IndexedDB). There is **no cloud sync** — use
Settings → Export / Restore backup to move data between laptop and iPad.

## Run / build
```bash
npm install
npm run dev        # local development
npm run build      # production build in dist/
npm run preview    # serve the build at http://localhost:4173
```

## Deploy (to install on iPad / laptop)
`dist/` is a static site — host it on any HTTPS static host (GitHub Pages, Netlify, Vercel, Cloudflare Pages).
The service worker (offline + install) only runs on HTTPS.
- iPad: open the site in Safari → Share → **Add to Home Screen**.
- Laptop (Chrome/Edge): click the install icon in the address bar.

## Assets
All characters, backgrounds and decorations come from the supplied *My Cozy Space* asset pack (`public/assets/`).
Small cropped assets had their backgrounds removed; walk/hop frames were cleaned, aligned and packed into sprite strips.

## Live site (GitHub Pages)
The built app is in `docs/` and is served by GitHub Pages from **main → /docs**:
https://nafishahzamry-commits.github.io/my-cozy-space/

To update the live site after changing the code: `npm run build`, copy `dist/` to `docs/` (keep `docs/.nojekyll`), commit and push.
