// HABIB AI client. The game never holds an API key: it calls the secure backend,
// and falls back to the built-in local tutor when the backend is offline.
import { respond } from '../../../shared/tutor.mjs';

export async function askHabib(message, lang, history, context = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, lang, history: history.slice(-8) }),
      signal: controller.signal,
    });
    if (res.ok) {
      const data = await res.json();
      if (data.ok && data.reply) return { reply: data.reply, source: data.source || 'server', degraded: !!data.degraded };
    }
  } catch { /* offline: use the local tutor */ } finally {
    clearTimeout(timer);
  }
  const out = respond(message, lang, context);
  return { reply: out.reply, source: 'offline-tutor', degraded: true };
}
