# Technical Architecture

## 1. Runtime view

```
+--------------------------- Client (web MVP: Three.js / Unreal: C++ + BP) ---------------------------+
|  Presentation      UMG widgets (UE)  |  DOM overlay UI (web)       | 3D world (HABIB World)        |
|  Gameplay          HABIBCharacter + components / world.js, habib.js, academy.js, cafe.js          |
|  Game state        state.js: profile, XP/level, coins, skills, labs, cafe, missions, achievements   |
|  Persistence       localStorage save "habib-ai-save-v1"  (UE: UHABIBSaveGame slot "HABIBSave")     |
|  AI client         ai.js -> POST /api/ai/chat (offline fallback: shared/tutor.mjs)                  |
+--------------------------------------------+-------------------------------------------------------+
                                             | HTTPS JSON
+-------------------------------------------- v -------------------------------------------------------+
|  Secure backend (server/src/app.mjs, Node)                                                          |
|  validate -> rate limit -> safety filter -> provider adapter (OpenAI-compatible) OR local tutor      |
|  provider key stays in server env; errors -> graceful fallback to local tutor                        |
+--------------------------------------------+-------------------------------------------------------+
                                             | (planned) JWT
+-------------------------------------------- v-------------------------------------------------------+
|  Supabase: Postgres + RLS + RPC claim_mission_reward() + Edge Function sync-progress (planned sync) |
+-----------------------------------------------------------------------------------------------------+
```

## 2. Unreal Engine module layout (`unreal/HABIB_AI/Source/HABIB_AI`)

| Folder | Type | Purpose | Status |
| --- | --- | --- | --- |
| `Core/` | `UHABIBGameInstance`, `AHABIBGameMode` | Save ownership, mission seeding, default pawn | Source only |
| `Characters/` | `AHABIBCharacter`, `IHABIBInteractable` | Enhanced Input movement/camera, reusable interaction interface | Source only |
| `Gameplay/` | `UInteractionComponent` | Finds nearest interactable, fires `Interact` | Source only |
| `Missions/` | `UHABIBMissionSubsystem` | Mission registry, completion, rewards | Source only |
| `Economy/` | `UHABIBEconomySubsystem` | Coins, XP, level curve, delegates | Source only |
| `SaveSystem/` | `UHABIBSaveGame` | Persistent fields mirroring the web state | Source only |
| `Backend/` | `UHABIBAIClient` | HTTP POST to the secure backend; no keys | Source only |
| `Academy/`, `Cafe/`, `Inventory/`, `Localization/`, `UI/`, `AI/` | planned | Blueprint-driven or later C++ | To add in editor |

Rules kept from the request: C++ holds core systems and reusable logic; Blueprints configure actors,
materials and UI; content is data-driven (DataTable `DT_Missions`, arrays in Blueprints); components
and interfaces are reused instead of one large character Blueprint.

## 3. Data model (shared by web save and Supabase)

- **Profile**: name, language, level, xp, coins.
- **Skills**: math, english, tech, design, business.
- **Labs**: per lab `passed` (0/1).
- **Cafe**: open flag, prices per product, inventory per ingredient, sales, expenses, served, satisfaction, day, level.
- **Progress**: completed mission ids, achievement ids, stats (distance, challenges, orders, chats), position.
- **Settings**: quality (low/medium/high), sound, language.

Level curve: XP needed for next level = `60 + (level - 1) * 40` (same in web and SQL RPC).

## 4. AI integration layer

- `server/src/app.mjs` is provider-independent: set `AI_API_URL`, `AI_API_KEY`, `AI_MODEL` for any
  OpenAI-compatible `/chat/completions` endpoint. Change providers without touching the game.
- Protections: JSON body limit 16 KB, message ≤ 500 chars, history ≤ 10 items, language whitelist,
  pattern safety filter before provider call, per-IP rate limit (20 / 10 min default), 20 s provider
  timeout, provider errors return a local-tutor answer with `degraded: true`.
- The system prompt tells the model to teach the 7-step method, stay under 90 words, be age-appropriate
  and never ask for personal data.
- Voice input/output is not implemented; the API shape allows adding it later.

## 5. Security and authority

- Client: no secrets, read-only presentation of state.
- Server: all validation and provider keys.
- Supabase: RLS on every table; `player_currency`, mission/learning/achievement/café tables are read-only
  for authenticated owners; coins and XP are changed only by `claim_mission_reward()` or service role.
- Offline-first: the MVP works fully from localStorage. Sync is designed (see `supabase/README.md`) but not
  enabled in the client.

## 6. Extensibility

- Content (labs, questions, recipes, missions) is data, so new lessons and products are additive.
- Zones in `world.js` are data records; new locations are new entries plus modular building calls.
- Unreal classes use subsystems and delegates; new worlds subscribe instead of editing core code.
- AI provider swap is a server env change.
