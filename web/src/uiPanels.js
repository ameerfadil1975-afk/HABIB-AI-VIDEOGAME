import { t, getLang, applyDir } from './i18n.js';
import * as S from './game/state.js';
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

export function initPanels(game, ui) {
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
        } },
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
}
