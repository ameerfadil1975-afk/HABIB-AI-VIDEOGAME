// HABIB AI — game bootstrap: renderer, player controller, camera, input, game loop.
import * as THREE from 'three';
import { buildWorld } from './game/world.js';
import { createHabib } from './game/habib.js';
import * as S from './game/state.js';
import { initUI } from './ui.js';
import { t, setLang, applyDir } from './i18n.js';
import { setSound, sfx } from './game/sfx.js';
import * as Sync from './sync.js';

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 220);

const world = buildWorld(scene);

const player = createHabib(1.0);
scene.add(player.root);

// Local indicator above the player so the player can always find their character.
const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.36, 4), new THREE.MeshBasicMaterial({ color: 0xffd34d }));
arrow.rotation.x = Math.PI;
scene.add(arrow);

const cam = { yaw: 0, pitch: 0.42, dist: 8.2 };
const keys = new Set();
const joy = { x: 0, y: 0, active: false };
const playerPos = new THREE.Vector3(0, 0, 6);
let vy = 0;
let grounded = true;
let cheerTimer = 0;
let talking = false;
let offlineToastShown = false;
let fade = 1;
let syncTimer = null;

const game = {
  state: null,
  mode: 'menu',
  events: S.makeEvents(),
  order: null,
  chatHistory: [],
  worldZones: world.zones,
  ui: null,
  zoneNear: null,

  setMode(m) { game.mode = m; if (m !== 'playing') { game.zoneNear = null; game.ui.updatePrompt(null); } },
  save() { if (game.state) { S.saveState(game.state); game.syncSoon(); } },
  setTalking(v) { talking = !!v; },
  cheer() { cheerTimer = 2.2; },
  jump() { if (game.mode === 'playing' && grounded) { vy = 7.4; grounded = false; sfx.jump(); } },

  setLanguage(lang) {
    setLang(lang);
    applyDir();
    if (game.ui) {
      if (game.state) game.ui.refreshHUD();
      if (document.getElementById('panel-wrap').classList.contains('hidden') === false && game.state) {
        // Panel text is rebuilt next time it opens; close it to avoid mixed languages.
        game.ui.closePanel();
      }
    }
  },
  applyQuality() {
    const q = game.state?.settings?.quality || 'medium';
    const dpr = window.devicePixelRatio || 1;
    const ratio = q === 'low' ? Math.min(dpr, 1) * 0.8 : q === 'high' ? Math.min(dpr, 2) : Math.min(dpr, 1.5);
    renderer.setPixelRatio(ratio);
    renderer.setSize(window.innerWidth, window.innerHeight);
  },
  applySound() {
    setSound(game.state?.settings?.sound !== false);
  },

  progress() {
    if (!game.state) return;
    S.checkProgress(game.state, game.events);
    S.saveState(game.state);
    game.ui.refreshHUD();
    game.syncSoon();
  },

  // Cloud sync is optional. It only runs when the player is signed in to Supabase.
  syncSoon() {
    if (!Sync.isSignedIn()) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(async () => {
      syncTimer = null;
      if (!game.state || !Sync.isSignedIn()) return;
      const res = await Sync.push(game.state);
      if (res.ok) return;
      if (res.reason === 'failed') game.ui.toast(t('toast.syncFailed'));
    }, 2000);
  },

  // Drop a pending push. Sign-out calls this so no push runs without a session.
  cancelSyncSoon() {
    clearTimeout(syncTimer);
    syncTimer = null;
  },

  // Sign-in and "Sync now": pull the cloud save; the newer copy wins. Push otherwise.
  async syncCloud() {
    if (!Sync.isSignedIn()) return false;
    // Flush any push that failed earlier (offline queue) before pulling.
    try { await Sync.retryPending(); } catch { /* ignore; pull still runs */ }
    let remote = null;
    try { remote = await Sync.pull(); } catch { remote = null; }
    if (!Sync.isSignedIn()) return false;
    const local = game.state || S.loadState();
    if (remote && Sync.chooseNewest(local, remote) === 'remote') {
      S.saveState(remote);
      const restored = S.loadState();
      if (restored) {
        game.beginSession(restored, false);
        game.ui.toast(t('toast.syncPulled'), 'gold');
        return true;
      }
    }
    if (local) {
      const res = await Sync.push(local);
      if (res.ok) game.ui.toast(t('toast.syncPushed'), 'gold');
      return res.ok;
    }
    return false;
  },

  onChatMessage(res) {
    const s = game.state;
    if (!s) return;
    s.stats.chats += 1;
    S.addXp(s, 3, game.events);
    game.progress();
    if (res.source === 'offline-tutor' && !offlineToastShown) {
      offlineToastShown = true;
      game.ui.toast(t('toast.offlineAnswer'));
    }
  },

  interact() {
    if (game.mode !== 'playing') return;
    if (game.zoneNear) game.openZone(game.zoneNear.kind);
  },
  openZone(kind) {
    sfx.click();
    if (kind === 'academy') game.ui.openAcademy();
    else if (kind === 'cafe') game.ui.openCafe();
    else if (kind === 'ai') game.ui.openChat();
    else if (kind === 'home') game.ui.openHome();
  },

  toMenu() {
    game.mode = 'menu';
    game.ui.updatePrompt(null);
    game.ui.openMenu();
  },

  beginSession(state, isNew) {
    game.state = state;
    game.order = null;
    game.chatHistory = [];
    setLang(state.lang || 'en');
    applyDir();
    playerPos.set(state.pos?.x ?? 0, 0, state.pos?.z ?? 6);
    vy = 0; grounded = true; cheerTimer = 0; talking = false; fade = 1;
    cam.yaw = 0; cam.pitch = 0.42;
    player.root.position.copy(playerPos);
    game.applyQuality();
    game.applySound();
    game.ui.hideMenu();
    game.ui.closePanel();
    game.mode = 'playing';
    game.ui.refreshHUD();
    game.ui.toast(isNew ? t('toast.newGame') : t('toast.continued'), 'gold');
    S.saveState(state);
  },

  startNew() {
    const s = S.defaultState();
    s.lang = document.documentElement.lang === 'ar' ? 'ar' : (window.localStorage.getItem('habib-lang') === 'ar' ? 'ar' : 'en');
    s.name = '';
    S.saveState(s);
    game.beginSession(s, true);
  },
  continueGame() {
    const s = S.loadState();
    if (!s) { game.startNew(); return; }
    game.beginSession(s, false);
  },
};

