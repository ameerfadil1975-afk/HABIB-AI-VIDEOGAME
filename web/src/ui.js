// All DOM UI: main menu, HUD, academy, café, HABIB AI chat, profile, achievements, settings.
import { t, getLang, applyDir } from './i18n.js';
import * as S from './game/state.js';
import { LABS, generateQuestions, REWARDS } from './game/academy.js';
import { sfx } from './game/sfx.js';
import * as Sync from './sync.js';
import { $, el } from './dom.js';
import { initPanels } from './uiPanels.js';
import { initProfile } from './uiProfile.js';

export function initUI(game) {
  const ui = {};
  const menuEl = $('menu');
  const hudEl = $('hud');
  const panelWrap = $('panel-wrap');
  const panelEl = $('panel');
  panelEl.tabIndex = -1;
  const toastsEl = $('toasts');
  const promptEl = $('hud-prompt');
  const btnInteract = $('btn-interact');
  const minimap = $('minimap');
  let panelOnClose = null;

  ui.toast = (msg, kind = '') => {
    const node = el('div', { class: 'toast ' + kind, text: msg });
    toastsEl.append(node);
    setTimeout(() => node.remove(), 3600);
  };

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
    g.fillStyle = '#ecd9b0'; g.beginPath(); g.arc(px(0), pz(0), 11 * k, 0, Math.PI * 2); g.fill();
    for (const zn of game.worldZones) {
      g.fillStyle = cols[zn.kind] || '#555';
      g.beginPath(); g.arc(px(zn.x), pz(zn.z), 4.2 * k, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#d64545';
    g.beginPath(); g.arc(px(x), pz(z), 3.2 * k, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke();
  };

  let lastFocus = null;
  ui.openPanel = ({ title, sub, body, onClose = null }) => {
    lastFocus = document.activeElement;
    panelEl.innerHTML = '';
    panelOnClose = onClose;
    const head = el('div', { class: 'panel-head' },
      el('div', {}, el('h2', { class: 'panel-title', text: title }), sub ? el('p', { class: 'panel-sub', text: sub }) : null),
      el('button', { class: 'panel-close', type: 'button', text: t('panel.close'), onclick: () => ui.closePanel() }),
    );
    panelEl.append(head, body);
    panelWrap.classList.remove('hidden');
    panelEl.scrollTop = 0;
    requestAnimationFrame(() => { try { panelEl.focus(); } catch { /* ignore */ } });
    if (game.mode === 'playing') game.setMode('panel');
  };

  ui.closePanel = () => {
    if (panelWrap.classList.contains('hidden')) return;
    panelWrap.classList.add('hidden');
    panelEl.innerHTML = '';
    const cb = panelOnClose; panelOnClose = null;
    if (game.mode === 'panel') game.setMode('playing');
    if (cb) cb();
    if (lastFocus && typeof lastFocus.focus === 'function') { try { lastFocus.focus(); } catch { /* ignore */ } }
    lastFocus = null;
  };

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
        el('button', { class: 'menu-btn secondary', type: 'button', text: t('tutorial.title'), onclick: () => { sfx.click(); ui.openTutorial(); } }),
      ),
      el('div', { class: 'menu-row' },
        el('button', { class: 'menu-btn secondary', type: 'button', text: t('menu.language'), onclick: () => { sfx.click(); ui.toggleLanguage(); } }),
        el('button', { class: 'menu-btn secondary', type: 'button', text: t('menu.exit'), onclick: () => { sfx.click(); ui.toast(t('toast.exit')); } }),
      ),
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

  async function finishLab() {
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
        // Assessment reward is always granted locally (offline-first).
        S.addXp(game.state, REWARDS.xp, game.events);
        S.addCoins(game.state, REWARDS.coins);

        const mission = S.allMissions().find((m) => m.id === 'm_' + lab.id);
        if (Sync.isSignedIn() && mission) {
          const result = await Sync.claimMissionReward('m_' + lab.id);
          if (result.claimed) {
            // Server accepted: grant the mission reward locally (same amount)
            // and mark the mission done so checkProgress does not grant it again.
            S.addXp(game.state, mission.xp, game.events);
            S.addCoins(game.state, mission.coins);
            if (game.events) game.events.emit('mission', { name: S.missionLabel(mission), xp: mission.xp, coins: mission.coins });
            if (!game.state.missionsDone.includes(mission.id)) game.state.missionsDone.push(mission.id);
          } else if (result.reason === 'network') {
            // Offline fallback: let checkProgress grant the mission reward locally.
          } else {
            // Already claimed or rejected: do not grant again; mark done to skip.
            if (!game.state.missionsDone.includes(mission.id)) game.state.missionsDone.push(mission.id);
          }
        }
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
    ui.openPanel({ title: t(labState.lab.nameKey), sub: t('academy.title'), body });
  }

  ui.openTutorial = () => {
    const body = el('div', {},
      el('p', { class: 'panel-sub', text: t('tutorial.step1') }),
      el('p', { class: 'panel-sub', text: t('tutorial.step2') }),
      el('p', { class: 'panel-sub', text: t('tutorial.step3') }),
      el('p', { class: 'panel-sub', text: t('tutorial.step4') }),
      el('div', { class: 'btn-row', style: 'justify-content:center;margin-top:10px' },
        el('button', { class: 'btn gold', type: 'button', text: t('tutorial.close'), onclick: () => { sfx.click(); ui.closePanel(); } }),
      ),
    );
    ui.openPanel({ title: t('tutorial.title'), sub: t('app.tagline'), body });
  };

  ui.getLabState = () => labState;

  ui.wireHUD = () => {
    $('btn-ask').addEventListener('click', () => { sfx.click(); ui.openChat(); });
    const btnSettings = $('btn-settings');
    if (btnSettings) btnSettings.addEventListener('click', () => { sfx.click(); ui.openSettings(); });
    btnInteract.addEventListener('click', () => game.interact());
    $('btn-jump').addEventListener('click', () => game.jump());
  };

  initPanels(game, ui);
  initProfile(game, ui);
  return ui;
}
