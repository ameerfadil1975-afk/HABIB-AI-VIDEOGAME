# AGENTS.md — Working rules for AI coding agents

Read this before you change the repository.

## Project facts

- `web/` is a playable Three.js + Vite game (plain ES modules, no framework).
- `server/` is a dependency-free Node HTTP server. It proxies chat to any OpenAI-compatible provider.
- `shared/tutor.mjs` is imported by both the game (offline fallback) and the server.
- `supabase/` holds SQL only. `unreal/HABIB_AI/` holds C++ source and configs without binary assets.
- The cloud build environment has **no Unreal Engine and no GPU**. Never claim an Unreal build,
  Android package, iOS package or WebGPU package was produced unless you ran the real toolchain.

## Commands

```bash
cd server && npm test
cd web && npm run dev      # http://localhost:3004 (proxies /api to 127.0.0.1:8787)
cd web && npm run build
```

Start the backend with `cd server && npm start` before browser tests.

## Rules

- Keep gameplay rules out of DOM code. State lives in `web/src/game/*.js`; tests may import these modules.
- All UI text uses `t('key')` from `web/src/i18n.js`. Add `en` and `ar` together. Test RTL.
- Never award XP, coins or achievements for opening a screen. Rewards happen only on passing an
  assessment, serving an order or completing an event.
- Never store or request API keys in client code. The key belongs to the backend environment only.
- Keep the HABIB character fixed: black cap, royal-blue top, purple patterned trousers, dark eyes,
  same proportions. Do not redesign it.
- Do not add real-money purchases, ads or pay-to-win mechanics to the MVP.
- Update `Documentation/Testing/TEST_REPORT.md` when you add tests or change behaviour.
- Do not commit binaries, `node_modules`, `dist`, Unreal `Binaries/`, `Intermediate/` or `Saved/`.
