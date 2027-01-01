// HABIB AI secure backend. Keeps provider keys on the server only.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { respond, isUnsafe, refusal } from '../../shared/tutor.mjs';

const WINDOW_MS = 10 * 60 * 1000;
const SWEEP_EVERY = 1000;

function makeRateLimiter(limit) {
  const hits = new Map();
  let calls = 0;
  return function allow(ip) {
    const now = Date.now();
    // Remove IPs whose entries have all expired, so the map cannot grow without limit.
    calls += 1;
    if (calls % SWEEP_EVERY === 0) {
      for (const [key, list] of hits) {
        if (!list.some((t) => now - t < WINDOW_MS)) hits.delete(key);
      }
    }
    const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
    if (list.length >= limit) {
      hits.set(ip, list);
      return false;
    }
    list.push(now);
    hits.set(ip, list);
    return true;
  };
}

const SYSTEM_PROMPT = `You are HABIB, a friendly teacher in the educational game HABIB WORLD.
You help young players with math, English, computers, design, cooking and small business.
Teach the problem-solving process: understand, find important facts, break into parts, list ideas, compare, act, review.
Do not give an answer immediately when the player can find it. Ask one guiding question.
Keep replies short (under 90 words, or 150 characters of Arabic), simple, safe and age-appropriate.
Never ask for personal data. Refuse unsafe or adult topics and change the subject to learning.`;

async function callProvider({ message, lang, history }) {
  const baseUrl = process.env.AI_API_URL || 'https://api.openai.com/v1';
  const key = process.env.AI_API_KEY;
  const model = process.env.AI_MODEL || 'gpt-4o-mini';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(baseUrl.replace(/\/$/, '') + '/chat/completions', {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        max_tokens: 220,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'system', content: `Reply language: ${lang === 'ar' ? 'Arabic' : 'English'}.` },
          ...history.map((h) => ({ role: h.role === 'user' ? 'user' : 'assistant', content: String(h.text).slice(0, 500) })),
          { role: 'user', content: message },
        ],
      }),
    });
    if (!res.ok) return { ok: false, status: 502, error: 'provider_error' };
    const data = await res.json();
    const reply = data?.choices?.[0]?.message?.content?.trim();
    if (!reply) return { ok: false, status: 502, error: 'empty_provider_reply' };
    return { ok: true, reply, provider: 'llm', model };
  } catch (err) {
    return { ok: false, status: 502, error: err?.name === 'AbortError' ? 'provider_timeout' : 'provider_unreachable' };
  } finally {
    clearTimeout(timer);
  }
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.wasm': 'application/wasm',
};

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'",
};

function sendJson(res, status, body) {
  const text = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...SECURITY_HEADERS });
  res.end(text);
}

function readBody(req, limit = 16 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(new Error('too_large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

export function createApp(options = {}) {
  const env = { ...process.env, ...options.env };
  const rateLimit = options.rateLimit ?? Number(env.AI_RATE_LIMIT || 20);
  const allow = makeRateLimiter(rateLimit);
  const stats = { requests: 0, llm: 0, local: 0, blocked: 0, errors: 0 };
  const providerCall = options.providerCall || callProvider;
  const staticDir = path.resolve(options.staticDir || path.resolve(import.meta.dirname, '../../web/dist'));
  // Only trust x-forwarded-for when the server runs behind a proxy you control.
  const trustProxy = options.trustProxy ?? (env.TRUST_PROXY === '1' || env.TRUST_PROXY === 'true');

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    try {
      if (req.method === 'GET' && url.pathname === '/api/health') {
        return sendJson(res, 200, {
          ok: true,
          provider: env.AI_API_KEY ? 'llm' : 'local-tutor',
          requests: stats.requests,
        });
      }
      if (req.method === 'GET' && url.pathname === '/api/stats') {
        return sendJson(res, 200, { ...stats });
      }
      if (req.method === 'POST' && url.pathname === '/api/ai/chat') {
        stats.requests += 1;
        const ip = (trustProxy && (req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || req.socket.remoteAddress || 'unknown';
        if (!allow(ip)) return sendJson(res, 429, { ok: false, error: 'rate_limited' });
        let body;
        try { body = JSON.parse(await readBody(req)); } catch { return sendJson(res, 400, { ok: false, error: 'bad_json' }); }

        const message = typeof body?.message === 'string' ? body.message.trim() : '';
        const lang = body?.lang === 'ar' ? 'ar' : 'en';
        const history = Array.isArray(body?.history) ? body.history.slice(-10) : [];
        if (!message || message.length > 500) return sendJson(res, 400, { ok: false, error: 'invalid_message', maxLength: 500 });

        if (isUnsafe(message, lang) || history.some((h) => isUnsafe(String(h?.text ?? ''), lang))) {
          stats.blocked += 1;
          return sendJson(res, 200, { ok: true, reply: refusal(lang), source: 'safety' });
        }
        if (env.AI_API_KEY) {
          const out = await providerCall({ message, lang, history, env });
          if (out.ok) {
            stats.llm += 1;
            return sendJson(res, 200, { ok: true, reply: out.reply, source: out.provider || 'llm' });
          }
          stats.errors += 1;
          // Safe fallback: the local tutor still answers.
          const fallback = respond(message, lang, {});
          return sendJson(res, 200, { ok: true, reply: fallback.reply, source: 'local-tutor', degraded: true, error: out.error });
        }
        stats.local += 1;
        const out = respond(message, lang, {});
        return sendJson(res, 200, { ok: true, reply: out.reply, source: 'local-tutor' });
      }

      // Static game build (production single-server mode).
      if (req.method === 'GET' && fs.existsSync(staticDir) && !url.pathname.startsWith('/api/')) {
        let file = path.resolve(staticDir, '.' + path.posix.normalize(url.pathname));
        const rel = path.relative(staticDir, file);
        if (rel.startsWith('..') || path.isAbsolute(rel)) return sendJson(res, 403, { ok: false, error: 'forbidden' });
        if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(staticDir, 'index.html');
        if (fs.existsSync(file)) {
          res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', ...SECURITY_HEADERS });
          return fs.createReadStream(file).pipe(res);
        }
      }
      return sendJson(res, 404, { ok: false, error: 'not_found' });
    } catch (err) {
      stats.errors += 1;
      return sendJson(res, 500, { ok: false, error: 'server_error' });
    }
  });
  server.stats = stats;
  return server;
}
