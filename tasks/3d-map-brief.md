# Brief: 3D map generation (autonomous Agent Army run)

You are **Beta**, orchestrating the Agent Army (gamma, delta, sigma; epsilon/omega optional).
Alpha (human lead) is away for ~2 hours. Work autonomously; do not ask questions — make the
reasonable call and record it in `tasks/status.md` under 💬 Discussion or 🔴 Blocked on Alpha.

**Source of truth: `docs/map/requirements.md`.** Read it first and build exactly that.
Respect its scope (environments only), priorities (P0 → P1 → P2), and acceptance criteria.

Hard budget: this run is capped at $25 and will be cut off without warning at the cap.
Tight prompts to subagents, give each subagent only the requirement sections it needs, no
re-reading large files, no redundant reruns. Token efficiency is judged.

## Context
- `storyline.md` = story for the 4 scenes. `game-design.md` = pillars only. Skip
  `game-mechanic.md` unless needed.
- Art style is **realistic** (requirements §5) — the airport `.blend` is the style anchor.
  `preview.png` is NOT the style reference anymore.
- A previous run was stopped early. `tools/blender/inspect.py` and `export_glb.py` and
  `tasks/status.md` are left from it — review and reuse them if sound; don't redo work.
- `incoming/map/The_Great_Escape_Airport.blend` = teammate's terminal. Do not modify it.
  Blender: `/Applications/Blender.app/Contents/MacOS/Blender -b --disable-autoexec <file>
  --python <script> -- <args>`. Put Blender scripts in `tools/blender/`. It has 6,381
  objects — inspect via script output, never dump the full object list into context.
- Rules: `../RULES.md`, `../CLAUDE.md`.
- `dist/` is a pre-built bundle with no source. Do not use or modify it.
- NEVER read `~/.claude/settings.json` or any credential file. Never print env vars.

## Loop
1. Gamma: `docs/map/map-design.md` per requirements §7.5 (one pass, concise).
2. Delta A: scaffold Vite + TS + three.js, `src/map/types.ts`, `style.ts`, `build.ts`,
   `viewer.ts`, `map.html`. Then in parallel, one Delta per scene file
   (`src/map/scenes/<id>.ts` + any props it needs in `src/map/props/<id>-*.ts`), scoped by
   file. Delta B: airport `.blend` → GLB export (P1) in `tools/blender/`.
3. `npm run build`, then Playwright screenshots + perf + anchor check (requirements §7).
   Look at the screenshots yourself.
4. Sigma: review screenshots + code against requirements; prioritized list.
5. Delta fixes high-priority items. Repeat 3–5 at most 2 more times, or stop when Sigma
   has no high-priority items.

## Git
- Branch `feat/3d-map`. Commit after each loop step (message ends with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`). Never commit `node_modules`.
  Do NOT push. Do NOT touch `main`.

## When done
Add a "Review" section to `tasks/status.md`: what was built, how to run it
(`npm install && npm run dev`, open `/map.html`), which acceptance criteria pass/fail,
open questions for Alpha, Tripo credit estimate.
