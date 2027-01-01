import { t, getLang, applyDir } from './i18n.js';
import * as S from './game/state.js';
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

export function initProfile(game, ui) {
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
}
