# HABIB AI — Supabase setup

1. Create a Supabase project (Region near your players).
2. Open **SQL Editor** and run [`schema.sql`](schema.sql).
3. In **Authentication → Providers**, enable Email (and Anonymous sign-in only if you accept guest accounts).
4. Copy the project URL and the **anon** key into the game client config (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).
   Never put the **service_role** key in the client or in git.
5. For server-side progress sync, deploy the Edge Function in `functions/sync-progress`:
   `supabase functions deploy sync-progress` and set the `SUPABASE_SERVICE_ROLE_KEY` secret in the Supabase dashboard.

## Security model

| Data | Client access | Server access |
| --- | --- | --- |
| Profile, settings, inventory | read/write own rows (RLS) | service role |
| `player_progress`, `player_saves` | `player_progress`: read own row only. `player_saves`: read/write own row (cloud save) | service role |
| `player_currency` | read own row only | RPC `claim_mission_reward` or service role |
| `mission_progress`, `learning_progress`, `achievements`, `cafe_*` | read own rows only | RPC / Edge Function |
| `missions` catalogue | read all | service role |
| `ai_conversations` | read own rows | Edge Function |

RLS is enabled on every table. A client cannot grant itself coins, mission rewards or café sales.

## Offline-first strategy (current MVP)

The MVP saves to `localStorage` (key `habib-ai-save-v1`) so all core gameplay works with no network.

**Optional cloud sync (web MVP):** when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set, Settings shows an
Account section. The player can create an account or sign in with email and password. The client then:

- keeps `localStorage` as the primary save and pushes the whole snapshot to `player_saves` about 2 seconds after
  each save (and when the page closes),
- on sign-in or "Sync now", pulls the cloud snapshot and keeps the copy with the newer `updatedAt` timestamp
  (ties keep the device save),
- shows the sync status in Settings, and a toast when sync fails.

The client code is in `web/src/sync.js`. It uses plain `fetch` against the Supabase REST API, with no extra dependency.
The cloud snapshot is a mirror of the device save owned by the player. Server-authoritative rewards remain the job
of the RPC and Edge Function, not of this mirror.

## Status

Schema (including `player_saves`) and RPC are written but **not executed** against a live Supabase project yet, and the
sign-in and sync flow has not been run against a real project: this environment has no Supabase credentials.
Run `schema.sql`, enable the Email provider, and test with two users (each must see only their own save) before you
rely on sync.
