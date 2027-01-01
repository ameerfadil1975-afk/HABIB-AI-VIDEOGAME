# Test Report — HABIB AI MVP (web vertical slice)

Date: 2026-12-31 (cloud sync tests added 2027-01-01). Environment: Linux cloud VM, Chromium cloud browser (software WebGL), Node v24.22.1.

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
| B8 | Unsafe text inside chat `history` | Refused with `source:"safety"`, provider never called | Added 2027-01-01, passes | PASS |
| B9 | `x-forwarded-for` from a client without trusted proxy | Ignored; second request from another fake IP gets HTTP 429 | Added 2027-01-01, passes | PASS |

Result: **9 / 9 passed** (run 2027-01-01 in the cloud VM; CI runs the same command).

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
| G13 | Arabic academy panel | RTL layout: title on right, close on left, 4 cards flow right-to-left | Same | PASS |
| G14 | Switch back to English, open café | LTR, title, dashboard with Sales 6, Expenses 5, Profit 1 | Same | PASS |

## Web logic tests (`cd web && npm test`)

| # | Test | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| W1 | All 4 labs generate 3 bilingual questions | 3 questions, 4 choices, valid answer index, hint in `en` and `ar` | Same | PASS |
| W2 | XP curve and level up | 70 XP → level 2 with 10 XP left, level 2 needs 100 | Same | PASS |
| W3 | Mission rewards are one-time and condition-based | No reward before goal; `m_math` paid once (+15 coins); achievements unlock | Same | PASS |
| W4 | Café order, wrong step, serve, restock, price limits | Satisfaction −2 on wrong step; serve before completion blocked; inventory −1 per step; coins +price(+tip); restock costs 5; price clamped 1–20 | Same | PASS |
| W5 | Out-of-stock ingredient | Step refused with `needIngredient`, progress stays at 2/3 | Same | PASS |
| W6 | Café expansion | Needs 60 coins, works once, second attempt returns `max` | Same | PASS |
| W7 | Café pays the order price after a price change | Revenue uses the order price + tip, not the new menu price | Added 2027-01-01, passes | PASS |
| W8 | Café rejects unknown products and ingredients | `setPrice` returns null, `restock` returns `unknownItem`, coins unchanged | Added 2027-01-01, passes | PASS |
| W9 | Cloud sync conflict rule | Newer `updatedAt` wins; ties keep local; no config means sync is off | Added 2027-01-01, passes | PASS |
| W10 | Save timestamp | `saveState` writes a current millisecond `updatedAt` | Added 2027-01-01, passes | PASS |
| W11 | Sync queue empty without a session | `hasPending()` false and `retryPending()` returns false when signed out | Added 2027-01-01, passes | PASS |
| W12 | Sync auth helpers require config | `resetPassword` and `resendConfirmation` throw `sync_not_configured`; `updateDisplayName` returns false when signed out | Added 2027-01-01, passes | PASS |

Result: **12 / 12 passed**.

## Not yet tested: cloud sync against a real Supabase project

Sign-in, upload (`player_saves`) and download were **not** run against a live Supabase project: this environment has no
Supabase credentials. The pure conflict rule (`chooseNewest`) and the "off without config" path are covered by W9.
To verify on a real project: run `supabase/schema.sql`, enable the Email provider, set `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY`, create two accounts, and check that each account sees only its own save and that the
newer save wins after a change on a second device.

## Additional browser checks after fixes

| # | Test | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| G15 | Walk right, reload page, Continue | Position saved on page leave and restored | 5→11.7, restored at 11.7 | PASS |
| G16 | English café panel text | No missing `cafe.day` key, "Day" shown, single Inventory heading | Same | PASS |

## Build checks

| # | Check | Result |
| --- | --- | --- |
| C1 | `cd web && npx vite build` | PASS — built in ~2 s, JS bundle ≈559 kB (≈150 kB gzip) after the sync module |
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
| Sign-out showed a false "sync failed" toast | A queued cloud push (2 s debounce) ran after the session ended | `game.cancelSyncSoon()` clears the timer on sign-out; the timer callback also stops when no session is active; the toast shows only for a real failure | Fixed in `094d165` / `8c763c6`, CI green; not run in a browser (needs Supabase credentials) |

## Not tested / not possible here

| Item | Reason |
| --- | --- |
| Unreal Editor compile, PIE, asset import | No Unreal Engine in the environment |
| Android / iOS packages, touch on a physical device, FPS measurements | No engine, no Android SDK, no macOS/Xcode, no device |
| WebGPU / WASM browser build | Requires Unreal Engine web target; web MVP uses WebGL |
| Supabase RLS and RPC against a live project | No Supabase credentials available |
| Sign-in and cloud save sync against a live Supabase project | No Supabase credentials available |
| Sign-out timer fix in a browser | Needs a signed-in Supabase session; code check and CI only |
| LLM provider path with a real key | No key configured; covered by mocked unit tests only |
| Audio output | Headless browser; sound code paths run without error |
| Long-session performance / memory on mobile hardware | Needs physical devices |
