// Player state, progression, missions, achievements and local save. Offline-first.
import { t } from '../i18n.js';

export const SAVE_KEY = 'habib-ai-save-v1';

export const MENU_ITEMS = {
  lahmajun: { price: 8, ingredients: ['dough', 'meat', 'cheese'] },
  bun: { price: 5, ingredients: ['bun', 'coffee'] },
  milktea: { price: 4, ingredients: ['tea', 'milk', 'sugar'] },
  whitecoffee: { price: 4, ingredients: ['coffee', 'milk', 'sugar'] },
};

export const INGREDIENT_COST = 1; // virtual coins per unit

export function defaultState() {
  return {
    version: 1,
    updatedAt: 0, // ms timestamp of the last local save; used to pick the newest copy in cloud sync
    name: '',
    lang: 'en',
    xp: 0,
    level: 1,
    coins: 30,
    skills: { math: 0, english: 0, tech: 0, design: 0, business: 0 },
    labs: { math: 0, english: 0, tech: 0, design: 0 },
    missionsDone: [],
    achievements: [],
    pos: { x: 5, z: 7 },
    cafe: {
      open: false,
      prices: { lahmajun: 8, bun: 5, milktea: 4, whitecoffee: 4 },
      inventory: { dough: 6, meat: 6, cheese: 6, bun: 6, tea: 8, coffee: 8, milk: 8, sugar: 8 },
      sales: 0,
      expenses: 0,
      served: 0,
      satisfaction: 100,
      level: 1,
      day: 1,
    },
    stats: { distance: 0, challenges: 0, orders: 0, chats: 0 },
    settings: { quality: 'medium', sound: true },
  };
}

export function xpForLevel(level) { return 60 + (level - 1) * 40; }

export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || data.version !== 1) return null;
    const base = defaultState();
    return {
      ...base, ...data,
      skills: { ...base.skills, ...(data.skills || {}) },
      labs: { ...base.labs, ...(data.labs || {}) },
      stats: { ...base.stats, ...(data.stats || {}) },
      settings: { ...base.settings, ...(data.settings || {}) },
      cafe: { ...base.cafe, ...(data.cafe || {}), prices: { ...base.cafe.prices, ...(data.cafe?.prices || {}) }, inventory: { ...base.cafe.inventory, ...(data.cafe?.inventory || {}) } },
    };
  } catch { return null; }
}

export function saveState(state) {
  try { state.updatedAt = Date.now(); localStorage.setItem(SAVE_KEY, JSON.stringify(state)); return true; } catch { return false; }
}

export function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ } }

// Events let the UI show toasts when something is unlocked.
export function makeEvents() {
  const listeners = [];
  return {
    onMission: (fn) => listeners.push({ type: 'mission', fn }),
    onAchievement: (fn) => listeners.push({ type: 'achievement', fn }),
    onLevel: (fn) => listeners.push({ type: 'level', fn }),
    emit(type, payload) { listeners.filter((l) => l.type === type).forEach((l) => l.fn(payload)); },
  };
}

export function addXp(state, amount, events) {
  state.xp += amount;
  let up = false;
  while (state.xp >= xpForLevel(state.level)) {
    state.xp -= xpForLevel(state.level);
    state.level += 1;
    up = true;
  }
  if (up && events) events.emit('level', { level: state.level });
  return up;
}

export function addCoins(state, amount) {
  state.coins = Math.max(0, state.coins + amount);
}

const MISSIONS = [
  { id: 'm_explore', key: 'mission.explore', xp: 10, coins: 5, done: (s) => s.stats.distance >= 20 },
  { id: 'm_math', key: 'mission.math', xp: 40, coins: 15, done: (s) => s.labs.math >= 1 },
  { id: 'm_english', key: 'mission.english', xp: 40, coins: 15, done: (s) => s.labs.english >= 1 },
  { id: 'm_tech', key: 'mission.tech', xp: 40, coins: 15, done: (s) => s.labs.tech >= 1 },
  { id: 'm_design', key: 'mission.design', xp: 40, coins: 15, done: (s) => s.labs.design >= 1 },
  { id: 'm_cafe', key: 'mission.cafe', xp: 50, coins: 20, done: (s) => s.cafe.open && s.cafe.served >= 3 },
  { id: 'm_ai', key: 'mission.ai', xp: 30, coins: 10, done: (s) => s.stats.chats >= 1 },
  { id: 'm_master', key: 'mission.master', xp: 120, coins: 50, done: (s) => s.labs.math >= 1 && s.labs.english >= 1 && s.labs.tech >= 1 && s.labs.design >= 1 && s.cafe.served >= 5 },
];

const ACHIEVEMENTS = [
  { id: 'ach_first', key: 'ach.first', done: (s) => s.stats.challenges >= 1 },
  { id: 'ach_math', key: 'ach.math', done: (s) => s.labs.math >= 1 },
  { id: 'ach_english', key: 'ach.english', done: (s) => s.labs.english >= 1 },
  { id: 'ach_tech', key: 'ach.tech', done: (s) => s.labs.tech >= 1 },
  { id: 'ach_design', key: 'ach.design', done: (s) => s.labs.design >= 1 },
  { id: 'ach_barista', key: 'ach.barista', done: (s) => s.cafe.served >= 5 },
  { id: 'ach_tycoon', key: 'ach.tycoon', done: (s) => s.coins >= 100 },
  { id: 'ach_curious', key: 'ach.curious', done: (s) => s.stats.chats >= 3 },
  { id: 'ach_scholar', key: 'ach.scholar', done: (s) => s.labs.math >= 1 && s.labs.english >= 1 && s.labs.tech >= 1 && s.labs.design >= 1 },
];

export function currentMission(state) {
  return MISSIONS.find((m) => !state.missionsDone.includes(m.id)) || null;
}

export function missionLabel(m) { return t(m.key + '.title'); }
export function missionDesc(m) { return t(m.key + '.desc'); }

// Call after any state change. Awards only when the condition becomes true.
export function checkProgress(state, events) {
  for (const m of MISSIONS) {
    if (!state.missionsDone.includes(m.id) && m.done(state)) {
      state.missionsDone.push(m.id);
      addXp(state, m.xp, events);
      addCoins(state, m.coins);
      if (events) events.emit('mission', { name: missionLabel(m), xp: m.xp, coins: m.coins });
    }
  }
  for (const a of ACHIEVEMENTS) {
    if (!state.achievements.includes(a.id) && a.done(state)) {
      state.achievements.push(a.id);
      if (events) events.emit('achievement', { name: t(a.key + '.name') });
    }
  }
  saveState(state);
}

export function allMissions() { return MISSIONS; }
export function allAchievements() { return ACHIEVEMENTS; }
