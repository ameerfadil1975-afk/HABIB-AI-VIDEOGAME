// Optional Supabase sign-in and cloud save sync.
// Uses plain fetch against the Supabase REST API, so the game needs no extra dependency.
// localStorage stays the primary store. The cloud copy is a mirror, used only when the
// player signs in; with no configuration or no network the game works exactly as before.

const env = import.meta.env || {};
const URL_BASE = String(env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
const ANON_KEY = String(env.VITE_SUPABASE_ANON_KEY || '');
export const isConfigured = Boolean(URL_BASE && ANON_KEY);

const SESSION_KEY = 'habib-ai-session-v1';
const TABLE = 'player_saves';
const PENDING_KEY = 'habib-ai-pending-sync-v1';

let session = null;
let status = isConfigured ? 'signed-out' : 'off';
let lastSyncAt = 0;
let lastError = '';
let listeners = [];

const retryTimer = null;
let retryDelay = 5000;
const MAX_RETRY_DELAY = 60000;

export function chooseNewest(local, remote) {
  if (!remote) return 'local';
  if (!local) return 'remote';
  const lt = Number(local.updatedAt || 0);
  const rt = Number(remote.updatedAt || 0);
  return rt > lt ? 'remote' : 'local';
}

export function getStatus() { return status; }
export function getLastSyncAt() { return lastSyncAt; }
export function getLastError() { return lastError; }
export function isSignedIn() { return Boolean(session && session.access_token && session.user && session.user.id); }
export function getUser() {
  return session && session.user ? { id: session.user.id, email: session.user.email || '' } : null;
}
export function hasPending() {
  try { return Boolean(localStorage.getItem(PENDING_KEY)); } catch { return false; }
}

export function onChange(fn) {
  listeners.push(fn);
  return () => { listeners = listeners.filter((l) => l !== fn); };
}

function setStatus(next, error = '') {
  status = next;
  lastError = error;
  for (const fn of listeners) { try { fn(status); } catch { /* listener errors must not break sync */ } }
}

function readSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch { return null; }
}
function writeSession(value) {
  try {
    if (value) localStorage.setItem(SESSION_KEY, JSON.stringify(value));
    else localStorage.removeItem(SESSION_KEY);
  } catch { /* storage may be disabled; the session then lasts for this page only */ }
}
function readPending() {
  try { const raw = localStorage.getItem(PENDING_KEY); return raw ? JSON.parse(raw) : null; } catch { return null; }
}
function writePending(value) {
  try {
    if (value) localStorage.setItem(PENDING_KEY, JSON.stringify(value));
    else localStorage.removeItem(PENDING_KEY);
  } catch { /* storage may be disabled */ }
}

export function restore() {
  if (!isConfigured) { setStatus('off'); return null; }
  session = readSession();
  setStatus(session && session.access_token ? 'signed-in' : 'signed-out');
  return session;
}

async function authFetch(path, init = {}) {
  const res = await fetch(`${URL_BASE}/auth/v1/${path}`, {
    ...init,
    headers: { apikey: ANON_KEY, 'Content-Type': 'application/json', ...(init.headers || {}) },
  });
  let data = null;
  try { data = await res.json(); } catch { /* some errors have no body */ }
  if (!res.ok) throw new Error((data && (data.msg || data.error_description || data.error)) || `auth_${res.status}`);
  return data;
}

function adopt(data) {
  session = {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: data.expires_at || 0,
    user: data.user || null,
  };
  writeSession(session);
}

async function refreshIfNeeded() {
  if (!session || !session.refresh_token) return;
  const expiresMs = Number(session.expires_at || 0) * 1000;
  if (!expiresMs || Date.now() < expiresMs - 30000) return;
  const data = await authFetch('token?grant_type=refresh_token', {
    method: 'POST',
    body: JSON.stringify({ refresh_token: session.refresh_token }),
  });
  adopt(data);
}

async function restFetch(path, init = {}, retried = false) {
  await refreshIfNeeded();
  const res = await fetch(`${URL_BASE}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: ANON_KEY,
      Authorization: `Bearer ${session.access_token}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
  if (res.status === 401 && !retried && session && session.refresh_token) {
    session.expires_at = 0;
    return restFetch(path, init, true);
  }
  let data = null;
  const text = await res.text();
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }
  if (!res.ok) throw new Error((data && (data.message || data.msg || data.error)) || `rest_${res.status}`);
  return data;
}

