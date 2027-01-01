// All DOM UI: main menu, HUD, academy, café, HABIB AI chat, profile, achievements, settings.
import { t, getLang, applyDir } from './i18n.js';
import * as S from './game/state.js';
import { LABS, generateQuestions, REWARDS } from './game/academy.js';
import * as C from './game/cafe.js';
import { askHabib } from './game/ai.js';
import { sfx } from './game/sfx.js';
import * as Sync from './sync.js';

const $ = (id) => document.getElementById(id);

function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
    else if (k === 'disabled' || k === 'checked') { if (v) n.setAttribute(k, ''); }
    else n.setAttribute(k, v);
  }
  const add = (kid) => {
    if (kid == null || kid === false) return;
    if (Array.isArray(kid)) { kid.forEach(add); return; }
    n.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  };
  kids.forEach(add);
  return n;
}

export function initUI(game) {
  const ui = {};
  const menuEl = $('menu');
  const hudEl = $('hud');
  const panelWrap = $('panel-wrap');
  const panelEl = $('panel');
  const toastsEl = $('toasts');
  const promptEl = $('hud-prompt');
  const btnInteract = $('btn-interact');
  const minimap = $('minimap');
  let panelOnClose = null;

  // ---------- Toasts ----------
  ui.toast = (msg, kind = '') => {
    const node = el('div', { class: 'toast ' + kind, text: msg });
    toastsEl.append(node);
    setTimeout(() => node.remove(), 3600);
  };

  // ---------- HUD ----------
  ui.refreshHUD = () => {
    const s = game.state;
    if (!s) return;
    $('hud-level').textContent = `${t('hud.level')} ${s.level}`;
    const need = S.xpForLevel(s.level);
    $('hud-xpfill').style.width = Math.min(100, Math.round((s.xp / need) * 100)) + '%';
    $('hud-xptext').textContent = `${s.xp} / ${need} XP`;
    $('hud-coins').textContent = s.coins;
    $('hud-mission-label').textContent = t('hud.mission');
    const m = S.currentMission(s);
    const mEl = $('hud-mission');
    if (m) { mEl.textContent = S.missionLabel(m); mEl.title = S.missionDesc(m); }
    else { mEl.textContent = t('hud.noMission'); mEl.title = ''; }
    $('btn-ask-label').textContent = t('hud.askHabib');
    btnInteract.setAttribute('aria-label', t('hud.interact'));
  };

  ui.updatePrompt = (zone) => {
    if (zone) {
      promptEl.textContent = t('prompt.enter', { name: t('zone.' + zone.id) });
      promptEl.classList.remove('hidden');
      btnInteract.classList.remove('hidden');
    } else {
      promptEl.classList.add('hidden');
      btnInteract.classList.add('hidden');
    }
  };

  ui.updateMinimap = (x, z) => {
    const g = minimap.getContext('2d');
    const W = minimap.width;
    g.clearRect(0, 0, W, W);
    g.fillStyle = '#d9efd0'; g.fillRect(0, 0, W, W);
    const k = W / 96;
    const px = (wx) => W / 2 + wx * k;
    const pz = (wz) => W / 2 + wz * k;
    const cols = { academy: '#2f66f0', cafe: '#e0743f', ai: '#1f9fd8', home: '#9c4f64' };
    // plaza
    g.fillStyle = '#ecd9b0'; g.beginPath(); g.arc(px(0), pz(0), 11 * k, 0, Math.PI * 2); g.fill();
    for (const zn of game.worldZones) {
      g.fillStyle = cols[zn.kind] || '#555';
      g.beginPath(); g.arc(px(zn.x), pz(zn.z), 4.2 * k, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#d64545';
    g.beginPath(); g.arc(px(x), pz(z), 3.2 * k, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke();
  };

  // ---------- Panel plumbing ----------
  ui.openPanel = ({ title, sub, body, onClose = null }) => {
    panelEl.innerHTML = '';
    panelOnClose = onClose;
    const head = el('div', { class: 'panel-head' },
      el('div', {}, el('h2', { class: 'panel-title', text: title }), sub ? el('p', { class: 'panel-sub', text: sub }) : null),
      el('button', { class: 'panel-close', type: 'button', text: t('panel.close'), onclick: () => ui.closePanel() }),
    );
    panelEl.append(head, body);
    panelWrap.classList.remove('hidden');
    panelEl.scrollTop = 0;
    if (game.mode === 'playing') game.setMode('panel');
  };

  ui.closePanel = () => {
    if (panelWrap.classList.contains('hidden')) return;
    panelWrap.classList.add('hidden');
    panelEl.innerHTML = '';
    const cb = panelOnClose; panelOnClose = null;
    if (game.mode === 'panel') game.setMode('playing');
    if (cb) cb();
  };

  // ---------- Main menu ----------
  ui.openMenu = () => {
    const hasSave = !!S.loadState();
    applyDir();
    $('loading-text').textContent = t('app.loading');
    menuEl.innerHTML = '';
    const box = el('div', { class: 'menu-box' },
      el('div', { class: 'menu-logo', text: '🌟' }),
      el('h1', { text: 'HABIB AI' }),
      el('div', { class: 'tagline', text: t('app.tagline') }),
      el('button', { class: 'menu-btn primary', type: 'button', text: t('menu.start'), onclick: () => { sfx.click(); game.startNew(); } }),
      el('button', { class: 'menu-btn', type: 'button', text: t('menu.continue'), disabled: !hasSave, onclick: () => { sfx.click(); game.continueGame(); } }),
      el('div', { class: 'menu-row' },
        el('button', { class: 'menu-btn secondary', type: 'button', text: t('menu.profile'), onclick: () => { sfx.click(); ui.openProfile(); } }),
        el('button', { class: 'menu-btn secondary', type: 'button', text: t('menu.achievements'), onclick: () => { sfx.click(); ui.openAchievements(); } }),
      ),
      el('div', { class: 'menu-row' },
        el('button', { class: 'menu-btn secondary', type: 'button', text: t('menu.settings'), onclick: () => { sfx.click(); ui.openSettings(); } }),
        el('button', { class: 'menu-btn secondary', type: 'button', text: t('menu.language'), onclick: () => { sfx.click(); ui.toggleLanguage(); } }),
      ),
      el('button', { class: 'menu-btn secondary', type: 'button', text: t('menu.exit'), onclick: () => { sfx.click(); ui.toast(t('toast.exit')); } }),
      el('div', { class: 'menu-foot', text: 'HABIB WORLD MVP v0.1 · ' + t('cafe.virtualOnly') }),
    );
    menuEl.append(box);
    menuEl.classList.remove('hidden');
    hudEl.classList.add('hidden');
  };

  ui.hideMenu = () => {
    menuEl.classList.add('hidden');
    hudEl.classList.remove('hidden');
  };

  ui.toggleLanguage = () => {
    const next = getLang() === 'ar' ? 'en' : 'ar';
    game.setLanguage(next);
    if (game.state) { game.state.lang = next; game.save(); }
    if (!menuEl.classList.contains('hidden')) ui.openMenu();
    else if (game.mode === 'menu') ui.openMenu();
    ui.refreshHUD();
    ui.toast(next === 'ar' ? 'تم تغيير اللغة إلى العربية.' : 'Language set to English.');
  };

  // ---------- Academy ----------
  function academyBody() {
    const wrap = el('div', { class: 'grid-2' });
    for (const lab of LABS) {
      const done = game.state.labs[lab.id] >= 1;
      wrap.append(el('button', { class: 'lab-card', type: 'button', onclick: () => { sfx.click(); openLabIntro(lab); } },
        el('div', { class: 'lab-emoji', text: lab.emoji }),
        el('div', { class: 'grow' },
          el('div', { class: 'name', text: t(lab.nameKey) }),
          el('p', { class: 'panel-sub', text: t(lab.descKey) }),
        ),
        done ? el('span', { class: 'done-pill', text: '✓' }) : null,
      ));
    }
    return wrap;
  }
  function openAcademy() {
    ui.openPanel({ title: t('academy.title'), sub: t('academy.subtitle'), body: academyBody() });
  }
  ui.openAcademy = openAcademy;

  function openLabIntro(lab) {
    const body = el('div', {},
      el('div', { class: 'result-emoji', text: lab.emoji }),
      el('p', { class: 'panel-sub', style: 'font-size:14px', text: t(lab.descKey) }),
      el('div', { class: 'card', style: 'margin-top:10px' },
        el('h3', { text: t(lab.nameKey) }),
        el('p', { text: t('academy.reward', { xp: REWARDS.xp, coins: REWARDS.coins }) + ' · ' + t('academy.skill', { skill: t('skill.' + lab.id), value: game.state.skills[lab.id] }) }),
      ),
      el('div', { class: 'btn-row' },
        el('button', { class: 'btn gold', type: 'button', text: t('academy.start'), onclick: () => { sfx.click(); startLab(lab); } }),
        el('button', { class: 'btn ghost', type: 'button', text: t('academy.done'), onclick: () => { sfx.click(); openAcademy(); } }),
      ),
    );
    ui.openPanel({ title: t(lab.nameKey), sub: t('academy.title'), body });
  }

  let labState = null;

  function startLab(lab) {
    labState = { lab, questions: generateQuestions(lab.id, 3), idx: 0, correct: 0, locked: false };
    renderQuestion();
  }

  function renderQuestion() {
    const lang = getLang();
    const q = labState.questions[labState.idx][lang] || labState.questions[labState.idx].en;
    const total = labState.questions.length;
    const choices = [];
    const feedback = el('div');
    const nextWrap = el('div', { class: 'btn-row' });

    const choiceBtns = q.choices.map((choice, i) =>
      el('button', { class: 'q-choice', type: 'button', text: choice, onclick: () => pick(i) }));

    function pick(i) {
      if (labState.locked) return;
      labState.locked = true;
      const ok = i === q.answer;
      if (ok) { labState.correct += 1; sfx.correct(); } else { sfx.wrong(); }
      choiceBtns.forEach((b, bi) => {
        b.disabled = true;
        if (bi === q.answer) b.classList.add('correct');
        if (bi === i && !ok) b.classList.add('wrong');
      });
      feedback.append(el('div', { class: 'q-feedback ' + (ok ? 'ok' : 'bad') },
        (ok ? t('academy.correct') : t('academy.wrong')) + ' ' + t('academy.hint', { hint: q.hint })));
      nextWrap.append(el('button', { class: 'btn', type: 'button', text: t('academy.next'), onclick: () => {
        sfx.click();
        labState.idx += 1;
        if (labState.idx >= total) finishLab();
        else { labState.locked = false; renderQuestion(); }
      } }));
    }

    const body = el('div', {},
      el('div', { class: 'q-progress', text: t('academy.question', { i: labState.idx + 1, n: total }) }),
      el('div', { class: 'q-prompt', text: q.prompt }),
      el('div', { class: 'q-choices' }, choiceBtns),
      feedback, nextWrap,
    );
    ui.openPanel({ title: t(labState.lab.nameKey), sub: t('academy.title'), body });
  }

  function finishLab() {
    const lab = labState.lab;
    const passed = labState.correct >= REWARDS.need;
    const first = game.state.labs[lab.id] === 0;
    const body = el('div', { style: 'text-align:center' });
    body.append(el('div', { class: 'result-emoji', text: passed ? '🎉' : '💪' }));
    body.append(el('div', { class: 'result-big', text: t('academy.score', { score: labState.correct, n: labState.questions.length }) }));
    if (passed) {
      game.state.stats.challenges += 1;
      if (first) {
        game.state.labs[lab.id] = 1;
        game.state.skills[lab.id] += 1;
        S.addXp(game.state, REWARDS.xp, game.events);
        S.addCoins(game.state, REWARDS.coins);
      }
      game.progress();
      if (first) { sfx.reward(); game.cheer(); }
      body.append(el('p', { class: 'panel-sub', style: 'font-size:15px', text: t('academy.pass') }));
      body.append(el('div', { class: 'card', style: 'margin-top:10px' },
        el('p', { text: first ? t('academy.reward', { xp: REWARDS.xp, coins: REWARDS.coins }) : t('academy.noRewardAgain') })));
      body.append(el('div', { class: 'btn-row', style: 'justify-content:center' },
        el('button', { class: 'btn gold', type: 'button', text: t('academy.done'), onclick: () => { sfx.click(); openAcademy(); } }),
        el('button', { class: 'btn ghost', type: 'button', text: t('academy.retry'), onclick: () => { sfx.click(); startLab(lab); } }),
      ));
    } else {
      sfx.wrong();
      body.append(el('p', { class: 'panel-sub', style: 'font-size:15px', text: t('academy.fail', { need: REWARDS.need, n: labState.questions.length }) }));
      body.append(el('div', { class: 'btn-row', style: 'justify-content:center' },
        el('button', { class: 'btn gold', type: 'button', text: t('academy.retry'), onclick: () => { sfx.click(); startLab(lab); } }),
        el('button', { class: 'btn ghost', type: 'button', text: t('academy.done'), onclick: () => { sfx.click(); openAcademy(); } }),
      ));
    }
    ui.openPanel({ title: t(lab.nameKey), sub: t('academy.title'), body });
  }

  // ---------- Café ----------
  function renderCafe() {
    const s = game.state;
    const lang = getLang();
    const c = s.cafe;
    const after = (fn) => { fn(); game.progress(); };

    const head = el('div', { class: 'cafe-head' },
      el('span', { class: 'state-pill ' + (c.open ? 'open' : 'closed'), text: c.open ? t('cafe.openState') : t('cafe.closedState') }),
      el('button', { class: 'btn small ' + (c.open ? 'ghost' : 'green'), type: 'button', text: c.open ? t('cafe.close') : t('cafe.open'), onclick: () => {
        sfx.click(); after(() => { c.open = !c.open; }); renderCafe();
      } }),
    );

    // Order card
    const orderCard = el('div', { class: 'card' });
    if (!game.order) {
      orderCard.append(el('h3', { text: t('cafe.menuTitle') }));
      orderCard.append(el('p', { text: Object.keys(S.MENU_ITEMS).map((id) => `${C.PRODUCT_EMOJI[id]} ${C.productName(id, lang)} — ${c.prices[id]}`).join('  ·  ') }));
      orderCard.append(el('div', { class: 'btn-row' },
        el('button', { class: 'btn gold', type: 'button', text: t('cafe.takeOrder'), onclick: () => {
          if (!c.open) { ui.toast(t('cafe.closedWarn')); sfx.wrong(); return; }
          const o = C.newOrder(s);
          if (o.error) { ui.toast(t('cafe.closedWarn')); return; }
          sfx.click(); game.order = o; renderCafe();
        } }),
      ));
    } else {
      const o = game.order;
      const sn = o.customer[lang] || o.customer.en;
      orderCard.append(el('h3', { text: t('cafe.customer', { name: sn }) }));
      orderCard.append(el('p', { text: `${C.PRODUCT_EMOJI[o.product]} ${t('cafe.wants', { item: C.productName(o.product, lang) })} · ${t('cafe.price')}: ${c.prices[o.product]} 🪙` }));
      const steps = el('ul', { class: 'steps-list' });
      o.steps.forEach((ing, i) => {
        steps.append(el('li', { class: i < o.done ? 'done' : i === o.done ? 'next' : '', text: `${i + 1}. ${C.ingredientName(ing, lang)}` }));
      });
      orderCard.append(el('div', { class: 'section-title', text: t('cafe.steps') }), steps);
      orderCard.append(el('p', { class: 'tiny', style: 'margin:0 0 6px', text: t('cafe.ingredients') }),
        el('div', { class: 'tiny', text: t('cafe.prepared', { done: o.done, total: o.steps.length }) }));
      const grid = el('div', { class: 'ing-grid', style: 'margin-top:8px' });
      for (const id of Object.keys(C.INGREDIENT_NAMES)) {
        const count = c.inventory[id] || 0;
        grid.append(el('button', { class: 'ing-btn' + (count <= 0 ? ' unavailable' : ''), type: 'button', onclick: () => {
          const res = C.tapIngredient(s, game.order, id);
          if (!res.ok) {
            if (res.reason === 'needIngredient') { ui.toast(t('toast.needIngredient')); }
            else if (res.reason === 'wrongStep') { ui.toast(t('cafe.wrongStep')); }
            sfx.wrong();
          } else sfx.click();
          game.progress(); renderCafe();
        } }),
          el('span', { class: 'e', text: C.INGREDIENT_EMOJI[id] }),
          el('span', { text: C.ingredientName(id, lang) }),
          el('span', { class: 'tiny', style: 'margin:0', text: 'x' + count }),
        ));
      }
      orderCard.append(grid);
      orderCard.append(el('div', { class: 'btn-row' },
        el('button', { class: 'btn green', type: 'button', text: t('cafe.serve'), disabled: o.done < o.steps.length, onclick: () => {
          const res = C.serveOrder(s, game.order, game.events);
          if (!res.ok) { ui.toast(res.reason === 'notDone' ? t('cafe.needOrderDone') : t('cafe.noOrder')); sfx.wrong(); return; }
          game.order = null;
          sfx.reward(); ui.toast(t('cafe.servedToast', { coins: res.revenue }) + (res.tip ? ' (+1 tip)' : ''), 'gold');
          game.progress(); renderCafe();
        } }),
        el('button', { class: 'btn ghost', type: 'button', text: t('panel.close'), onclick: () => { game.order = null; renderCafe(); } }),
      ));
    }

    // Dashboard
    const d = C.dashboard(s);
    const statGrid = el('div', { class: 'stat-grid' },
      el('div', { class: 'stat' }, el('div', { class: 'k', text: t('cafe.sales') }), el('div', { class: 'v', text: d.sales + ' 🪙' })),
      el('div', { class: 'stat' }, el('div', { class: 'k', text: t('cafe.expenses') }), el('div', { class: 'v', text: d.expenses + ' 🪙' })),
      el('div', { class: 'stat' }, el('div', { class: 'k', text: t('cafe.profit') }), el('div', { class: 'v ' + (d.profit >= 0 ? 'pos' : 'neg'), text: d.profit + ' 🪙' })),
      el('div', { class: 'stat' }, el('div', { class: 'k', text: t('cafe.served') }), el('div', { class: 'v', text: d.served })),
      el('div', { class: 'stat' }, el('div', { class: 'k', text: t('cafe.satisfaction') }), el('div', { class: 'v', text: d.satisfaction + '%' })),
      el('div', { class: 'stat' }, el('div', { class: 'k', text: t('cafe.day') }), el('div', { class: 'v', text: d.day })),
    );
    const priceBox = el('div', { class: 'card', style: 'margin-top:10px' });
    priceBox.append(el('h3', { text: t('cafe.menuTitle') + ' — ' + t('cafe.price') }));
    for (const id of Object.keys(S.MENU_ITEMS)) {
      priceBox.append(el('div', { class: 'price-row' },
        el('span', { text: `${C.PRODUCT_EMOJI[id]} ${C.productName(id, lang)}` }),
        el('span', { class: 'price-ctl' },
          el('button', { type: 'button', text: '−', onclick: () => { after(() => C.setPrice(s, id, c.prices[id] - 1)); sfx.click(); renderCafe(); } }),
          el('span', { class: 'val', text: c.prices[id] }),
          el('button', { type: 'button', text: '+', onclick: () => { after(() => C.setPrice(s, id, c.prices[id] + 1)); sfx.click(); renderCafe(); } }),
        ),
      ));
    }
    const expandWrap = el('div', { class: 'btn-row' });
    if (c.level < 2) {
      expandWrap.append(el('button', { class: 'btn', type: 'button', text: t('cafe.expand'), onclick: () => {
        const res = C.expandCafe(s);
        if (!res.ok) { ui.toast(t('cafe.noCoins')); sfx.wrong(); return; }
        sfx.reward(); ui.toast(t('cafe.levelUpCafe'), 'gold'); game.progress(); renderCafe();
      } }));
    } else {
      expandWrap.append(el('p', { class: 'tiny', text: '✓ ' + t('cafe.expandDesc') }));
    }

    // Inventory
    const invCard = el('div', { class: 'card' });
    invCard.append(el('h3', { text: t('cafe.inventory') }));
    for (const id of Object.keys(C.INGREDIENT_NAMES)) {
      invCard.append(el('div', { class: 'inv-row' },
        el('span', { text: `${C.INGREDIENT_EMOJI[id]} ${C.ingredientName(id, lang)}: ${c.inventory[id] || 0}` }),
        el('button', { class: 'btn small ghost', type: 'button', text: t('cafe.restock', { cost: 5 }), onclick: () => {
          const res = C.restock(s, id);
          if (!res.ok) { ui.toast(t('cafe.noCoins')); sfx.wrong(); return; }
          sfx.coin(); ui.toast(t('cafe.stocked', { item: C.ingredientName(id, lang) })); game.progress(); renderCafe();
        } }),
      ));
    }

    const body = el('div', {}, head,
      el('div', { class: 'cafe-cols' },
        el('div', {}, orderCard, expandWrap),
        el('div', {}, el('div', { class: 'section-title', text: t('cafe.dashboard') }), statGrid, priceBox, el('div', { style: 'margin-top:10px' }, invCard)),
      ),
      el('p', { class: 'note', text: t('cafe.businessNote') }),
    );
    ui.openPanel({ title: t('cafe.title'), sub: t('cafe.virtualOnly'), body });
  }
  ui.openCafe = () => renderCafe();

  // ---------- HABIB AI chat ----------
  ui.openChat = () => {
    const lang = getLang();
    const history = game.chatHistory;
    const log = el('div', { class: 'chat-log' });
    const input = el('input', { type: 'text', maxlength: '500', placeholder: t('ai.placeholder'), 'aria-label': t('ai.placeholder') });
    const sendBtn = el('button', { class: 'btn', type: 'button', text: t('ai.send') });
    let busy = false;

    const renderLog = () => {
      log.innerHTML = '';
      if (!history.length) {
        log.append(el('div', { class: 'msg bot', text: t('ai.hello') }));
      }
      for (const m of history) {
        const node = el('div', { class: 'msg ' + (m.role === 'user' ? 'user' : 'bot'), text: m.text });
        if (m.role !== 'user' && m.source === 'local-tutor') node.append(el('span', { class: 'src', text: '· ' + t('ai.offline') }));
        log.append(node);
      }
      log.scrollTop = log.scrollHeight;
    };

    async function send(text) {
      const msg = String(text || '').trim();
      if (!msg || busy) return;
      busy = true; sendBtn.disabled = true; input.value = '';
      history.push({ role: 'user', text: msg });
      renderLog();
      const typing = el('div', { class: 'typing', text: t('ai.thinking') });
      log.append(typing); log.scrollTop = log.scrollHeight;
      const prior = history.slice(0, -1).map((m) => ({ role: m.role, text: m.text }));
      const res = await askHabib(msg, lang, prior, { cafeServed: game.state.cafe.served });
      typing.remove();
      history.push({ role: 'assistant', text: res.reply, source: res.source });
      game.onChatMessage(res);
      renderLog();
      busy = false; sendBtn.disabled = false; input.focus();
    }

    sendBtn.addEventListener('click', () => send(input.value));
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); send(input.value); } });

    const chips = (lang === 'ar'
      ? ['كيف أحل مشكلة؟', 'اشرح لي النسب المئوية', 'ساعدني في خدمة زبون', 'كيف أصمم شعاراً؟']
      : ['How do I solve a problem?', 'Explain percentages', 'Help me serve a café customer', 'How do I design a logo?'])
      .map((txt) => el('button', { class: 'chip', type: 'button', text: txt, onclick: () => send(txt) }));

    const body = el('div', {},
      el('p', { class: 'panel-sub', text: t('ai.note') }),
      log,
      el('div', { class: 'chat-input-row' }, input, sendBtn),
      el('div', { class: 'chips' }, chips),
      el('div', { class: 'btn-row' },
        el('button', { class: 'btn ghost small', type: 'button', text: t('ai.clear'), onclick: () => { game.chatHistory = []; history.length = 0; renderLog(); } }),
      ),
    );
    ui.openPanel({ title: t('ai.title'), sub: t('zone.ai'), body, onClose: () => game.setTalking(false) });
    game.setTalking(true);
    renderLog();
    setTimeout(() => { try { input.focus(); } catch { /* ignore */ } }, 50);
  };

  // ---------- Home ----------
  ui.openHome = () => {
    const s = game.state;
    const body = el('div', {},
      el('div', { class: 'card' },
        el('h3', { text: t('profile.title') }),
        el('p', { text: `${t('profile.level')}: ${s.level} · ${t('profile.xp')}: ${s.xp}/${S.xpForLevel(s.level)} · ${t('profile.coins')}: ${s.coins}` }),
      ),
      el('div', { class: 'btn-row' },
        el('button', { class: 'btn green', type: 'button', text: t('toast.saved'), onclick: () => { game.save(); sfx.click(); ui.toast(t('toast.saved')); } }),
        el('button', { class: 'btn ghost', type: 'button', text: t('profile.title'), onclick: () => ui.openProfile() }),
      ),
    );
    ui.openPanel({ title: t('zone.home'), sub: t('app.tagline'), body });
  };

  // ---------- Profile ----------
  ui.openProfile = () => {
    const s = game.state || S.loadState() || S.defaultState();
    const editing = !!game.state;
    const nameInput = el('input', { class: 'name-input', type: 'text', maxlength: '24', value: s.name || '', placeholder: t('profile.unknown') });
    const rows = [
      [t('profile.level'), s.level],
      [t('profile.xp'), `${s.xp} / ${S.xpForLevel(s.level)}`],
      [t('profile.coins'), s.coins + ' 🪙'],
    ];
    const skills = el('div', { class: 'grid-2', style: 'margin-top:8px' },
      ...Object.keys(s.skills).map((k) => el('div', { class: 'stat' }, el('div', { class: 'k', text: t('skill.' + k) }), el('div', { class: 'v', text: s.skills[k] }))));
    const stats = el('div', {},
      el('div', { class: 'profile-row' }, el('span', { text: t('profile.distance') }), el('span', { text: Math.round(s.stats.distance) + ' m' })),
      el('div', { class: 'profile-row' }, el('span', { text: t('profile.challenges') }), el('span', { text: s.stats.challenges })),
      el('div', { class: 'profile-row' }, el('span', { text: t('profile.orders') }), el('span', { text: s.stats.orders })),
      el('div', { class: 'profile-row' }, el('span', { text: t('profile.chats') }), el('span', { text: s.stats.chats })),
    );
    const body = el('div', {},
      el('div', { class: 'section-title', text: t('profile.name') }),
      nameInput,
      editing ? el('div', { class: 'btn-row' }, el('button', { class: 'btn small', type: 'button', text: t('profile.save'), onclick: () => {
        const nm = nameInput.value.trim().slice(0, 24);
        game.state.name = nm; game.save(); sfx.click(); ui.toast(t('toast.saved'));
        if (Sync.isSignedIn()) { Sync.updateDisplayName(nm).catch(() => { /* name sync is best-effort */ }); }
      } })) : null,
      el('div', { class: 'section-title', text: t('profile.stats') }),
      ...rows.map(([k, v]) => el('div', { class: 'profile-row' }, el('span', { text: k }), el('span', { text: String(v) }))),
      el('div', { class: 'section-title', text: t('profile.skills') }),
      skills,
      el('div', { class: 'section-title', text: t('profile.stats') }),
      stats,
    );
    ui.openPanel({ title: t('profile.title'), sub: t('app.tagline'), body });
  };

  // ---------- Achievements ----------
  ui.openAchievements = () => {
    const s = game.state || S.loadState() || S.defaultState();
    const list = el('div', { class: 'ach-list' });
    for (const a of S.allAchievements()) {
      const done = s.achievements.includes(a.id);
      list.append(el('div', { class: 'ach-item' + (done ? '' : ' locked') },
        el('div', { class: 'ico', text: done ? '🏆' : '🔒' }),
        el('div', { class: 'grow' },
          el('div', { class: 'nm', text: t(a.key + '.name') }),
          el('div', { class: 'ds', text: t(a.key + '.desc') }),
        ),
        el('span', { class: 'done-pill', text: done ? t('ach.unlocked') : t('ach.locked') }),
      ));
    }
    ui.openPanel({ title: t('ach.title'), sub: `${s.achievements.length} / ${S.allAchievements().length}`, body: list });
  };

  // ---------- Settings ----------
  ui.openSettings = () => {
    const s = game.state;
    const settings = s ? s.settings : { quality: 'medium', sound: true };
    const lang = getLang();
    const qualitySeg = el('div', { class: 'seg' });
    for (const q of ['low', 'medium', 'high']) {
      qualitySeg.append(el('button', { type: 'button', class: settings.quality === q ? 'active' : '', text: t('settings.' + q), onclick: () => {
        settings.quality = q; if (s) game.save(); game.applyQuality(); sfx.click(); ui.openSettings();
      } }));
    }
    const soundSeg = el('div', { class: 'seg' },
      el('button', { type: 'button', class: settings.sound ? 'active' : '', text: t('settings.on'), onclick: () => { settings.sound = true; if (s) game.save(); game.applySound(); sfx.click(); ui.openSettings(); } }),
      el('button', { type: 'button', class: !settings.sound ? 'active' : '', text: t('settings.off'), onclick: () => { settings.sound = false; if (s) game.save(); game.applySound(); sfx.click(); ui.openSettings(); } }),
    );
    const langSeg = el('div', { class: 'seg' },
      el('button', { type: 'button', class: lang === 'en' ? 'active' : '', text: 'English', onclick: () => { game.setLanguage('en'); if (s) { s.lang = 'en'; game.save(); } ui.openSettings(); ui.refreshHUD(); } }),
      el('button', { type: 'button', class: lang === 'ar' ? 'active' : '', text: 'العربية', onclick: () => { game.setLanguage('ar'); if (s) { s.lang = 'ar'; game.save(); } ui.openSettings(); ui.refreshHUD(); } }),
    );
    // Account and cloud sync (optional). The game works without it.
    const accountBox = el('div', { class: 'card' });
    const paintAccount = () => {
      accountBox.innerHTML = '';
      const st = Sync.getStatus();
      const user = Sync.getUser();
      accountBox.append(el('h3', { text: t('sync.title') }));
      accountBox.append(el('p', { text: t('sync.status.' + st) }));
      if (st === 'synced' && Sync.getLastSyncAt()) {
        accountBox.append(el('p', { class: 'tiny', text: t('sync.syncedAt', { time: new Date(Sync.getLastSyncAt()).toLocaleTimeString() }) }));
      }
      if (st === 'error' && Sync.getLastError()) accountBox.append(el('p', { class: 'tiny', text: Sync.getLastError() }));
      if (!Sync.isConfigured) { accountBox.append(el('p', { class: 'tiny', text: t('sync.notConfigured') })); return; }
      if (user) {
        accountBox.append(el('p', { class: 'tiny', text: user.email || user.id }));
        if (Sync.hasPending()) accountBox.append(el('p', { class: 'tiny', text: t('sync.pending') }));
        accountBox.append(el('div', { class: 'btn-row' },
          el('button', { class: 'btn small', type: 'button', text: t('sync.now'), onclick: async () => {
            sfx.click();
            await game.syncCloud();
            paintAccount();
          } }),
          el('button', { class: 'btn small ghost', type: 'button', text: t('sync.signOut'), onclick: async () => {
            sfx.click();
            game.cancelSyncSoon();
            await Sync.signOut();
            paintAccount();
          } }),
        ));
        return;
      }
      const emailInput = el('input', { class: 'name-input', type: 'email', placeholder: t('sync.email'), autocomplete: 'email' });
      const passInput = el('input', { class: 'name-input', type: 'password', placeholder: t('sync.password'), autocomplete: 'current-password' });
      const msg = el('p', { class: 'tiny' });
      const run = async (mode) => {
        const email = emailInput.value.trim();
        const password = passInput.value;
        if (!email || password.length < 6) { msg.textContent = t('sync.needFields'); return; }
        msg.textContent = t('sync.working');
        try {
          if (mode === 'up') {
            const r = await Sync.signUp(email, password);
            if (r.confirm) { msg.textContent = t('sync.confirmEmail'); return; }
          } else {
            await Sync.signIn(email, password);
          }
          await game.syncCloud();
          paintAccount();
        } catch (err) {
          msg.textContent = t('sync.failed') + ' ' + String((err && err.message) || err);
        }
      };
      accountBox.append(el('p', { class: 'tiny', text: t('sync.note') }), emailInput, passInput,
        el('div', { class: 'btn-row' },
          el('button', { class: 'btn small', type: 'button', text: t('sync.signIn'), onclick: () => run('in') }),
          el('button', { class: 'btn small ghost', type: 'button', text: t('sync.signUp'), onclick: () => run('up') }),
        ),
        el('div', { class: 'btn-row' },
          el('button', { class: 'btn small ghost', type: 'button', text: t('sync.forgotPassword'), onclick: async () => {
            sfx.click();
            const email = emailInput.value.trim();
            if (!email) { msg.textContent = t('sync.needFields'); return; }
            msg.textContent = t('sync.working');
            try {
              await Sync.resetPassword(email);
              msg.textContent = t('sync.resetSent');
            } catch (err) {
              msg.textContent = t('sync.failed') + ' ' + String((err && err.message) || err);
            }
          } }),
          el('button', { class: 'btn small ghost', type: 'button', text: t('sync.resendConfirmation'), onclick: async () => {
            sfx.click();
            const email = emailInput.value.trim();
            if (!email) { msg.textContent = t('sync.needFields'); return; }
            msg.textContent = t('sync.working');
            try {
              await Sync.resendConfirmation(email);
              msg.textContent = t('sync.confirmEmail');
            } catch (err) {
              msg.textContent = t('sync.failed') + ' ' + String((err && err.message) || err);
            }
          } }),
        ), msg);
    };
    paintAccount();

    const confirmWrap = el('div');
    const body = el('div', {},
      el('div', { class: 'section-title', text: t('settings.language') }), langSeg,
      el('div', { class: 'section-title', text: t('settings.quality') }), qualitySeg,
      el('div', { class: 'section-title', text: t('settings.sound') }), soundSeg,
      el('div', { class: 'section-title', text: t('sync.title') }), accountBox,
      el('div', { class: 'section-title', text: t('settings.reset') }),
      el('button', { class: 'btn small ghost', type: 'button', text: t('settings.reset'), onclick: () => {
        confirmWrap.innerHTML = '';
        confirmWrap.append(el('div', { class: 'confirm-box' },
          el('div', { text: t('settings.resetConfirm') }),
          el('div', { class: 'btn-row' },
            el('button', { class: 'btn small', type: 'button', style: 'background:#d64545', text: t('settings.resetYes'), onclick: () => { S.clearSave(); ui.toast(t('toast.reset')); ui.closePanel(); game.toMenu(); } }),
            el('button', { class: 'btn small ghost', type: 'button', text: t('settings.resetNo'), onclick: () => { confirmWrap.innerHTML = ''; } }),
          )));
      } }),
      confirmWrap,
    );
    ui.openPanel({ title: t('settings.title'), sub: '', body });
  };

  // Read-only hook for QA scripts.
  ui.getLabState = () => labState;

  ui.wireHUD = () => {
    $('btn-ask').addEventListener('click', () => { sfx.click(); ui.openChat(); });
    const btnSettings = $('btn-settings');
    if (btnSettings) btnSettings.addEventListener('click', () => { sfx.click(); ui.openSettings(); });
    btnInteract.addEventListener('click', () => game.interact());
    $('btn-jump').addEventListener('click', () => game.jump());
  };

  return ui;
}
