// Демо-чат. Повідомлення — заготовлені рядки; «нові» з'являються за таймером
// лише в браузері, щоб показати живий канал. Реального сервера немає.

export const CHANNELS = [
  { id: 'world',   label: 'Світ',    sub: 'Усі гравці',        online: 1284, lang: 'EN / UA / PL' },
  { id: 'region',  label: 'Регіон',  sub: 'EU East',          online: 312,  lang: 'UA / PL / EN' },
  { id: 'country', label: 'Країна',  sub: 'Україна',           online: 96,   lang: 'UA' },
];

const M = 60e3;
const now = Date.now();

const seed = {
  world: [
    { from: 'frostbyte', text: 'anyone EU for Valorant comp? Diamond+', ago: 38 },
    { from: 'lumen', text: 'gg to the squad from last night 🔥', ago: 31 },
    { from: 'nova', lfg: { game: 'cs2', mode: 'Premier', need: 2, level: '13–15k' }, text: 'Шукаю двох на Premier, мікрофон обовʼязково', ago: 24 },
    { from: 'marta', text: 'Anyone for Helldivers 2 tonight? need 1 more', ago: 17 },
    { from: 'artem', text: 'Hi all, first day here 👋', ago: 9 },
    { from: 'vika', lfg: { game: 'ow2', mode: 'Quick Play', need: 1, level: 'Gold' }, text: 'Need a tank, chill vibes only', ago: 4 },
  ],
  region: [
    { from: 'shrike', text: 'Хто сьогодні на Apex після 21:00?', ago: 42 },
    { from: 'laska', text: 'Шукаю пʼятірку в Dota, Legend', ago: 33 },
    { from: 'kotyk', lfg: { game: 'deadlock', mode: 'Ranked', need: 1, level: 'Ritualist' }, text: 'Потрібен carry, граємо спокійно', ago: 20 },
    { from: 'yarik', text: 'Cześć! PL/UA, CS2 Wingman?', ago: 12 },
    { from: 'dnipro', text: 'Кидайте демки — подивлюсь, підкажу по AWP', ago: 6 },
  ],
  country: [
    { from: 'bohdan', text: 'Вечір, Helldivers 2, складність 7. Хто з нами?', ago: 50 },
    { from: 'nova', text: 'Дякую всім за вчорашні ігри, було круто', ago: 28 },
    { from: 'sasha', text: 'Порадьте, як не тільтувати після 3 поразок 😅', ago: 15 },
    { from: 'shrike', lfg: { game: 'cs2', mode: 'Wingman', need: 1, level: '12–14k' }, text: 'Дуо на Wingman, зараз', ago: 7 },
    { from: 'vika', text: 'Sasha — перерва 10 хв і вода. Працює 💧', ago: 3 },
  ],
};

export const CHAT_SEED = Object.fromEntries(Object.entries(seed).map(([ch, list]) => [
  ch, list.map((m, i) => ({ id: `${ch}-s${i}`, from: m.from, text: m.text, lfg: m.lfg || null, at: now - m.ago * M })),
]));

// Рядки для «живих» повідомлень у демо
export const CHAT_POOL = {
  world: [
    ['frostbyte', 'still need 1 for Valorant, Diamond'], ['lumen', 'who is up for Apex trios?'], ['marta', 'found my Helldivers crew, thx!'],
    ['artem', 'how does the rep system work here?'], ['nova', 'gl hf everyone'], ['vika', 'tank found, ty ❤️'],
  ],
  region: [
    ['yarik', 'Ktoś na CS2? UA/PL ok'], ['laska', 'Ще шукаємо 2 в Dota'], ['kotyk', 'Carry знайшли, дякую'],
    ['dnipro', 'Сьогодні стрімлю розбір демок о 20:00'], ['shrike', 'Apex — ще одне місце'],
  ],
  country: [
    ['bohdan', 'Залишилось одне місце в Helldivers'], ['sasha', 'Дякую за поради!'], ['nova', 'Хто на CS2 о 22:00?'],
    ['vika', 'Овервотч, хто хоче спокійно пограти?'], ['shrike', 'Wingman — вже знайшов, дякую'],
  ],
};

// Приватні діалоги (демо)
export const DMS_SEED = {
  nova: {
    unread: 2,
    messages: [
      { from: 'them', text: 'Привіт! Бачила твоє запрошення 🙂', ago: 180 },
      { from: 'me', text: 'Привіт! Premier сьогодні о 20:00?', ago: 176 },
      { from: 'system', kind: 'match', text: 'Гру домовлено · CS2 Premier · сьогодні 20:00', ago: 170 },
      { from: 'them', text: 'Беру entry, ти — рифл?', ago: 14 },
      { from: 'them', text: 'Discord кину перед грою', ago: 13 },
    ],
  },
  shrike: {
    unread: 0,
    messages: [
      { from: 'me', text: 'Дякую за гру! Додав у надійні', ago: 1500 },
      { from: 'them', text: 'Взаємно, го ще в п’ятницю', ago: 1490 },
    ],
  },
  kotyk: {
    unread: 1,
    messages: [
      { from: 'them', text: 'Deadlock ranked завтра? Мені потрібен carry', ago: 60 },
    ],
  },
};

export const DM_REPLIES = ['Ок, домовились 👍', 'Го!', 'Супер, тоді до зустрічі', 'Я онлайн після 19:00', 'Кидай інвайт 🙂', 'Пасує'];
export const QUICK_REPLIES = ['Го!', 'Сьогодні о 20:00?', 'Кидай Discord', 'Дякую за гру'];

export const seedDms = () => Object.fromEntries(Object.entries(DMS_SEED).map(([id, d]) => [id, {
  unread: d.unread,
  messages: d.messages.map((m, i) => ({ id: `${id}-s${i}`, from: m.from, kind: m.kind, text: m.text, at: now - m.ago * M })),
}]));
