// Supabase Edge Function: server-authoritative mission reward claim.
// The client may not grant itself coins, XP or levels. It calls this function
// with the user's JWT and a mission id; the function checks the mission state
// and pays the reward through the claim_mission_reward RPC (service role only).
//
// Deploy with: supabase functions deploy sync-progress
// Set secrets in the Supabase dashboard: SUPABASE_URL, SUPABASE_ANON_KEY,
// SUPABASE_SERVICE_ROLE_KEY.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response('method not allowed', { status: 405 });
  }

  const authHeader = req.headers.get('Authorization') ?? '';
  if (!authHeader.startsWith('Bearer ')) {
    return json({ error: 'missing_authorization' }, 401);
  }

  // Verify the caller with the anon client + their JWT.
  const userClient = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser();
  if (userError || !userData?.user) {
    return json({ error: 'unauthorized' }, 401);
  }

  let missionId = '';
  try {
    const body = await req.json();
    missionId = String(body?.mission_id ?? '').trim();
  } catch {
    return json({ error: 'invalid_body' }, 400);
  }
  if (!missionId) {
    return json({ error: 'missing_mission_id' }, 400);
  }

  // Pay the reward with the service role, so RLS cannot block the write.
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
  const { data, error } = await admin.rpc('claim_mission_reward', {
    p_mission_id: missionId,
  });

  if (error) {
    return json({ error: error.message }, 400);
  }

  const row = Array.isArray(data) ? data[0] : data;
  return json({ ok: true, reward: row ?? null }, 200);
});

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
