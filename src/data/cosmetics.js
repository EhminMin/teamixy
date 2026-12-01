import { getLook } from '../state/registry.js';
// Косметика Teamixy: банери, рамки аватарок, підписи (титули) і скіни для вітрини профілю.
// Це внутрішні предмети Teamixy. Вони НЕ передаються в CS2/Valorant тощо
// (інтеграції з API ігор немає — див. обмеження лаб. 2). Монети — внутрішні, безкоштовні,
// без реальних грошей: їх дають щоденна спроба, відгуки й зіграні ігри.

export const RARITY = {
  common:    { id: 'common',    label: 'Звичайний',   weight: 55 },
  rare:      { id: 'rare',      label: 'Рідкісний',   weight: 28 },
  epic:      { id: 'epic',      label: 'Епічний',     weight: 13 },
  legendary: { id: 'legendary', label: 'Легендарний', weight: 4 },
};
export const RARITY_ORDER = ['common', 'rare', 'epic', 'legendary'];

export const TYPES = {
  banner: { label: 'Банер', plural: 'Банери' },
  frame:  { label: 'Рамка', plural: 'Рамки' },
  title:  { label: 'Підпис', plural: 'Підписи' },
  skin:   { label: 'Скін', plural: 'Скіни' },
};

export const ITEMS = [
  // Банери (сцени малюються SVG у компоненті Banner)
  { id: 'b-dusk',  type: 'banner', rarity: 'common',    name: 'Сутінки' },
  { id: 'b-ocean', type: 'banner', rarity: 'common',    name: 'Берег' },
  { id: 'b-city',  type: 'banner', rarity: 'rare',      name: 'Нічне місто' },
  { id: 'b-grid',  type: 'banner', rarity: 'rare',      name: 'Неонова сітка' },
  { id: 'b-palms', type: 'banner', rarity: 'epic',      name: 'Пальми на заході' },
  { id: 'b-gold',  type: 'banner', rarity: 'legendary', name: 'Золотий хайвей' },
  // Рамки аватарок
  { id: 'f-steel',  type: 'frame', rarity: 'common',    name: 'Сталь' },
  { id: 'f-orange', type: 'frame', rarity: 'common',    name: 'Помаранч' },
  { id: 'f-cyan',   type: 'frame', rarity: 'rare',      name: 'Неон' },
  { id: 'f-vice',   type: 'frame', rarity: 'epic',      name: 'Vice' },
  { id: 'f-wanted', type: 'frame', rarity: 'epic',      name: 'Розшук' },
  { id: 'f-crown',  type: 'frame', rarity: 'legendary', name: 'Корона' },
  // Підписи під ніком
  { id: 't-rookie', type: 'title', rarity: 'common',    name: 'Новачок лобі' },
  { id: 't-owl',    type: 'title', rarity: 'common',    name: 'Нічна сова' },
  { id: 't-calm',   type: 'title', rarity: 'rare',      name: 'Без тільту' },
  { id: 't-shot',   type: 'title', rarity: 'rare',      name: 'Снайпер вихідного дня' },
  { id: 't-clutch', type: 'title', rarity: 'epic',      name: 'Клатч-майстер' },
  { id: 't-legend', type: 'title', rarity: 'legendary', name: 'Легенда лобі' },
  // Скіни для вітрини профілю
  { id: 's-carbon', type: 'skin', rarity: 'common',    name: 'Карбон' },
  { id: 's-tiger',  type: 'skin', rarity: 'rare',      name: 'Тигр' },
  { id: 's-neon',   type: 'skin', rarity: 'rare',      name: 'Неон-драйв' },
  { id: 's-palm',   type: 'skin', rarity: 'epic',      name: 'Пальмовий бриз' },
  { id: 's-sunset', type: 'skin', rarity: 'epic',      name: 'Захід сонця' },
  { id: 's-gold',   type: 'skin', rarity: 'legendary', name: 'Золото' },
];
export const itemById = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

// Шанс конкретного предмета = вага рідкості / кількість предметів цієї рідкості
export const itemChance = (item) => RARITY[item.rarity].weight / ITEMS.filter((i) => i.rarity === item.rarity).length;

export const ECONOMY = {
  start: 350,        // стартові монети
  spinCost: 100,     // ціна спроби
  duplicate: 25,     // повтор → монети
  review: 50,        // за відгук після гри
  game: 10,          // за підтверджену гру
  freeEveryH: 24,    // безкоштовна спроба раз на добу
};

export function rollItem(rand = Math.random) {
  let r = rand() * 100;
  let rarity = 'common';
  for (const id of RARITY_ORDER) { if (r < RARITY[id].weight) { rarity = id; break; } r -= RARITY[id].weight; }
  const pool = ITEMS.filter((i) => i.rarity === rarity);
  return pool[Math.floor(rand() * pool.length)];
}

export const LOOK_DEFAULT = { banner: 'b-palms', frame: 'f-cyan', title: 't-clutch', skin: null };
export const INVENTORY_DEFAULT = ['b-dusk', 'b-ocean', 'b-city', 'b-palms', 'f-steel', 'f-cyan', 'f-vice', 'f-wanted', 't-rookie', 't-clutch', 's-carbon'];

// Що «одягнули» демо-гравці
export const PLAYER_LOOKS = {
  nova:      { banner: 'b-palms', frame: 'f-vice',   title: 't-clutch', skin: 's-sunset' },
  kotyk:     { banner: 'b-city',  frame: 'f-orange', title: 't-owl',    skin: 's-tiger' },
  frostbyte: { banner: 'b-grid',  frame: 'f-cyan',   title: 't-calm',   skin: 's-neon' },
  laska:     { banner: 'b-dusk',  frame: 'f-steel',  title: 't-owl',    skin: null },
  shrike:    { banner: 'b-ocean', frame: 'f-wanted', title: 't-shot',   skin: 's-palm' },
  dnipro:    { banner: 'b-gold',  frame: 'f-crown',  title: 't-legend', skin: 's-gold' },
  vika:      { banner: 'b-palms', frame: 'f-vice',   title: 't-calm',   skin: null },
  bohdan:    { banner: 'b-ocean', frame: 'f-orange', title: 't-rookie', skin: 's-carbon' },
  marta:     { banner: 'b-city',  frame: 'f-cyan',   title: 't-owl',    skin: null },
  toxic:     { banner: 'b-grid',  frame: 'f-wanted', title: 't-rookie', skin: 's-tiger' },
  lumen:     { banner: 'b-dusk',  frame: 'f-cyan',   title: 't-calm',   skin: 's-neon' },
  artem:     { banner: 'b-city',  frame: null,       title: 't-rookie', skin: null },
  yarik:     { banner: 'b-ocean', frame: 'f-steel',  title: 't-shot',   skin: 's-carbon' },
  sasha:     { banner: 'b-grid',  frame: 'f-orange', title: 't-owl',    skin: null },
};
// Вигляд гравця з сервера (демо-профілі отримують PLAYER_LOOKS під час наповнення бази)
export const lookOf = (id) => getLook(id);
