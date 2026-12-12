# Embervault — The Lantern Maze

A complete offline maze game for the make.fun "best maze game" bounty.
You are the lantern keeper: explore three procedurally generated vaults,
gather 3 Ember Keys in each to unlock the glowing Sun Gate, dodge the
wraiths (a touch costs 10 seconds), and escape against the clock.
The sidebar map fills in as your lantern explores; every run is timed,
step-counted and scored, with star shards hidden in the dead ends.

Play: open `game/index.html` in a desktop browser. Move with WASD or the
arrow keys, or click any corridor to walk there. H shows a hint path
(+5s), P pauses, R restarts the level. No network, no dependencies —
plain HTML, CSS and ES modules, with synthesised WebAudio sound.

Hand in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies
`game/` and `screenshots/` to the output directory and writes
`dossier.json` via the vendored make.fun library.
