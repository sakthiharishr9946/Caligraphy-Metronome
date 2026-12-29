# Caligraphy Metronome

A 2D rhythm-racing game built with **HTML, CSS, vanilla JavaScript, and HTML5 Canvas**. Guide a metronome sled along brush-painted paper lanes, match the required musical tempo on the tempo rail, dodge ink blots, and reach the end of the lantern scroll.

## Current Status

Project setup is complete:

- `index.html` — Header with subtitle (`"slide the weight. Match the Cadence. Write the Lantern Scroll."`), inline SVG favicon, `Yuji Boku` / `Zen Maru Gothic` font links, **16:9** paper-themed stage with a **960 × 540** `<canvas>`, and four help cards.
- `style.css` — Responsive brown / cream / red / gold calligraphy palette, 16:9 scroll stage framing, header, and four-card help grid.
- `script.js` — Canvas initialization, procedural brush-painted paper background, ink-wash mountains, lantern accents, tempo rail motif, game titles with `Yuji Boku` / `Zen Maru Gothic` font re-render hook, and the five-race configuration blueprint.
- Zero external libraries, images, audio files, or license files.

Gameplay logic, active race loops, HUD, persistence, and results screens are intentionally deferred to upcoming development steps.

## Planned Controls

| Action | Input |
| --- | --- |
| Adjust BPM | `A` / `D`, `Left` / `Right`, or tempo rail |
| Switch Lanes | `W` / `S` or `Up` / `Down` |

## Agreed Gameplay Rules

- Match the target tempo to keep the sled fast and lower pressure; stay off-tempo to slow down and raise pressure.
- Dodge ink blots; collect ink drops and gold seals; earn bonus points for staying in sync.
- Finish the lantern scroll before time runs out or pressure overflows.
- Display BPM, pressure, time, score, progress, and an in-level start countdown.
- Save stars and best scores locally (`localStorage`).
- Direct entry into gameplay from Start, Level Selection, Next, and Retry with no character introductions, dialogue, or cutscenes.

## Planned Races

| # | Race | Lanes | Tempo | Focus |
| --- | --- | --- | --- | --- |
| 1 | First Stroke | 2 | Shared | Simple obstacles |
| 2 | Two Hands Two Tempos | 2 | Separate per lane | Moving ink blots |
| 3 | The Great Blot | 3 | Separate per lane | More obstacles |
| 4 | Midnight Cadence | 3 | Shared | Faster blots, high pressure |
| 5 | The Master's Scroll | 4 | Separate per lane | Tight tempo tolerance, hardest obstacles |

## Running Locally

Open `index.html` in any modern web browser.
