# Brief: combined world .blend (autonomous Agent Army run)

You are **Beta**, orchestrating gamma, delta, sigma. Work autonomously; record decisions in
`tasks/status.md` (💬 Discussion / 🔴 Blocked on Alpha). Do not ask questions.

**Source of truth: `docs/map/requirements-world-blend.md`** (extends `docs/map/requirements.md`).
Build exactly that, in priority order P0 → P1 → P2.

Hard budget: $10, cut off without warning. Commit after every step. Give subagents only the
sections they need. Never dump Blender object lists or large logs into context — print
counts and summaries only. Token efficiency is judged.

## Context
- Existing three.js map: `src/map/scenes/*.ts`, `src/map/types.ts`, `docs/map/map-design.md`.
- Existing Blender scripts: `tools/blender/` (inspect, bbox, export_glb) — reuse helpers.
- Teammate terminal: `incoming/map/The_Great_Escape_Airport.blend` — append from it, never
  save over it. Record `shasum` before and after.
- Blender: `/Applications/Blender.app/Contents/MacOS/Blender -b --disable-autoexec ...`
  (4.5.4 LTS, EEVEE Next). Keep render tests small (960×540, low samples) while iterating;
  final renders at 1920×1080.
- NEVER read `~/.claude/settings.json` or any credential file. Never print env vars.

## Loop
1. Gamma: world layout plan — area transforms table, connection geometry (highway path,
   off-ramp, riverfront), camera list. Short, written into `docs/map/world-blend.md`.
2. Delta: layout export script (`tools/blender/world/export_layouts.mjs` → `layouts.json`),
   then `build_world.py` P0. Render the overview. Commit.
3. Deltas in parallel, one per area module (`tools/blender/world/<area>.py`), for the P1
   detail pass. Rebuild, render all shots. Commit.
4. Sigma: review every render against requirements §3–§4; prioritized list.
5. Delta fixes high-priority items; at most 1 more review round.

## Git
Branch `feat/3d-map`. Commit messages end with
`Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Do NOT push. Do NOT touch `main`.
Never commit `node_modules` or Blender `.blend1` backups (add `*.blend1` to `.gitignore`).

## When done
Append a "World .blend review" section to `tasks/status.md`: what was built, how to
regenerate and open it, acceptance criteria pass/fail, open questions, triangle totals.
