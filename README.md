# CalmBreath — Meditation & Breathing

**Saans lo, mann shaant.** A calming breathing and meditation app that runs
entirely in the browser.

Live: https://siddhesh3586.github.io/meditation-app/

## Features
- Animated breathing orb + progress ring synced to each phase
  (saans andar / roko / saans bahar / roko) with a live countdown
- 6 patterns: Coherent 5–5, Box 4–4–4–4, 4–7–8 Relax, Shaant 4–6,
  Taazgi 6–2–4, and a fully custom pattern via sliders
- Quick-session presets: Subah fresh, Neend se pehle, Kaam break,
  Ghabrahat shaant
- Session timer (1–15 min) with pause/resume, cycle counter and progress bar
- Soft phase bells and an ambient tone, both generated with WebAudio —
  no audio files
- Streak, today's minutes, weekly bar chart and session log,
  saved in `localStorage` (nothing is uploaded anywhere)
- Spacebar to start/pause, aria-live phase announcements,
  `prefers-reduced-motion` support, mobile-first

## Tech
Plain HTML, CSS and vanilla JavaScript. No frameworks, no backend,
no tracking. Sessions and preferences live only in the visitor's browser.

CalmBreath is a practice tool, not medical treatment.
