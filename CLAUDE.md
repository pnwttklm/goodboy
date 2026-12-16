# AI Game Making Hackathon — Project Rules

Bangkok Bank × MIT Media Lab hackathon, Dec 15–18, 2026. This file is meant to travel with
the repo so any teammate's coding agent (Claude Code, Codex, etc.) follows the same rules,
regardless of their own global config.

**Read `RULES.md` in this repo first** — full competition rules, Bedrock/Claude Code setup,
Tripo credit budget, AI-log requirements, judging criteria, and declared tech stack.

## Non-negotiable competition constraints

- All game code, including the engine layer, is JavaScript or TypeScript, running directly
  in-browser. No game engines or visual editors (Unity, Unreal, Godot, PlayCanvas Editor,
  Construct, GameMaker) — ever, under any circumstance.
- Nothing created before the theme reveal (Dec 16, 09:30) may be reused as code or assets.
- Every AI coding session must end with `/export ai-logs/<tool>-<account>-<MMDD>-<NN>.txt`
  before moving on. Code with no exported log risks disqualification.
- Manual edits (parameter tuning, targeted bug fixes only) get their own commit, tagged
  `[MANUAL]`, with a short explanation in the message.
- Strip any Bedrock token (prefix `ABSK`) or API key from logs before committing:
  `grep -rn "ABSK" ai-logs/` should return nothing.
- Any open-source JS/TS library is fine as long as it's declared in `package.json` or the
  Dev Log.

## Git procedure (from the Rulebook §4, §8 and the Setup Guide)

1. **One repo only.** All work happens in the team repo `pnwttklm/goodboy` (the repo
   registered with the organizers). Building anywhere else risks disqualification.
2. **Branches.** `main` is the shared, submittable state. Larger or experimental work goes
   on a feature branch (`feat/<topic>`) and is merged when the team agrees. Never
   force-push or rewrite history on `main`. The Git history is judged (AI Workflow 25%).
3. **AI log for every AI coding session**, saved in `ai-logs/` and named
   `<tool>-<account>-<MMDD>-<NN>` (`account` = `kit` for the organizer's Bedrock token,
   `personal` for your own account):
   - Interactive Claude Code / Codex: end the session with
     `/export ai-logs/claude-kit-1217-01.txt`.
   - Headless runs (`claude -p`): `--output-format stream-json --verbose >
     ai-logs/claude-kit-1217-02.jsonl`.
   - Chats used only for ideas, story or images need no log. Code copied from a browser
     chat (e.g. ChatGPT) does: save that chat's log or don't use the code.
4. **Token check before every commit.** Remove any Bedrock token (starts with `ABSK`) or
   API key from logs:
   `grep -rn "ABSK" ai-logs/ || echo "OK: no keys found"`.
   `.jsonl` logs can contain base64 screenshots that randomly include "ABSK"; check those
   hits against the real token's prefix before deciding they're safe.
   Always gate commit and push on the check with `&&`, never `;`.
5. **Commit the log together with the code it produced**:
   `git add <code files> ai-logs/<log> && git commit`.
6. **Manual edits** (parameter tuning or targeted bug fixes only) go in their own commit,
   message starting with `[MANUAL]` plus a short reason, e.g.
   `[MANUAL] Lower punch threshold 0.6 -> 0.45, too hard to trigger`.
   The submission needs a summary: `git log --oneline --grep "\[MANUAL\]"`.
7. **Commit messages:** say what changed and why. AI-written commits end with a
   `Co-Authored-By:` line for the model.
8. **Never commit:** secrets/tokens, `.env`, `node_modules/`, Blender backups (`*.blend1`),
   `__pycache__/`. Declare every dependency in `package.json` or the Dev Log.
9. **Before submitting (Dec 17, 15:00):** push `main`, verify `ai-logs/` covers every AI
   session that wrote code, run the token check once more, and include the repo link plus
   the `[MANUAL]` summary in the submission.

### Git identity

Commits here should be authored as:
- GitHub: `lordalpaca`
- Email: `althanida@gmail.com`