const ui = initUI(game);
game.ui = ui;
ui.wireHUD();

// Language preference is shared across the menu before a save exists.
const savedLang = (() => { try { return localStorage.getItem('habib-lang'); } catch { return null; } })();
if (savedLang === 'ar') { setLang('ar'); applyDir(); }
const originalSetLanguage = game.setLanguage;
game.setLanguage = (lang) => {
  originalSetLanguage(lang);
  try { localStorage.setItem('habib-lang', lang); } catch { /* ignore */ }
  if (!game.state) ui.openMenu();
};

game.events.onMission(({ name, xp, coins }) => {
  ui.toast(`${t('toast.missionDone', { name })}  +${xp} XP  +${coins} 🪙`, 'gold');
  sfx.reward();
});
game.events.onAchievement(({ name }) => {
  ui.toast(t('toast.achievement', { name }), 'gold');
  sfx.reward();
});
game.events.onLevel(({ level }) => {
  ui.toast(t('toast.levelUp', { level }), 'gold');
  sfx.reward();
});

// ---------- Input: keyboard ----------
window.addEventListener('keydown', (e) => {
  const tag = (document.activeElement?.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  keys.add(e.code);
  if (e.code === 'KeyE' || e.code === 'Enter') {
    if (game.mode === 'playing') { e.preventDefault(); game.interact(); }
  }
  if (e.code === 'Space') { e.preventDefault(); game.jump(); }
  if (e.code === 'Escape') game.ui.closePanel();
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());

// ---------- Input: camera drag on canvas ----------
let drag = null;
canvas.addEventListener('pointerdown', (e) => {
  if (game.mode !== 'playing') return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  canvas.setPointerCapture?.(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.x = e.clientX; drag.y = e.clientY;
  cam.yaw -= dx * 0.006;
  cam.pitch = Math.min(1.05, Math.max(0.1, cam.pitch + dy * 0.004));
});
const endDrag = (e) => { if (drag && drag.id === e.pointerId) drag = null; };
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- Input: virtual joystick ----------
const joyEl = document.getElementById('joystick');
const knobEl = document.getElementById('joy-knob');
let joyPointer = null;
function setJoy(clientX, clientY) {
  const r = joyEl.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let dx = clientX - cx, dy = clientY - cy;
  const max = r.width * 0.36;
  const len = Math.hypot(dx, dy);
  if (len > max) { dx = (dx / len) * max; dy = (dy / len) * max; }
  knobEl.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  joy.x = dx / max; joy.y = -dy / max; joy.active = true;
}
function resetJoy() {
  joy.x = 0; joy.y = 0; joy.active = false; joyPointer = null;
  knobEl.style.transform = 'translate(-50%, -50%)';
}
joyEl.addEventListener('pointerdown', (e) => {
  e.preventDefault(); e.stopPropagation();
  joyPointer = e.pointerId;
  joyEl.setPointerCapture?.(e.pointerId);
  setJoy(e.clientX, e.clientY);
});
joyEl.addEventListener('pointermove', (e) => {
  if (joyPointer !== e.pointerId) return;
  e.preventDefault();
  setJoy(e.clientX, e.clientY);
});
joyEl.addEventListener('pointerup', (e) => { if (joyPointer === e.pointerId) resetJoy(); });
joyEl.addEventListener('pointercancel', (e) => { if (joyPointer === e.pointerId) resetJoy(); });

// ---------- Resize ----------
function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  game.applyQuality();
}
window.addEventListener('resize', onResize);
onResize();

// ---------- Game loop ----------
const clock = new THREE.Clock();
let elapsed = 0;
let hudTimer = 0;

function step(dt) {
  elapsed += dt;
  cheerTimer = Math.max(0, cheerTimer - dt);
  fade = Math.min(1, fade + dt * 1.5);

  if (game.mode === 'playing' && game.state) {
    // Movement input: keyboard + joystick
    let mx = 0, my = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) my += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) my -= 1;
    if (joy.active) { mx += joy.x; my += joy.y; }
    const mag = Math.hypot(mx, my);
    if (mag > 1) { mx /= mag; my /= mag; }
    const moving = Math.hypot(mx, my) > 0.08 && cheerTimer <= 0;

    const yaw = cam.yaw;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const rx = -fz, rz = fx;
    let dx = fx * my + rx * mx;
    let dz = fz * my + rz * mx;
    const dlen = Math.hypot(dx, dz);
    const running = keys.has('ShiftLeft') || keys.has('ShiftRight') || (joy.active && Math.hypot(joy.x, joy.y) > 0.95);
    const speed = running ? 8.6 : 5.2;

    if (moving && dlen > 0.01) {
      dx /= dlen; dz /= dlen;
      const startX = playerPos.x, startZ = playerPos.z;
      const nx = playerPos.x + dx * speed * dt;
      const nz = playerPos.z + dz * speed * dt;
      playerPos.x = nx; playerPos.z = nz;
      // Collision with solid objects (circular blockers)
      for (const b of world.blockers) {
        const ox = playerPos.x - b.x, oz = playerPos.z - b.z;
        const d = Math.hypot(ox, oz);
        const min = b.r + 0.5;
        if (d < min && d > 0.0001) {
          playerPos.x = b.x + (ox / d) * min;
          playerPos.z = b.z + (oz / d) * min;
        }
      }
      playerPos.x = Math.max(-52, Math.min(52, playerPos.x));
      playerPos.z = Math.max(-52, Math.min(52, playerPos.z));
      // Face movement direction (shortest turn)
      const target = Math.atan2(dx, dz);
      let diff = target - player.root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.root.rotation.y += diff * Math.min(1, dt * 12);

      // Only real movement counts (pushing into a wall does not).
      const moved = Math.hypot(playerPos.x - startX, playerPos.z - startZ);
      const before = game.state.stats.distance;
      game.state.stats.distance += moved;
      if (before < 20 && game.state.stats.distance >= 20) game.progress();
    }

    // Jump physics
    if (!grounded) {
      vy -= 20 * dt;
      playerPos.y += vy * dt;
      if (playerPos.y <= 0) { playerPos.y = 0; vy = 0; grounded = true; }
    }

    player.root.position.copy(playerPos);
    const anim = !grounded ? 'jump' : cheerTimer > 0 ? 'cheer' : 'idle';
    player.update(dt, moving ? speed : 0, anim);

    arrow.position.set(playerPos.x, playerPos.y + 2.95 + Math.sin(elapsed * 3) * 0.08, playerPos.z);
    arrow.rotation.y += dt * 1.5;

    // Find nearby interaction zone
    let near = null, best = Infinity;
    for (const z of world.zones) {
      const d = Math.hypot(playerPos.x - z.x, playerPos.z - z.z);
      if (d <= z.r && d < best) { best = d; near = z; }
    }
    if (near !== game.zoneNear) {
      game.zoneNear = near;
      ui.updatePrompt(near);
    }
  } else {
    player.update(dt, 0, 'idle');
    arrow.position.set(playerPos.x, playerPos.y + 2.95, playerPos.z);
    if (game.zoneNear) { game.zoneNear = null; ui.updatePrompt(null); }
  }

  // Camera follow
  const targetY = playerPos.y + 1.55;
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  const desired = new THREE.Vector3(
    playerPos.x + Math.sin(cam.yaw) * cp * cam.dist,
    targetY + sp * cam.dist,
    playerPos.z + Math.cos(cam.yaw) * cp * cam.dist,
  );
  camera.position.lerp(desired, 1 - Math.exp(-9 * dt));
  camera.lookAt(playerPos.x, targetY, playerPos.z);

  // Sun follows player so the small town always has consistent light
  world.sun.position.set(playerPos.x + 30, 50, playerPos.z + 20);
  world.sun.target.position.set(playerPos.x, 0, playerPos.z);
  world.sun.target.updateMatrixWorld();

  world.update(dt, elapsed, talking);

  hudTimer += dt;
  if (hudTimer > 0.15 && game.state && game.mode !== 'menu') {
    hudTimer = 0;
    ui.updateMinimap(playerPos.x, playerPos.z);
  }
}

function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.05);
  step(dt);
  renderer.render(scene, camera);
}

// ---------- Boot ----------
Sync.restore();
game.applyQuality();
ui.openMenu();
document.getElementById('loading').classList.add('hidden');
frame();

// Save the current location when the player leaves the page.
window.addEventListener('pagehide', () => {
  if (game.state) {
    game.state.pos = { x: playerPos.x, z: playerPos.z };
    S.saveState(game.state);
    if (Sync.isSignedIn()) Sync.push(game.state);
  }
});
