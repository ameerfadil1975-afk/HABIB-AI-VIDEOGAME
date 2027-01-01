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
| Profile, settings, inventory, progress, position | read/write own rows (RLS) | service role |
| `player_currency` | read own row only | RPC `claim_mission_reward` or service role |
| `mission_progress`, `learning_progress`, `achievements`, `cafe_*` | read own rows only | RPC / Edge Function |
| `missions` catalogue | read all | service role |
| `ai_conversations` | read own rows | Edge Function |

RLS is enabled on every table. A client cannot grant itself coins, mission rewards or café sales.

## Offline-first strategy (current MVP)

The MVP saves to `localStorage` (key `habib-ai-save-v1`) so all core gameplay works with no network.
When authentication is added, the client will push the local snapshot to `sync-progress` on connect and pull the
server snapshot on start; conflicts resolve in favour of the server for currency and rewards, and the client for position.

## Status

Schema and RPC are written but **not executed** against a live Supabase project yet: this environment has no Supabase
credentials. Run `schema.sql` and test the RLS policies with two users before enabling sync in the client.
