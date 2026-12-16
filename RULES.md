# AI Game Making (Bangkok Bank × MIT Media Lab) — Rules & Stack Reference

Event: Dec 15–18, 2026, Cloud 11 (Floor 7 main venue, Floor 8 registration/finals).
Source PDFs (in `~/Downloads/`): `Rulebook_EN_AI_Game_Making_031226.pdf`,
`AI Game Making - Technical Rulebook (TH).pdf`, `AI Game Making - Setup Guide (TH).pdf`.

## Schedule
- Dec 15: kickoff, tools/storytelling training.
- Dec 16, 09:30: **theme announced, coding starts** (organizer-designated Git repo created empty at this point — no pre-made code/assets allowed before this).
- Dec 17, 15:00: submission deadline. 15:00–17:00: first-round pitching (top 3 selected).
- Dec 18, 11:00: final pitch, main stage Floor 8. Prizes: 1st 25,000 THB / 2nd 15,000 / 3rd 10,000 (net of 5% withholding tax).

## Hard tech rules (disqualifying if broken)
- **Language:** all game code (incl. engine layer) must be JS or TypeScript, running directly in-browser. No other language compiled to web (no C#, C++, Rust, Python, etc.).
- **No game engines / visual editors:** Unity, Unreal, Godot, PlayCanvas Editor, Construct, GameMaker all banned. Any open-source JS/TS library is fine (three.js, Babylon.js, Rapier, Howler.js, Vite, etc.) as long as declared in `package.json` or the Dev Log.
- **Must build inside the organizer-designated Git repo**, initialized empty right after theme reveal. No pre-theme code/assets.
- **AI must write the code.** Manual edits allowed only for parameter tuning / targeted bug fixes, each committed separately with a `[MANUAL]` tag + short explanation.
- **Every AI session that writes code must have an exported log** in `ai-logs/` — see below. Code with no log = disqualification risk. Chats that are only ideation/story/art don't need logs — but if code gets copy-pasted from one (e.g. ChatGPT web), that chat needs a log too.
- Strip API keys/Bedrock tokens (prefix `ABSK`) from logs before committing: `grep -rn "ABSK" ai-logs/`.
- Submit by Dec 17 15:00 or disqualified. Inappropriate content / IP infringement disqualifies.

## AI log workflow
1. `mkdir ai-logs` once in the repo.
2. End every Claude Code session with `/export ai-logs/<tool>-<account>-<MMDD>-<NN>.txt`
   e.g. `claude-kit-1216-01.txt`, `claude-personal-1216-02.txt`, `codex-personal-1216-03.txt`.
3. Check for leaked tokens before each commit, then `git add <code files> ai-logs/ && git commit`.

## Bedrock / Claude Code setup (per machine)
- Claude Code **2.1.280+** required (`claude update`, verify with `claude --version`).
- Region: `us-east-1`. 2 Bedrock tokens per team (1 per laptop), `$100` shared team budget across both — check with `/usage`, team-wide usage page link is in the team email.
- Login: `claude` → 3rd-party platform → Amazon Bedrock → Amazon Bedrock API key → paste token → region `us-east-1` → pin models (skip Fable):
  - Opus → `us.anthropic.claude-opus-5-5`
  - Sonnet → `us.anthropic.claude-sonnet-5-5`
  - Haiku → `us.anthropic.claude-haiku-5-5`
- If already logged into personal Claude account on a machine: type `/setup-bedrock` (hidden command) instead of going through the login screen.
- Fallback: pin models directly in `~/.claude/settings.json` under `"env"` with `ANTHROPIC_DEFAULT_OPUS_MODEL` / `_SONNET_MODEL` / `_HAIKU_MODEL`.
- Web search does not work on Bedrock (expected).
- After the event: revert `~/.claude/settings.json` (remove `CLAUDE_CODE_USE_BEDROCK`, `AWS_BEARER_TOKEN_BEDROCK`, `AWS_REGION`, the 3 `ANTHROPIC_DEFAULT_*_MODEL` lines), `/login` back to personal account.

## Tripo (3D model gen)
- Team account on Pro plan, **~3,200 credits total, does not reset** (HD model 15, +Texture 10, +HD Texture 10, Rigging 20, Animation 20, Smart Mesh 100 credits) → roughly 80–100 textured models for the whole team. Plan before generating; Smart Mesh is expensive, reserve for hero assets.
- Do not change the account's password/email/profile name. Set Privacy to Private before generating.

## Minimum Viable Game (required at submission)
Start menu, clear objective, ≥1 functional core gameplay loop, meaningful interaction, visual/audio feedback, progression/outcome/completion state, restart function, ≥1 functional 3D gameplay environment, working audio, no critical errors.

## Submission package (same for first round + finals)
1. Playable web build uploaded to itch.io, tested in a second browser + second laptop first.
2. 60-second **uncut** gameplay video (real audio, start menu → core loop, no trailer edits/mockups).
3. Link to the Git repo (updated) + `ai-logs/` + summary of `[MANUAL]` commits.
4. 5–10 min live-demo pitch + Q&A, on the team's own laptop (request organizer hardware in advance if needed).

## Judging (100%)
- Gameplay & Fun Factor — 30% (fun/understandable within 30s, responsive controls, clear core loop)
- AI Workflow & Verification — 25% (AI-built %, prompt quality, **token optimization** counts here — be precise in one shot, `/clear` between unrelated tasks, avoid redundant reruns — transparent Git history + Dev Log)
- Theme & Innovation — 20% (clever take on the secret theme, story integrated into gameplay)
- Visuals & Audio Cohesion — 15% (Tripo assets read as one consistent style + SFX/music)
- Technical Polish — 10% (menu, restart, audio, crash-free, cross-browser)

## Declared tech stack (team's own plan, from pasted brief)
- **Agents:** Claude Code (via Bedrock key) as primary coder; OpenAI Codex as secondary/parallel-task + review agent if it works with organizer's key. Subagents for parallel work. AGENTS.md/CLAUDE.md rules files adapted from public templates (e.g. andrej-karpathy-skills-style).
- **Languages/build:** TypeScript by default, JS where a lib lacks types. Vite.
- **3D/game:** Three.js (rendering), Rapier or cannon-es (physics, only if theme needs it), GSAP + postprocessing (polish, time permitting).
- **MCP plugins (only these):** Blender MCP (asset fixes), Context7 MCP (up-to-date lib docs e.g. Three.js/MediaPipe), Playwright MCP (in-browser testing/screenshots), Figma MCP (build UI to match designs).
- **Input/body tracking (phone camera):** MediaPipe Pose Landmarker (main) → TensorFlow.js MoveNet (backup) → OpenCV.js motion detection (last resort). Translates leaning/jumping/ducking/punching into controls.
- **Phone→main-screen networking:** Supabase Realtime/WebSocket (main) → PeerJS/WebRTC (backup 1) → Firebase Realtime DB (backup 2) → Ably (backup 3) → keyboard/touch on one device if network fails. QR code lib for phones to join.
- **Design/art:** Figma (UI/UX). 3D gen: Tripo (main) → Meshy → Rodin → Hunyuan3D (backups). ChatGPT image gen for concept art/textures/UI (may feed 3D generators). Hand-made fallback (Blender, MagicaVoxel, Womp, Spline — exported as models only) and 2D (Krita, Illustrator, Photoshop, Inkscape) — only created during the event, after theme reveal.
- **Audio:** Web Audio API (+ Tone.js/Howler.js), jsfxr for quick SFX, Audacity for editing. Free assets from Kenney (CC0), Freesound, Mixamo, Poly Pizza — licenses recorded.
- **Fonts/icons:** Google Fonts, Lucide.
- **Testing/hosting:** Playwright (cross-browser). Phone controller page over HTTPS: Vercel (main) → Cloudflare Tunnel/ngrok (backup). Final build hosted on itch.io.
- **Manual edits:** parameter tuning / small bug fixes only, each its own `[MANUAL]`-tagged commit with explanation.

## Team repo
`pnwttklm/goodboy` (public) is the team repo. Git procedure: see `CLAUDE.md`.
