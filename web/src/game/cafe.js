// Café business logic: orders, recipes, inventory, pricing, expansion.
import { MENU_ITEMS, INGREDIENT_COST, addCoins, addXp } from './state.js';

export const PRODUCT_NAMES = {
  lahmajun: { en: 'Lahmajun', ar: 'لحم بعجين' },
  bun: { en: 'Coffee Bun', ar: 'كعكة القهوة' },
  milktea: { en: 'Milk Tea', ar: 'شاي بالحليب' },
  whitecoffee: { en: 'White Coffee', ar: 'قهوة بيضاء' },
};
export const PRODUCT_EMOJI = { lahmajun: '🥙', bun: '🥐', milktea: '🧋', whitecoffee: '☕' };
export const INGREDIENT_NAMES = {
  dough: { en: 'Dough', ar: 'عجين' },
  meat: { en: 'Meat', ar: 'لحم' },
  cheese: { en: 'Cheese', ar: 'جبن' },
  bun: { en: 'Bun', ar: 'كعكة' },
  tea: { en: 'Tea', ar: 'شاي' },
  coffee: { en: 'Coffee', ar: 'قهوة' },
  milk: { en: 'Milk', ar: 'حليب' },
  sugar: { en: 'Sugar', ar: 'سكر' },
};
export const INGREDIENT_EMOJI = { dough: '🫓', meat: '🥩', cheese: '🧀', bun: '🥯', tea: '🍃', coffee: '☕', milk: '🥛', sugar: '🧂' };
const CUSTOMERS = [
  { en: 'Sami', ar: 'سامي' }, { en: 'Layla', ar: 'ليلى' }, { en: 'Omar', ar: 'عمر' }, { en: 'Noor', ar: 'نور' },
  { en: 'Yusuf', ar: 'يوسف' }, { en: 'Mariam', ar: 'مريم' }, { en: 'Adam', ar: 'آدم' }, { en: 'Hana', ar: 'هنا' },
];

export function productName(id, lang) { return PRODUCT_NAMES[id][lang] || PRODUCT_NAMES[id].en; }
export function ingredientName(id, lang) { return INGREDIENT_NAMES[id][lang] || INGREDIENT_NAMES[id].en; }

export function newOrder(state) {
  if (!state.cafe.open) return { error: 'closed' };
  const ids = Object.keys(MENU_ITEMS);
  const product = ids[Math.floor(Math.random() * ids.length)];
  const customer = CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)];
  return {
    product,
    customer,
    steps: MENU_ITEMS[product].ingredients.slice(),
    done: 0,
    price: state.cafe.prices[product],
  };
}

export function tapIngredient(state, order, ingredient) {
  if (!order) return { ok: false, reason: 'noOrder' };
  if (order.done < order.steps.length && order.steps[order.done] !== ingredient) {
    state.cafe.satisfaction = Math.max(0, state.cafe.satisfaction - 2);
    return { ok: false, reason: 'wrongStep' };
  }
  if ((state.cafe.inventory[ingredient] || 0) <= 0) return { ok: false, reason: 'needIngredient' };
  state.cafe.inventory[ingredient] -= 1;
  order.done += 1;
  return { ok: true };
}

export function serveOrder(state, order, events) {
  if (!order) return { ok: false, reason: 'noOrder' };
  if (order.done < order.steps.length) return { ok: false, reason: 'notDone' };
  // Pay the price shown when the order was taken, not a price edited afterwards.
  const revenue = Number.isFinite(order.price) ? order.price : state.cafe.prices[order.product];
  const tip = state.cafe.satisfaction >= 92 ? 1 : 0;
  state.cafe.sales += revenue + tip;
  state.cafe.served += 1;
  state.cafe.satisfaction = Math.min(100, state.cafe.satisfaction + 1);
  state.stats.orders += 1;
  state.skills.business += 1;
  addCoins(state, revenue + tip);
  addXp(state, 6, events);
  if (state.cafe.served % 5 === 0) state.cafe.day += 1;
  return { ok: true, revenue: revenue + tip, tip };
}

export function restock(state, ingredient) {
  if (!INGREDIENT_NAMES[ingredient]) return { ok: false, reason: 'unknownItem' };
  const cost = 5 * INGREDIENT_COST;
  if (state.coins < cost) return { ok: false, reason: 'noCoins' };
  state.coins -= cost;
  state.cafe.expenses += cost;
  state.cafe.inventory[ingredient] = (state.cafe.inventory[ingredient] || 0) + 5;
  return { ok: true, cost };
}

export function setPrice(state, product, price) {
  if (!MENU_ITEMS[product]) return null;
  const p = Math.max(1, Math.min(20, Math.round(Number(price) || 1)));
  state.cafe.prices[product] = p;
  return p;
}

export function expandCafe(state) {
  if (state.cafe.level >= 2) return { ok: false, reason: 'max' };
  if (state.coins < 60) return { ok: false, reason: 'noCoins' };
  state.coins -= 60;
  state.cafe.expenses += 60;
  state.cafe.level = 2;
  state.cafe.satisfaction = Math.min(100, state.cafe.satisfaction + 5);
  return { ok: true };
}

export function dashboard(state) {
  const c = state.cafe;
  return {
    sales: c.sales,
    expenses: c.expenses,
    profit: c.sales - c.expenses,
    served: c.served,
    satisfaction: c.satisfaction,
    day: c.day,
    level: c.level,
  };
}
