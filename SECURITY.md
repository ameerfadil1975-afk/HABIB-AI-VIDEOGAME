# Security Policy

## Supported versions

| Version | Supported |
| --- | --- |
| 0.1.x (MVP) | Yes |

## Reporting a vulnerability

Do not open a public issue for a security problem. Report it privately to the maintainers
with: affected component, steps to reproduce, and the impact you expect. You will get an answer
within 3 working days.

## Security rules for this project

1. **No secrets in the client.** The game calls `/api/ai/chat` on the backend. Provider keys
   (`AI_API_KEY`, `AI_API_URL`, `AI_MODEL`) exist only in the backend environment.
2. **No secrets in git.** `.env` and `.env.*` are ignored. Only `.env.example` is committed.
3. **Server-side authority.** Virtual coins, mission rewards and café transactions must be
   validated on the server. In Supabase, `player_currency` and reward tables are read-only for
   clients through RLS; rewards go through `claim_mission_reward()` or the service role.
4. **Input validation.** The backend limits message length to 500 characters, accepts at most 10
   history items, validates the language, and rate limits each caller (default 20 requests / 10 min).
5. **Child safety.** Unsafe requests are refused before they reach any AI provider. The system
   prompt tells the model to be brief, age-appropriate and never ask for personal data.
6. **Error handling.** Provider errors never expose keys or raw provider responses. The game falls
   back to the built-in tutor when the backend is offline.
7. **Privacy.** Do not log player messages with identifiers. If analytics are added later, they
   must be optional and must follow child-privacy rules (for example COPPA, GDPR-K).

## Known gaps (MVP)

- No authentication in the web MVP client yet; the Supabase schema is prepared but sync is not enabled.
- Content filtering is a small pattern list plus a system prompt. Add a provider moderation API before
  public release to children.
