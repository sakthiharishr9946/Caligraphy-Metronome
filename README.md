# Caligraphy Metronome

A 2D rhythm-racing game built with **HTML, CSS, vanilla JavaScript, and HTML5 Canvas**. Guide a sled-mounted metronome across five brush-painted paper scrolls, slide the weight along the **40–200 BPM** tempo rail, dodge ink blots, collect ink drops and gold seals, and reach the finish lantern gate before time runs out or pressure hits `100%`.

> **Subtitle:** *slide the weight. Match the Cadence. Write the Lantern Scroll.*

## Highlights

- **960 × 540 Canvas** in a phone-responsive **16:9 paper-themed stage** with header, `Yuji Boku` / `Zen Maru Gothic` fonts, inline SVG favicon, brown/cream/red/gold palette, four help cards, and four touch controls.
- **Pre-Rendered Paper Themes:** Cached `960 × 540` offscreen canvases with fibers, grain specks, and radial vignettes for **Parchment**, **Teal**, **Red**, **Indigo**, and **Gold**, paired with a glowing sun and **three parallax mountain layers**.
- **Single Animation Loop & Single Listener Set:** One `requestAnimationFrame` loop and one event-listener setup drive all six states (`menu`, `playing`, `paused`, `level_complete`, `gameover`, `victory`).
- **Swinging-Metronome Menu:** Five hanging kanji scroll cards (`一 二 墨 夜 極`) showing challenge details, lane count, time, tolerance, blot info, tip, stars, and saved best records. Sequential unlocking, safe `localStorage` persistence, and a **two-click (3s) Reset Progress** safeguard.
- **Procedural Web Audio:** Metronome tick (at center crossings), ink-drop/gold-seal chimes, blot hit thud, tempo-shift chime, countdown & GO! beeps, defeat cue, and victory fanfare. Unlocks on first user input; mute via **`M`** or the HUD button.
- **Accessibility & Comfort:** Full ARIA labels, `:focus-visible` outlines, mouse wheel BPM control (`±4` or `±1` with `Shift`), touch buttons, and **`prefers-reduced-motion`** support.

## Controls

| Action | Input |
| --- | --- |
| Adjust BPM (110 BPM/s) | `A` / `D`, `←` / `→`, drag/click **40–200 BPM Tempo Rail**, or touch `− BPM` / `+ BPM` |
| Fine BPM Adjust (3× finer) | Hold `Shift` or `Space` |
| Wheel BPM Adjust | Mouse wheel (`±4 BPM`, or `±1 BPM` with `Shift`) |
| Switch Lanes | `W` / `S`, `↑` / `↓`, tap a lane, or touch `↑ Lane` / `↓ Lane` |
| Pause / Resume | `P`, `Esc`, or HUD `II` button |
| Menu / Retry | HUD `MENU` button / `R` |
| Mute / Unmute | `M` or HUD `♪` button |

## Five Seeded Races

| # | Kanji | Race | Theme | Lanes | Length | Timer | Speed | Tol. | Pressure | Blot | Seed | Tempo |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 一 | First Stroke | Parchment | 2 | 9000 | 65s | 280 | ±14 | +6 / −10 | +22 | 11 | Shared |
| 2 | 二 | Two Hands Two Tempos | Teal | 2 | 11000 | 65s | 320 | ±10 | +9 / −10 | +22 | 23 | Separate |
| 3 | 墨 | The Great Blot | Red | 3 | 14000 | 72s | 360 | ±10 | +11 / −10 | +22 | 37 | Separate |
| 4 | 夜 | Midnight Cadence | Indigo | 3 | 16000 | 68s | 410 | ±8 | +16 / −8 | +26 | 53 | Shared |
| 5 | 極 | The Master's Scroll | Gold | 4 | 18000 | 66s | 450 | ±7 | +19 / −7 | +30 | 71 | Shared |

## Scoring & Star Thresholds

- **Sync Tiers:** **Perfect** (`≤40%` tol), **In Sync** (`≤100%` tol), **Close** (`≤200%` tol), **Off-Beat** (`>200%`, eases speed down to `40%`).
- **Sync Points:** `40 × level × multiplier` pts/s (`+0.5×` every `4s` up to `2.5×`; resets on hit or off-beat).
- **Collectibles:** Ink drop rows (`+100` pts, `−3` pressure); rare gold seals (`+250` pts, `−15` pressure).
- **Completion Bonuses:** `+20` pts per second left and `+300` no-hit bonus.
- **Stars:** `1★` finish · `2★` hits ≤ `2/2/1/1/1` · `3★` hits ≤ `2/2/1/1/1` **and** time left ≥ `18/14/12/8/6s`.

## Running & Testing

- Open `index.html` in any modern web browser to play.
- Run the automated test suite with:
  ```bash
  node test.js
  ```