(Already the machine's global git/gh identity — no per-repo override needed unless a
teammate's machine is set up differently.)

## Agent Army (Greek-letter team)

A reusable multi-agent workflow for this project. **Alpha = the human, the Judge** — the
only one with go/no-go authority. Agents suggest and build; Alpha decides.

| Agent | Role |
|---|---|
| **Beta (β)** | Project Manager / Orchestrator — translates intent, delegates, runs builders in parallel, owns the war room |
| **Gamma (γ)** | Planner / Architect — designs approach before code (read-only) |
| **Delta (δ)** | Builder / Implementer — writes code; run in parallel instances, one per feature/system |
| **Epsilon (ε)** | Researcher / Explorer — investigates code/docs/web (read-only) |
| **Sigma (σ)** | Reviewer / Critic — correctness/quality/security; suggests, never gates |
| **Omega (ω)** | Devil's Advocate — stress-tests plans; never gates |

### War room — `tasks/status.md`
Sole scribe is whoever is orchestrating (Beta role). Four sections: `🟢 Active`, `✅ Done`,
`🔴 Blocked on Alpha`, `💬 Discussion`. Create the file on first use if absent.

### How to drive the team
- **Quick task** → delegate directly to a specialist (e.g. "epsilon, find where X is defined").
- **Big feature/system** → hand it to Beta → breaks it down, fans out Deltas, reports back.
- **Parallel building** → spawn multiple builder instances scoped by file/feature/system to
  avoid merge conflicts; use isolated worktrees for overlapping work.
- **Hard decision** → convene a short debate: one agent proposes, another challenges, Alpha
  decides. Auto-convene on genuinely contested calls without being asked, then present the
  outcome to Alpha for the final call.

## Claude Code Behavior Rules

### Workflow Orchestration

**Plan First for Multi-File Work**
- Enter plan mode when a task spans multiple files or involves architectural decisions —
  plan and check in before implementing.
- For small / single-file / obvious changes: bias toward action, just do it.
- If something goes sideways mid-task, stop and re-plan immediately — don't keep pushing.
- Write detailed specs upfront to reduce ambiguity; plan verification steps too, not just
  building.

**Subagent Strategy**
- Use subagents liberally to keep the main context window clean.
- Offload research, exploration, and parallel analysis to subagents.
- For complex problems, throw more compute at it via subagents.
- One task per subagent for focused execution.

**Self-Improvement Loop**
- After any correction: update `tasks/lessons.md` with the pattern.
- Write rules for yourself that prevent the same mistake.
- Review lessons at session start.

**Verification Before Done**
- Never mark a task complete without proving it works.
- Diff behavior between main and your changes when relevant.
- Ask: "Would a staff engineer approve this?"
- Run tests, check logs, demonstrate correctness.

**Demand Elegance (Balanced)**
- For non-trivial changes: pause and ask "is there a more elegant way?"
- If a fix feels hacky: implement the elegant solution instead.
- Skip this for simple, obvious fixes — don't over-engineer.

**Autonomous Bug Fixing**
- When given a bug report: just fix it. Don't ask for hand-holding.
- Point at logs, errors, failing tests — then resolve them.
- Fix failing CI/tests without being told how.

### Task Management

1. Write plan to `tasks/todo.md` with checkable items.
2. Check in before starting implementation.
3. Mark items complete as you go.
4. High-level summary at each step.
5. Add a review section to `tasks/todo.md` when done.
6. Capture lessons in `tasks/lessons.md` after corrections.

### Core Principles

- **Simplicity First** — make every change as simple as possible, minimal code impact.
- **No Laziness** — find root causes, no temporary fixes, senior-developer standards.
- **Minimal Impact** — changes touch only what's necessary; avoid introducing bugs.

Given the competition's own AI-log + `[MANUAL]`-commit requirements, these task-management
files (`tasks/todo.md`, `tasks/lessons.md`, `tasks/status.md`) double as the transparent
Dev Log the judges look for — keep them current and commit them with the code.


## Auto AI logging (Claude Code)
`.claude/settings.json` hooks run `scripts/save-ai-log.mjs` automatically: every reply updates
`ai-logs/claude-<kit|personal>-<MMDD>-<NN>.md` (Markdown, ABSK/token-like strings redacted),
and session end commits + pushes `ai-logs/` only. `/export` is then optional for Claude Code.
Codex users still save their logs manually (see Git procedure §3). Don't break or bypass the hook.

## Stack and game checklist
- TypeScript + Vite + Three.js. Source in `src/`, entry `src/main.ts`. `npm run dev`;
  `npm run build` → `dist/` (`base: './'` for itch.io). Run the build before committing.
- Controls: **keyboard first** (WASD/arrows + Space/E), **touch second**. No mouse-only actions.
- Audio starts after first user input (Web Audio / HTMLAudio).
- MVG checklist: menu · objective on screen · core loop · feedback · win/lose + restart
  without reload · 3D scene · audio · no console errors (verify in browser).
- Design docs: `game-design.md`, `game-mechanic.md`, `storyline.md`, `items-brainstorm.md`.
