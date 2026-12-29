# Caligraphy Metronome

A 2D rhythm-racing game built with **HTML, CSS, vanilla JavaScript, and HTML5 Canvas**. Guide a metronome sled along brush-painted paper lanes, match the required musical tempo on the tempo rail, dodge ink blots, and reach the end of the lantern scroll.

## Features

- **960 × 540 Canvas** inside a responsive **16:9 paper-themed stage** with header, inline SVG favicon, `Yuji Boku` / `Zen Maru Gothic` fonts, brown / cream / red / gold palette, and four help cards.
- **Single Animation Loop & Single Listener Set:** One `requestAnimationFrame` loop and one event-listener setup drive all visuals, physics, countdowns, and UI transitions with zero duplicate listeners.
- **Six States with Paper Overlays:**
  - `menu` — Five-race selector with saved stars and best scores (selecting any level enters gameplay immediately with the in-level countdown).
  - `playing` — Live race with `3-2-1-GO!` in-level countdown, HUD (BPM, pressure, time, score, progress), and interactive tempo rail.
  - `paused` — Clean pause overlay (`P` / `Esc` / HUD button) with Resume, Retry, and Levels.
  - `level_complete` — Per-race results with stars, score, best, sync rate, and time left; Next & Retry launch directly into gameplay.
  - `gameover` — Shown on time expiration or pressure overflow with instant Retry.
  - `victory` — Final results screen after finishing Race 5 (*The Master's Scroll*) with overall score, total stars (`X / 15`), and a five-race summary.
- **Persistence:** Saves stars, best scores, and best sync percentages in `localStorage` (`caligraphy_metronome_progress_v1`).
- **Procedural Audio:** Lightweight optional Web Audio metronome ticks, chime, blot hit, countdown, and fanfare (`M` or HUD button to mute; zero external audio files).

## Controls

| Action | Input |
| --- | --- |
| Adjust BPM | `A` / `D`, `Left` / `Right`, or drag/click the **Tempo Rail** |
| Switch Lanes | `W` / `S`, `Up` / `Down`, or tap a lane |
| Pause / Resume | `P`, `Esc`, or top-right `II` button |
| Quick Retry | `R` |
| Mute / Unmute | `M` or top-right `♪` button |

## Five Races

| # | Race | Paper Theme | Lanes | Tempo | Focus |
| --- | --- | --- | --- | --- | --- |
| 1 | First Stroke | Parchment | 2 | Shared | Simple obstacles |
| 2 | Two Hands Two Tempos | Teal | 2 | Separate per lane | Moving ink blots |
| 3 | The Great Blot | Red | 3 | Separate per lane | Dense & great ink blots |
| 4 | Midnight Cadence | Indigo | 3 | Shared | Faster blots, high pressure |
| 5 | The Master's Scroll | Gold | 4 | Separate per lane | Tight tempo tolerance, hardest obstacles |

## Running Locally

Open `index.html` in any modern web browser.
