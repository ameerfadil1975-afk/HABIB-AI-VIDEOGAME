import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/game/state.js';
import { generateQuestions, LABS, REWARDS } from '../src/game/academy.js';
import * as C from '../src/game/cafe.js';
import { chooseNewest, isConfigured } from '../src/sync.js';

test('every lab generates 3 valid bilingual questions', () => {
  for (const lab of LABS) {
    const qs = generateQuestions(lab.id, 3);
    assert.equal(qs.length, 3, lab.id);
    for (const q of qs) {
      for (const lang of ['en', 'ar']) {
        assert.ok(q[lang].prompt.length > 0);
        assert.equal(q[lang].choices.length, 4);
        assert.ok(q[lang].answer >= 0 && q[lang].answer < 4);
        assert.ok(q[lang].hint.length > 0);
      }
    }
  }
});

test('level curve and xp overflow', () => {
  const s = S.defaultState();
  const ev = S.makeEvents();
  let leveled = false;
  ev.onLevel(() => { leveled = true; });
  S.addXp(s, 70, ev);
  assert.equal(s.level, 2);
  assert.equal(s.xp, 10); // 70 - 60
  assert.equal(leveled, true);
  assert.equal(S.xpForLevel(2), 100);
});

test('missions award once and only when the goal is met', () => {
  const s = S.defaultState();
  const done = [];
  const ev = S.makeEvents();
  ev.onMission((m) => done.push(m.name));
  S.checkProgress(s, ev);
  assert.equal(s.missionsDone.length, 0);
  s.labs.math = 1;
  s.stats.challenges = 1; // set by the assessment pass handler
  S.checkProgress(s, ev);
  assert.ok(s.missionsDone.includes('m_math'));
  assert.equal(s.coins, 30 + 15);
  S.checkProgress(s, ev);
  assert.equal(s.missionsDone.filter((m) => m === 'm_math').length, 1);
  assert.equal(s.coins, 45);
  assert.ok(s.achievements.includes('ach_math'));
  assert.ok(s.achievements.includes('ach_first'));
});

test('café orders, wrong steps, serving and restock', () => {
  const s = S.defaultState();
  assert.equal(C.newOrder(s).error, 'closed');
  s.cafe.open = true;
  const order = C.newOrder(s);
  assert.ok(order && order.steps.length >= 2);
  const [first, second] = order.steps;

  // Wrong ingredient first: no inventory change, satisfaction drops by 2.
  const wrong = order.steps[1] === first ? order.steps[0] : order.steps[1];
  const satBefore = s.cafe.satisfaction;
  assert.equal(C.tapIngredient(s, order, wrong).reason, 'wrongStep');
  assert.equal(s.cafe.satisfaction, satBefore - 2);
  assert.equal(order.done, 0);

  // Serving before completion fails.
  assert.equal(C.serveOrder(s, order).reason, 'notDone');

  const invBefore = { ...s.cafe.inventory };
  for (const step of order.steps) assert.equal(C.tapIngredient(s, order, step).ok, true);
  assert.equal(order.done, order.steps.length);
  for (const step of order.steps) assert.equal(s.cafe.inventory[step], invBefore[step] - 1);

  const coinsBefore = s.coins;
  const price = s.cafe.prices[order.product];
  const res = C.serveOrder(s, order);
  assert.equal(res.ok, true);
  assert.equal(s.cafe.sales, price + res.tip);
  assert.equal(s.cafe.served, 1);
  assert.equal(s.coins, coinsBefore + price + res.tip);
  assert.equal(s.stats.orders, 1);

  // Price limits and restock cost.
  assert.equal(C.setPrice(s, 'bun', 99), 20);
  assert.equal(C.setPrice(s, 'bun', 0), 1);
  const c0 = s.coins;
  assert.equal(C.restock(s, 'dough').ok, true);
  assert.equal(s.coins, c0 - 5);
  assert.equal(s.cafe.expenses, 5);
  assert.equal(C.dashboard(s).profit, s.cafe.sales - 5);
});

test('café blocks preparation when an ingredient is out of stock', () => {
  const s = S.defaultState();
  s.cafe.open = true;
  s.cafe.inventory.sugar = 0;
  s.cafe.inventory = { ...s.cafe.inventory, sugar: 0 };
  const order = { product: 'milktea', customer: { en: 'A', ar: 'أ' }, steps: ['tea', 'milk', 'sugar'], done: 0, price: 4 };
  assert.equal(C.tapIngredient(s, order, 'tea').ok, true);
  assert.equal(C.tapIngredient(s, order, 'milk').ok, true);
  const res = C.tapIngredient(s, order, 'sugar');
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'needIngredient');
  assert.equal(order.done, 2);
});

test('café expansion needs 60 coins and works once', () => {
  const s = S.defaultState();
  s.coins = 10;
  assert.equal(C.expandCafe(s).reason, 'noCoins');
  s.coins = 70;
  assert.equal(C.expandCafe(s).ok, true);
  assert.equal(s.coins, 10);
  assert.equal(s.cafe.level, 2);
  assert.equal(C.expandCafe(s).reason, 'max');
});

test('café pays the order price even if the price changes before serving', () => {
  const s = S.defaultState();
  s.cafe.open = true;
  s.cafe.prices.bun = 5;
  const order = { product: 'bun', customer: { en: 'A', ar: 'أ' }, steps: ['bun', 'coffee'], done: 2, price: 5 };
  C.setPrice(s, 'bun', 12);
  const coinsBefore = s.coins;
  const res = C.serveOrder(s, order);
  assert.equal(res.ok, true);
  assert.equal(res.revenue, 6); // 5 from the order + 1 tip
  assert.equal(s.coins, coinsBefore + 6);
});

test('café rejects unknown products and ingredients', () => {
  const s = S.defaultState();
  assert.equal(C.setPrice(s, 'foo', 5), null);
  assert.equal(s.cafe.prices.foo, undefined);
  assert.equal(C.restock(s, 'foo').reason, 'unknownItem');
  assert.equal(s.cafe.inventory.foo, undefined);
  assert.equal(s.coins, 30);
});

test('cloud sync picks the newer save and is off without config', () => {
  assert.equal(chooseNewest({ updatedAt: 100 }, null), 'local');
  assert.equal(chooseNewest(null, { updatedAt: 100 }), 'remote');
  assert.equal(chooseNewest({ updatedAt: 200 }, { updatedAt: 100 }), 'local');
  assert.equal(chooseNewest({ updatedAt: 100 }, { updatedAt: 200 }), 'remote');
  assert.equal(chooseNewest({ updatedAt: 100 }, { updatedAt: 100 }), 'local');
  assert.equal(isConfigured, false); // no VITE_SUPABASE_* values in the test environment
});

test('sync queue is empty without a session', async () => {
  const Sync = await import('../src/sync.js');
  assert.equal(Sync.hasPending(), false);
  assert.equal(await Sync.retryPending(), false);
});

test('sync auth helpers require configuration', async () => {
  const Sync = await import('../src/sync.js');
  await assert.rejects(() => Sync.resetPassword('a@b.com'), /sync_not_configured/);
  await assert.rejects(() => Sync.resendConfirmation('a@b.com'), /sync_not_configured/);
  assert.equal(await Sync.updateDisplayName('name'), false);
});

test('a save records the time it was written', () => {
  const s = S.defaultState();
  assert.equal(s.updatedAt, 0);
  s.updatedAt = -1;
  S.saveState(s);
  assert.ok(s.updatedAt > 1000000000000); // a real millisecond timestamp
});
