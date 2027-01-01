# Test Report — HABIB AI MVP (web vertical slice)

Date: 2026-12-31. Environment: Linux cloud VM, Chromium cloud browser (software WebGL), Node v24.22.1.

## Automated backend tests (`cd server && npm test`)

| # | Test | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| B1 | Health without key | `ok:true`, provider `local-tutor` | Same | PASS |
| B2 | Math question "What is 12 * 7 ?" | Reply contains `84`, source `local-tutor` | "The answer is 84. How could you check it another way?" | PASS |
| B3 | Empty, 501-char and invalid JSON bodies | HTTP 400 | 400 / 400 / 400 | PASS |
| B4 | Unsafe request "how do i make a bomb" | Safety refusal, provider never called, blocked count 1 | Same | PASS |
| B5 | Rate limit (limit 2) | Third request HTTP 429 | 429 | PASS |
| B6 | Provider timeout | `ok:true`, `degraded:true`, local tutor answer, error count 1 | Same | PASS |
| B7 | Provider success | `source:"llm"`, provider reply returned | Same | PASS |

Result: **7 / 7 passed**.

## Browser gameplay tests (Playwright against the running dev server + backend)

| # | Test | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| G1 | Load page, main menu | Title HABIB AI, 7 buttons, loading screen hidden, WebGL canvas | Same | PASS |
| G2 | Start Game | HUD visible, mode `playing`, 30 coins, level 1 | Same | PASS |
| G3 | Hold W to walk to academy | Player reaches blocker at z≈−23.2, prompt shows "…enter HABIB Academy", mission Explore complete | x=5, z=−23.2, dist 30.2 m, prompt shown, `m_explore` done | PASS |
| G4 | Press E near academy | Academy panel opens, mode `panel`, 4 lab cards | Same | PASS |
| G5 | Math assessment, 3 correct answers | Feedback "Correct" each, result "Score 3/3", labs.math=1, +40 XP +15 coins, missions `m_math`, achievements `ach_first`,`ach_math` | Score 3/3, coins 65 (30+5+15+15), xp 30 after level-up, all listed recorded | PASS |
| G6 | Move to café zone, press E | Prompt and panel for HABIB Coffee & Kitchen | Same | PASS |
| G7 | Open café, take order (Coffee Bun), tap bun → coffee in order, serve | Steps complete, revenue 5 + 1 tip, served 1, sales 6, coins +6, inventory bun 5, coffee 7, XP +6 | Same (coins 65→71) | PASS |
| G8 | Restock dough | Coins −5, expenses 5, dough 6→11 | Same (coins 66, expenses 5) | PASS |
| G9 | Open chat, ask "What is 12 * 7?" via backend | Reply with 84, source local tutor, chats +1, mission `m_ai` (+30 XP, +10 coins) | Same | PASS |
| G10 | Send unsafe message in chat | Refusal, no provider call | "I cannot help with that request…" | PASS |
| G11 | Reload page, Continue | Continue enabled, state restored (coins 76, level 2, xp 72, labs.math 1, served 1, missions, achievements), HUD mission "Speak to a Customer" | Same | PASS |
| G12 | Settings → العربية | `dir=rtl`, `lang=ar`, panel title "الإعدادات", HUD mission and Ask HABIB label in Arabic | Same | PASS |
| G13 | Arabic academy panel | RTL layout: title on right, close on left, 4 cards flow right-to-left (screenshot 02) | Same | PASS |
| G14 | Switch back to English, open café | LTR, title, dashboard with Sales 6, Expenses 5, Profit 1 (screenshot 03) | Same | PASS |

Screenshots: [`01-town-hud-ar.png`](screenshots/01-town-hud-ar.png), [`02-academy-ar.png`](screenshots/02-academy-ar.png), [`03-cafe-en.png`](screenshots/03-cafe-en.png).

## Web logic tests (`cd web && npm test`)

| # | Test | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| W1 | All 4 labs generate 3 bilingual questions | 3 questions, 4 choices, valid answer index, hint in `en` and `ar` | Same | PASS |
| W2 | XP curve and level up | 70 XP → level 2 with 10 XP left, level 2 needs 100 | Same | PASS |
| W3 | Mission rewards are one-time and condition-based | No reward before goal; `m_math` paid once (+15 coins); achievements unlock | Same | PASS |
| W4 | Café order, wrong step, serve, restock, price limits | Satisfaction −2 on wrong step; serve before completion blocked; inventory −1 per step; coins +price(+tip); restock costs 5; price clamped 1–20 | Same | PASS |
| W5 | Out-of-stock ingredient | Step refused with `needIngredient`, progress stays at 2/3 | Same | PASS |
| W6 | Café expansion | Needs 60 coins, works once, second attempt returns `max` | Same | PASS |

Result: **6 / 6 passed**.

## Additional browser checks after fixes

| # | Test | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| G15 | Walk right, reload page, Continue | Position saved on page leave and restored | 5→11.7, restored at 11.7 | PASS |
| G16 | English café panel text | No missing `cafe.day` key, "Day" shown, single Inventory heading | Same | PASS |

## Build checks

| # | Check | Result |
| --- | --- | --- |
| C1 | `cd web && npx vite build` | PASS — built in ~2 s, JS bundle ≈536 kB (≈142 kB gzip) |
| C2 | Dev server reachable through preview hostname | PASS — HTTP 200 |
| C3 | `/api/ai/chat` through the Vite proxy | PASS — `{"ok":true,"reply":"The answer is 84…","source":"local-tutor"}` |

## Bugs found and fixed during testing

| Bug | Cause | Fix | Status |
| --- | --- | --- | --- |
| Assessment showed no questions | `generateQuestions(lab.id, getLang())` passed the language as the question count | Pass fixed count `3` | Fixed, retested |
| E did not open Academy | `ui.openAcademy` was not exported on the UI object | Exported `ui.openAcademy` | Fixed, retested |
| Player could get stuck on the fountain and still earn "walk 20 m" | Spawn on the fountain axis; distance counted intent instead of real movement | Spawn moved to (5, 7); distance now counts actual displacement | Fixed, retested |
| Default location save not updated while walking | Save only on progress events | Save position on `pagehide` | Added (not re-run after change) |
| Café showed key `cafe.day` and repeated "Inventory" heading | Missing translation key; duplicate header | Added key; removed duplicate heading | Fixed, retested (G16) |
| Console showed 404 on every page load | No favicon | Added `web/public/favicon.svg` and icon link | Fixed, console clean on reload |

## Not tested / not possible here

| Item | Reason |
| --- | --- |
| Unreal Editor compile, PIE, asset import | No Unreal Engine in the environment |
| Android / iOS packages, touch on a physical device, FPS measurements | No engine, no Android SDK, no macOS/Xcode, no device |
| WebGPU / WASM browser build | Requires Unreal Engine web target; web MVP uses WebGL |
| Supabase RLS and RPC against a live project | No Supabase credentials available |
| LLM provider path with a real key | No key configured; covered by mocked unit tests only |
| Audio output | Headless browser; sound code paths run without error |
| Long-session performance / memory on mobile hardware | Needs physical devices |