export async function signIn(email, password) {
  if (!isConfigured) throw new Error('sync_not_configured');
  const data = await authFetch('token?grant_type=password', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  adopt(data);
  setStatus('signed-in');
  return getUser();
}

export async function signUp(email, password) {
  if (!isConfigured) throw new Error('sync_not_configured');
  const data = await authFetch('signup', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  if (data && data.access_token) {
    adopt(data);
    setStatus('signed-in');
    return { confirm: false };
  }
  return { confirm: true };
}

export async function signOut() {
  if (session && session.access_token) {
    try { await authFetch('logout', { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}` } }); } catch { /* local sign-out still works offline */ }
  }
  session = null;
  writeSession(null);
  clearRetryTimer();
  writePending(null);
  setStatus(isConfigured ? 'signed-out' : 'off');
}

export async function resetPassword(email) {
  if (!isConfigured) throw new Error('sync_not_configured');
  await authFetch('recover', { method: 'POST', body: JSON.stringify({ email }) });
  return true;
}

export async function resendConfirmation(email) {
  if (!isConfigured) throw new Error('sync_not_configured');
  await authFetch('resend', { method: 'POST', body: JSON.stringify({ type: 'signup', email }) });
  return true;
}

export async function pull() {
  if (!isSignedIn()) return null;
  try {
    const rows = await restFetch(`${TABLE}?user_id=eq.${encodeURIComponent(session.user.id)}&select=data`);
    if (!Array.isArray(rows) || !rows.length) return null;
    return rows[0].data || null;
  } catch (err) {
    const msg = friendlyError(err);
    setStatus('error', msg);
    throw err;
  }
}

function friendlyError(err) {
  const raw = String((err && err.message) || err);
  if (err instanceof TypeError) return 'Network error. Your progress is saved on this device.';
  if (/rest_5\d\d/.test(raw)) return 'The server is not reachable right now. Try again later.';
  if (/paused/i.test(raw)) return 'The cloud project is paused. Resume it in Supabase, then try again.';
  return raw;
}

export async function push(state) {
  const result = await doPush(state);
  if (result.ok) {
    writePending(null);
    clearRetryTimer();
    retryDelay = 5000;
  } else if (result.reason === 'failed' || result.reason === 'network') {
    writePending(state);
    scheduleRetry();
  }
  return result;
}

async function doPush(state) {
  if (!isSignedIn()) return { ok: false, reason: 'signed-out' };
  if (!state) return { ok: false, reason: 'no-save' };
  setStatus('syncing');
  try {
    await restFetch(`${TABLE}?on_conflict=user_id`, {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ user_id: session.user.id, data: state, updated_at: new Date().toISOString() }),
    });
    lastSyncAt = Date.now();
    setStatus('synced');
    return { ok: true };
  } catch (err) {
    const network = err instanceof TypeError;
    const msg = friendlyError(err);
    setStatus('error', msg);
    return { ok: false, reason: network ? 'network' : 'failed' };
  }
}

export async function retryPending() {
  if (!isSignedIn()) { writePending(null); clearRetryTimer(); return false; }
  const pending = readPending();
  if (!pending) return false;
  const result = await doPush(pending);
  if (result.ok) {
    writePending(null);
    clearRetryTimer();
    retryDelay = 5000;
    return true;
  }
  scheduleRetry();
  return false;
}

function scheduleRetry() {
  if (retryTimer) return;
  retryTimer = setTimeout(async () => {
    retryTimer = null;
    await retryPending();
  }, retryDelay);
  retryDelay = Math.min(retryDelay * 2, MAX_RETRY_DELAY);
}

function clearRetryTimer() {
  if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
  retryDelay = 5000;
}

export async function claimMissionReward(missionId) {
  if (!isSignedIn() || !isConfigured) return { claimed: false, reward: null, reason: 'signed-out' };
  const id = String(missionId || '').trim();
  if (!id) return { claimed: false, reward: null, reason: 'missing_id' };
  try { await refreshIfNeeded(); } catch { /* try anyway */ }
  try {
    const res = await fetch(`${URL_BASE}/functions/v1/sync-progress`, {
      method: 'POST',
      headers: {
        apikey: ANON_KEY,
        Authorization: `Bearer ${session.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ mission_id: id }),
    });
    let data = null;
    try { data = await res.json(); } catch { /* no body */ }
    if (res.ok) {
      return { claimed: true, reward: (data && data.reward) || null, reason: 'ok' };
    }
    const msg = String((data && (data.error || data.message)) || '');
    if (/already_claimed/i.test(msg)) return { claimed: false, reward: null, reason: 'already_claimed' };
    return { claimed: false, reward: null, reason: 'rejected' };
  } catch {
    return { claimed: false, reward: null, reason: 'network' };
  }
}

export async function updateDisplayName(name) {
  if (!isSignedIn()) return false;
  const trimmed = String(name || '').trim().slice(0, 24);
  await restFetch(`profiles?id=eq.${encodeURIComponent(session.user.id)}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ display_name: trimmed || null, updated_at: new Date().toISOString() }),
  });
  return true;
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => { retryPending(); });
}
