# Neon Rain: progress file (updated 2026-12-06, ~15:45)

## How to resume
In this same chat, type: **resume from RESUME.md**
(Do not delete this chat: deleting it also deletes this folder.)

## Live game (v8)
- Link: https://claude.ai/artifact/JrJd62TimL97cbcuFH8rYj (private to the user until they share it)
- Artifact slug: `908da979-3d96-498b-8251-f8e35ba54e6c`, live version `1796551174-fb18`
- 13 files: index.html, css/style.css, js/gen.js (generator + Web Worker), core.js, sprites.js, city.js, terrain.js, stream.js (infinite chunk streaming), fx.js (sun rays, cloud shadows, birds, rainbow, Time: Auto), worlds.js, audio.js, ui.js, main.js
- To republish: publish_files with slug + base_version = live version, list ALL 13 files (never RESUME.md or temp folders).

## What the game has
8 infinite, deterministic worlds (keys 1-8 or World button): 1 Neon City, 2 India Bazaar (Jain derasar, Swaminarayan-style domed temple, roadside shrines, banyan chabutro, scooters, autos, cows, Gujarati shop names), 3 Tokyo Lanes, 4 Snow Peaks, 5 Green Valley, 6 Norway Fjord (aurora), 7 Egypt (Giza + Sphinx), 8 Tropical Beach.
Features: 11 themes (T), time of day incl. Auto (L), weather Rain/Storm/Snow/Clear/Petals (R), HD presets Low-Max + adaptive quality (X), drone (G), reel mode 9:16 + editable caption (P), cinematic (C), code overlay (K), fireworks (F), music (N), sound (M), hide UI (H), cat hunt (12 cats/world) + timer + best time + minimap, talking people.

## Current weak spots (next round candidates)
1. Speed on user's PC (1280x720 Ultra): nature 24-30 ms/frame, city 15-23 ms; adaptive drops to High. 6 of 8 worlds above target (terrain <=24, city <=15).
2. Nature world first load 1-3 s.
3. Trees, people, banyan are camera-facing cut-outs, blocky up close (houses/huts/boats/camels/cows/Sphinx already multi-view).
4. Wildflowers pop while walking (Green Valley).
5. Sun rays over open sea read as glow, not beams.
6. Bazaar landmarks a bit frequent (~6% of blocks).
7. No goals far from start (cat hunt only within ~150 units).
8. Nothing saved between visits except best time.
9. Signs English only (font has no Gujarati/Devanagari).
10. Heavy for low-end phones (~35 MB terrain window + workers).
11. Never verified: sound/music (muted in all tests), real phone touch, iPhone caption editing.
The user was asked whether to start the next round on these; no answer yet.

## How we work (agent pipeline the user approved)
1. One BUILDER agent implements (backs up the folder first).
2. Three READ-ONLY reviewers in parallel, each in its own browser tab: nature-world visuals, city-world visuals, speed/bugs/mobile. Each returns <=15-20 prioritized findings with file/function fixes. Save each report to a file.
3. One FIXER applies all findings, measures before/after speed.
4. Claude does a final check, then publishes.
Rules: only one agent edits files at a time; keep game audio MUTED in all tests (user watches movies): before #go run `state.sound=false;state.music=false;`, after start `master.gain.value=0; ac.suspend();`.

## Testing notes
- Local server: `python -m http.server 8765 --bind 127.0.0.1` in this folder; open http://localhost:8765/index.html (file:// does not load multi-file scripts in the browser pane).
- The browser pane is often hidden and throttled: drive frames from page JS with `update(1/30,1/30); render();`, await between batches so worker chunks arrive (`TS.ready` = terrain loaded). `window.__frameMs` = frame time when the loop runs.
- Switch worlds: `window.dispatchEvent(new KeyboardEvent('keydown',{key:'5',code:'Digit5'}))`.

## Backups
- `..\neon-rain-backup-v7\`: 8-world version before infinite worlds.
- `..\neon-rain-backup-v6.html`: single-file version (1 world).
