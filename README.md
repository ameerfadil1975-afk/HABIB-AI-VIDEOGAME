# HABIB AI — HABIB WORLD

**LEARN. CREATE. EARN.**

HABIB AI is a 3D educational life simulation and adventure game. The player walks through the town of
HABIB World with HABIB, studies at HABIB Academy, runs HABIB Coffee & Kitchen, and asks HABIB AI for
mentoring that teaches problem solving.

This repository contains two things:

1. **A playable vertical slice (web/3D, runs now).** Three.js game + Node backend + tests. Verified in the
   cloud browser (see [`Documentation/Testing/TEST_REPORT.md`](Documentation/Testing/TEST_REPORT.md)).
2. **An Unreal Engine C++ project scaffold (unreal/).** Core gameplay classes, configs and a Blueprint
   integration guide. **Not compiled or packaged yet** — this build environment has no Unreal Engine, no GPU
   and no Android/iOS toolchain. See [`Documentation/Architecture/ENVIRONMENT_REPORT.md`](Documentation/Architecture/ENVIRONMENT_REPORT.md).

## Play now (web vertical slice)

```bash
# terminal 1 — secure AI backend (port 8787)
cd server && npm start

# terminal 2 — game client (port 3004)
cd web && npm install && npm run dev
```

Open http://localhost:3004. Controls: WASD/arrows to move, Shift to run, Space to jump, E to interact,
drag to turn the camera. On touch screens use the joystick, the round buttons and the HABIB button.

No API key is needed: without `AI_API_KEY` the backend answers with the built-in bilingual tutor.
With `AI_API_KEY` set (see `.env.example`) it calls any OpenAI-compatible provider.

## What works in the vertical slice

| Area | Status |
| --- | --- |
| 3D town, official HABIB character, camera, collision, touch joystick | Working |
| HABIB Academy: 4 labs, 3-question assessments, XP/coins/skills, no reward without passing | Working |
| HABIB Coffee & Kitchen: open/close, 4 products, recipes, inventory, restock, prices, dashboard, expansion | Working |
| HABIB AI mentor: chat, 7-step problem-solving method, math, English, tech, design, business help | Working |
| Missions, achievements, levels, virtual economy, day cycle | Working |
| Save / continue / location restore (localStorage, offline-first) | Working |
| English + Arabic with full RTL layout | Working |
| Secure AI backend: validation, rate limit, safety filter, provider fallback | Working + tested |
| Supabase schema + RLS + reward RPC | Written, not run against a live project |
| Unreal Engine C++ project | Source only, not compiled |
| Android / iOS / WebGPU packages | Not built (no engine/toolchain here) |

## Repository map

```
web/                 Playable Three.js game (Vite)
server/              Node backend: /api/ai/chat, /api/health, rate limit, safety
shared/tutor.mjs     Bilingual tutor used by game and backend
supabase/            schema.sql, RLS policies, reward RPC, setup notes
unreal/HABIB_AI/     Unreal Engine C++ project scaffold + configs
Documentation/       Architecture, game design, testing, deployment, roadmap
.github/             CI workflow and issue templates
```

## Tests

```bash
cd server && npm test          # 7 backend tests
cd web && npm run build        # production build
```

## License

MIT — see [LICENSE](LICENSE). All currency in the game is virtual and has no real value.
