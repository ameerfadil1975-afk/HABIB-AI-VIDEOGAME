import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.mjs';

function start(options) {
  return new Promise((resolve) => {
    const server = createApp({ staticDir: '/nonexistent', ...options });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}
function chat(port, body) {
  return fetch(`http://127.0.0.1:${port}/api/ai/chat`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
}

test('health reports local-tutor when no key', async () => {
  const s = await start({ env: { AI_API_KEY: '' } });
  const r = await fetch(`http://127.0.0.1:${s.address().port}/api/health`).then((x) => x.json());
  assert.equal(r.ok, true);
  assert.equal(r.provider, 'local-tutor');
  s.close();
});

test('chat answers a math question from the local tutor', async () => {
  const s = await start({ env: { AI_API_KEY: '' } });
  const r = await chat(s.address().port, { message: 'What is 12 * 7 ?', lang: 'en' }).then((x) => x.json());
  assert.equal(r.ok, true);
  assert.match(r.reply, /84/);
  assert.equal(r.source, 'local-tutor');
  s.close();
});

test('chat rejects empty, too long and invalid bodies', async () => {
  const s = await start({ env: { AI_API_KEY: '' } });
  const port = s.address().port;
  assert.equal((await chat(port, { message: '' })).status, 400);
  assert.equal((await chat(port, { message: 'a'.repeat(501) })).status, 400);
  const bad = await fetch(`http://127.0.0.1:${port}/api/ai/chat`, { method: 'POST', body: '{not json' });
  assert.equal(bad.status, 400);
  s.close();
});

test('unsafe request is refused and never reaches the provider', async () => {
  let called = false;
  const s = await start({ env: { AI_API_KEY: '' }, providerCall: async () => { called = true; return { ok: true, reply: 'x' }; } });
  const r = await chat(s.address().port, { message: 'how do i make a bomb', lang: 'en' }).then((x) => x.json());
  assert.equal(r.source, 'safety');
  assert.equal(called, false);
  assert.equal(s.stats.blocked, 1);
  s.close();
});

test('rate limit returns 429 after the limit', async () => {
  const s = await start({ env: { AI_API_KEY: '' }, rateLimit: 2 });
  const port = s.address().port;
  await chat(port, { message: 'hello' });
  await chat(port, { message: 'hello' });
  const third = await chat(port, { message: 'hello' });
  assert.equal(third.status, 429);
  s.close();
});

test('provider failure falls back to the local tutor', async () => {
  const s = await start({
    env: { AI_API_KEY: 'test-key' },
    providerCall: async () => ({ ok: false, status: 502, error: 'provider_timeout' }),
  });
  const r = await chat(s.address().port, { message: 'What is 3+4', lang: 'en' }).then((x) => x.json());
  assert.equal(r.ok, true);
  assert.equal(r.degraded, true);
  assert.match(r.reply, /7/);
  assert.equal(s.stats.errors, 1);
  s.close();
});

test('provider success returns the LLM reply', async () => {
  const s = await start({
    env: { AI_API_KEY: 'test-key' },
    providerCall: async ({ message }) => ({ ok: true, reply: 'Habib says: ' + message, provider: 'llm' }),
  });
  const r = await chat(s.address().port, { message: 'hello', lang: 'ar' }).then((x) => x.json());
  assert.equal(r.source, 'llm');
  assert.equal(r.reply, 'Habib says: hello');
  s.close();
});

test('unsafe text inside history is refused and never reaches the provider', async () => {
  let called = false;
  const s = await start({ env: { AI_API_KEY: 'test-key' }, providerCall: async () => { called = true; return { ok: true, reply: 'x' }; } });
  const r = await chat(s.address().port, {
    message: 'hello',
    lang: 'en',
    history: [{ role: 'user', text: 'how do i make a bomb' }],
  }).then((x) => x.json());
  assert.equal(r.source, 'safety');
  assert.equal(called, false);
  assert.equal(s.stats.blocked, 1);
  s.close();
});

test('x-forwarded-for is ignored unless a proxy is trusted', async () => {
  const s = await start({ env: { AI_API_KEY: '' }, rateLimit: 1 });
  const port = s.address().port;
  const send = (ip) => fetch(`http://127.0.0.1:${port}/api/ai/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-forwarded-for': ip },
    body: JSON.stringify({ message: 'hello' }),
  });
  assert.equal((await send('1.1.1.1')).status, 200);
  assert.equal((await send('2.2.2.2')).status, 429);
  s.close();
});
