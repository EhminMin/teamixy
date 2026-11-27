// Довідники (ігри, рівні, мови, теги) і демо-профілі, якими сервер наповнює нову базу.
import { getPlayer, getPlayerByNick } from '../state/registry.js';

export const GAMES = [
  { id: 'cs2', label: 'CS2', name: 'Counter-Strike 2', short: 'CS2', genre: 'FPS', hue: 28, modes: ['Premier', 'Competitive', 'Wingman', 'Casual'] },
  { id: 'valorant', label: 'Valorant', name: 'Valorant', short: 'VAL', genre: 'FPS', hue: 352, modes: ['Competitive', 'Unrated', 'Swiftplay'] },
  { id: 'dota2', label: 'Dota 2', name: 'Dota 2', short: 'D2', genre: 'MOBA', hue: 4, modes: ['Ranked', 'Unranked', 'Turbo'] },
  { id: 'lol', label: 'LoL', name: 'League of Legends', short: 'LoL', genre: 'MOBA', hue: 210, modes: ['Ranked Flex', 'Normal', 'ARAM'] },
  { id: 'deadlock', label: 'Deadlock', name: 'Deadlock', short: 'DL', genre: 'MOBA', hue: 38, modes: ['Ranked', 'Normal'] },
  { id: 'apex', label: 'Apex', name: 'Apex Legends', short: 'APX', genre: 'FPS', hue: 0, modes: ['Ranked', 'Trios', 'Duos'] },
  { id: 'ow2', label: 'OW 2', name: 'Overwatch 2', short: 'OW2', genre: 'FPS', hue: 24, modes: ['Competitive', 'Quick Play'] },
  { id: 'helldivers', label: 'Helldivers 2', name: 'Helldivers 2', short: 'HD2', genre: 'Кооператив', hue: 48, modes: ['Місії', 'Операції'] },
];
export const gameById = Object.fromEntries(GAMES.map((g) => [g.id, g]));

export const LEVELS = [
  { v: 1, label: 'Новачок' },
  { v: 2, label: 'Середній' },
  { v: 3, label: 'Досвідчений' },
  { v: 4, label: 'Високий' },
  { v: 5, label: 'Експерт' },
];
export const levelLabel = (v) => LEVELS.find((l) => l.v === v)?.label ?? '—';

export const GOALS = [
  { id: 'ranked', label: 'Рейтингова', short: 'Рейтинг' },
  { id: 'casual', label: 'Казуальна', short: 'Казуал' },
];
export const goalLabel = (g) => (g === 'both' ? 'Рейтинг і казуал' : GOALS.find((x) => x.id === g)?.label ?? '—');

export const LANGS = [
  { id: 'uk', label: 'Українська', short: 'UA' },
  { id: 'en', label: 'English', short: 'EN' },
  { id: 'pl', label: 'Polski', short: 'PL' },
  { id: 'de', label: 'Deutsch', short: 'DE' },
];
export const langShort = (id) => LANGS.find((l) => l.id === id)?.short ?? id.toUpperCase();
export const langLabel = (id) => LANGS.find((l) => l.id === id)?.label ?? id;

export const SLOTS = [
  { id: 'morning', label: 'Ранок', range: '08–12' },
  { id: 'day', label: 'День', range: '12–18' },
  { id: 'evening', label: 'Вечір', range: '18–22' },
  { id: 'night', label: 'Ніч', range: '22–02' },
];
export const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

export const STYLES = ['Командний', 'Спокійний', 'Агресивний', 'Стратег', 'Шотколер', 'Підтримка', 'Позитивний', 'Тихий гравець', 'Навчаю новачків'];

export const REVIEW_TAGS_POS = ['Без токсичності', 'Пунктуальний', 'Грає на команду', 'Добра комунікація', 'Сильний гравець', 'Допомагав порадами'];
export const REVIEW_TAGS_NEG = ['Токсична поведінка', 'Не прийшов вчасно', 'Покинув гру', 'Не йшов на контакт'];

const H = 3600e3, D = 24 * H;
const now = Date.now();

// Будні вечори + вихідні (зручний шаблон розкладу)
const sched = (days, slots) => Object.fromEntries(days.map((d) => [d, slots]));
const WEEKDAYS = [0, 1, 2, 3, 4];
const ALL = [0, 1, 2, 3, 4, 5, 6];

const r = (author, rating, tags, text, daysAgo, game) => ({
  id: `${author}-${daysAgo}-${rating}`,
  author, rating, tags, text, date: now - daysAgo * D, game,
});

export const PLAYERS = [
  {
    id: 'nova', nick: 'n0va', name: 'Олена', hue: 188, age: 20, region: 'EU East', status: 'online',
    langs: ['uk', 'en'], mic: true, goal: 'ranked', styles: ['Командний', 'Шотколер', 'Спокійний'],
    games: [{ id: 'cs2', rank: 'Premier 14 200', level: 4, roles: ['Entry', 'IGL'] }, { id: 'valorant', rank: 'Platinum 2', level: 3, roles: ['Controller'] }],
    schedule: { ...sched(WEEKDAYS, ['evening']), ...sched([5, 6], ['day', 'evening', 'night']) },
    bio: 'Граю Premier щовечора. Шукаю стабільний стак на 3–5 людей, люблю розбирати раунди після гри.',
    discord: 'n0va.ua', gamesTogether: 3,
    records: [
      { id: 'r1', title: 'Clutch 1v3 на Mirage', kind: 'link', url: 'https://youtu.be/', game: 'cs2', date: now - 5 * D },
      { id: 'r2', title: 'Premier, Ancient 13:9', kind: 'file', url: 'ancient_premier.dem', size: '48 МБ', game: 'cs2', date: now - 9 * D },
    ],
    reviews: [
      r('kotyk', 5, ['Без токсичності', 'Добра комунікація'], 'Чіткі колли, ніхто не кричав навіть при 3:9. Затягнули.', 2, 'cs2'),
      r('shrike', 5, ['Грає на команду', 'Пунктуальний'], 'Прийшла рівно о 20:00, як домовлялись.', 6, 'cs2'),
      r('frostbyte', 4, ['Сильний гравець'], 'Сильна гра, але трохи забагато фідбеку посеред раунду :)', 12, 'valorant'),
      r('marta_gg', 5, ['Без токсичності', 'Допомагав порадами'], '', 20, 'cs2'),
    ],
  },
  {
    id: 'kotyk', nick: 'kotyk_ua', name: 'Андрій', hue: 32, age: 19, region: 'EU East', status: 'ingame',
    langs: ['uk'], mic: true, goal: 'casual', styles: ['Позитивний', 'Підтримка'],
    games: [{ id: 'deadlock', rank: 'Ritualist 3', level: 3, roles: ['Support'] }, { id: 'cs2', rank: 'Premier 11 800', level: 3, roles: ['Support'] }],
    schedule: sched(ALL, ['evening', 'night']),
    bio: 'Граю для фану, але якщо рейтинг — то з головою. Завжди з мікрофоном.',
    discord: 'kotyk_ua', gamesTogether: 1,
    records: [],
    reviews: [
      r('n0va', 5, ['Без токсичності', 'Добра комунікація'], 'Найпозитивніший сапорт, якого бачила.', 3, 'cs2'),
      r('laska', 4, ['Грає на команду'], '', 10, 'deadlock'),
    ],
  },
  {
    id: 'frostbyte', nick: 'FrostByte', name: 'Денис', hue: 205, age: 22, region: 'EU West', status: 'online',
    langs: ['uk', 'en', 'pl'], mic: true, goal: 'ranked', styles: ['Стратег', 'Шотколер'],
    games: [{ id: 'valorant', rank: 'Diamond 1', level: 4, roles: ['Initiator', 'IGL'] }, { id: 'ow2', rank: 'Master 4', level: 4, roles: ['Tank'] }],
    schedule: { ...sched(WEEKDAYS, ['night']), ...sched([5, 6], ['evening', 'night']) },
    bio: 'Живу у Вроцлаві, граю на EU West. Шукаю дуо для Competitive, розбираю VOD-и.',
    discord: 'frostbyte#2207', gamesTogether: 0,
    records: [{ id: 'r3', title: 'Ascent attack — VOD', kind: 'link', url: 'https://youtu.be/', game: 'valorant', date: now - 3 * D }],
    reviews: [
      r('n0va', 4, ['Сильний гравець', 'Добра комунікація'], 'Дуже структурований, грає від утиліти.', 12, 'valorant'),
      r('dnipro_sniper', 5, ['Пунктуальний', 'Допомагав порадами'], 'Розібрав мої помилки після гри — топ.', 25, 'valorant'),
      r('vika', 5, ['Без токсичності'], '', 31, 'ow2'),
    ],
  },
  {
    id: 'laska', nick: 'Laska', name: 'Софія', hue: 280, age: null, region: 'EU East', status: 'away',
    langs: ['uk', 'en'], mic: true, goal: 'both', styles: ['Підтримка', 'Спокійний', 'Навчаю новачків'],
    games: [{ id: 'dota2', rank: 'Legend 3', level: 3, roles: ['Pos 5'] }, { id: 'deadlock', rank: 'Arcanist 1', level: 2, roles: ['Support'] }],
    schedule: { ...sched([1, 3], ['evening']), ...sched([5, 6], ['day', 'evening']) },
    bio: 'Пятірка з досвідом. Спокійно пояснюю, не тільтую.',
    discord: 'laska.dota', gamesTogether: 0,
    records: [{ id: 'r4', title: 'Матч 7834512 (Dotabuff)', kind: 'link', url: 'https://www.dotabuff.com/', game: 'dota2', date: now - 7 * D, unavailable: true }],
    reviews: [r('artem_d2', 5, ['Без токсичності', 'Допомагав порадами'], 'Ідеальний сапорт для нашого стаку.', 4, 'dota2')],
  },
  {
    id: 'shrike', nick: 'shrike', name: 'Максим К.', hue: 12, age: 18, region: 'EU East', status: 'online',
    langs: ['uk'], mic: true, goal: 'ranked', styles: ['Агресивний', 'Командний'],
    games: [{ id: 'cs2', rank: 'Premier 12 900', level: 3, roles: ['Entry'] }, { id: 'apex', rank: 'Diamond IV', level: 4, roles: ['Fragger'] }],
    schedule: sched(ALL, ['evening']),
    bio: 'Ентрі-фрагер. Хочу знайти 2–3 людей на регулярний Premier.',
    discord: 'shrike.cs', gamesTogether: 2,
    records: [],
    reviews: [
      r('n0va', 5, ['Грає на команду'], '', 6, 'cs2'),
      r('kotyk_ua', 4, ['Сильний гравець'], 'Інколи заходить сам, але фрагає.', 15, 'cs2'),
    ],
  },
  {
    id: 'dnipro', nick: 'dnipro_sniper', name: 'Ігор', hue: 220, age: 24, region: 'EU East', status: 'offline', lastSeen: now - 5 * H,
    langs: ['uk', 'en'], mic: true, goal: 'ranked', styles: ['Стратег', 'Спокійний'],
    games: [{ id: 'cs2', rank: 'Premier 17 400', level: 5, roles: ['AWP'] }, { id: 'valorant', rank: 'Ascendant 2', level: 5, roles: ['Sentinel'] }],
    schedule: { ...sched(WEEKDAYS, ['night']), ...sched([5, 6], ['night']) },
    bio: 'AWP-гравець, граю пізно ввечері. Цінуємо тишу в раунді й чіткі колли.',
    discord: 'dnipro.sniper', gamesTogether: 1,
    records: [{ id: 'r5', title: 'Premier 4K, Nuke', kind: 'link', url: 'https://youtu.be/', game: 'cs2', date: now - 2 * D }],
    reviews: [
      r('frostbyte', 5, ['Сильний гравець', 'Без токсичності'], '', 25, 'valorant'),
      r('shrike', 5, ['Добра комунікація'], 'Дуже спокійний, навіть коли програємо.', 18, 'cs2'),
      r('vika', 5, ['Пунктуальний'], '', 40, 'cs2'),
      r('kotyk_ua', 4, ['Сильний гравець'], '', 44, 'cs2'),
    ],
  },
  {
    id: 'vika', nick: 'vika.exe', name: 'Вікторія', hue: 320, age: 21, region: 'EU East', status: 'online',
    langs: ['uk', 'en'], mic: false, goal: 'casual', styles: ['Тихий гравець', 'Підтримка'],
    games: [{ id: 'ow2', rank: 'Gold 1', level: 2, roles: ['Support'] }, { id: 'helldivers', rank: 'Рівень 72', level: 3, roles: ['Підтримка'] }],
    schedule: { ...sched(WEEKDAYS, ['day', 'evening']) },
    bio: 'Без мікрофона, але завжди пінгую. Коопи і казуал.',
    discord: 'vika.exe', gamesTogether: 0,
    records: [],
    reviews: [r('FrostByte', 5, ['Грає на команду'], 'Без мікро, але пінги ідеальні.', 31, 'ow2')],
  },
  {
    id: 'bohdan', nick: 'Bohdan_AP', name: 'Богдан', hue: 150, age: 26, region: 'EU East', status: 'online',
    langs: ['uk'], mic: true, goal: 'casual', styles: ['Позитивний', 'Навчаю новачків'],
    games: [{ id: 'apex', rank: 'Platinum II', level: 4, roles: ['Scout'] }, { id: 'helldivers', rank: 'Рівень 110', level: 4, roles: ['Штурмовик'] }],
    schedule: { ...sched(WEEKDAYS, ['evening']), ...sched([5, 6], ['morning', 'day']) },
    bio: 'Rock and Stone! Беру новачків у Deep Dive, все поясню.',
    discord: 'bohdan.apex', gamesTogether: 0,
    records: [],
    reviews: [
      r('vika.exe', 5, ['Допомагав порадами', 'Без токсичності'], 'Терплячий і веселий.', 8, 'helldivers'),
      r('marta_gg', 5, ['Добра комунікація'], '', 19, 'apex'),
    ],
  },
  {
    id: 'marta', nick: 'marta_gg', name: 'Марта', hue: 340, age: 19, region: 'EU East', status: 'ingame',
    langs: ['uk', 'pl'], mic: true, goal: 'ranked', styles: ['Командний', 'Позитивний'],
    games: [{ id: 'cs2', rank: 'Premier 13 100', level: 4, roles: ['Support', 'Lurk'] }, { id: 'lol', rank: 'Gold II', level: 3, roles: ['Mid'] }],
    schedule: sched(ALL, ['evening']),
    bio: 'Студентка, граю ввечері. Ціную команду, яка не здається.',
    discord: 'marta.gg', gamesTogether: 0,
    records: [{ id: 'r6', title: 'Inferno B-site retake', kind: 'link', url: 'https://youtu.be/', game: 'cs2', date: now - 11 * D }],
    reviews: [r('n0va', 5, ['Без токсичності'], '', 20, 'cs2'), r('Bohdan_AP', 4, ['Добра комунікація'], '', 19, 'apex')],
  },
  {
    id: 'toxic', nick: 'RushB_King', name: 'Павло', hue: 0, age: 17, region: 'EU East', status: 'online',
    langs: ['uk', 'en'], mic: true, goal: 'ranked', styles: ['Агресивний'],
    games: [{ id: 'cs2', rank: 'Premier 12 100', level: 3, roles: ['Entry'] }],
    schedule: sched(ALL, ['evening', 'night']),
    bio: 'Тільки вперед.',
    discord: 'rushbking', gamesTogether: 0,
    records: [],
    reviews: [
      r('marta_gg', 2, ['Токсична поведінка'], 'Кричав на команду після першого ж програного раунду.', 9, 'cs2'),
      r('shrike', 3, ['Сильний гравець', 'Не йшов на контакт'], '', 14, 'cs2'),
      r('kotyk_ua', 2, ['Покинув гру'], '', 22, 'cs2'),
    ],
  },
  {
    id: 'lumen', nick: 'Lumen', name: 'Тарас', hue: 190, age: null, region: 'EU West', status: 'offline', lastSeen: now - 2 * D,
    langs: ['en', 'de'], mic: true, goal: 'ranked', styles: ['Стратег'],
    games: [{ id: 'lol', rank: 'Platinum IV', level: 4, roles: ['Jungle'] }, { id: 'dota2', rank: 'Ancient 2', level: 4, roles: ['Pos 3'] }],
    schedule: { ...sched([4, 5, 6], ['night']) },
    bio: 'Jungle main. English / Deutsch.',
    discord: 'lumen.jg', gamesTogether: 0,
    records: [],
    reviews: [],
  },
  {
    id: 'artem', nick: 'artem_d2', name: 'Артем', hue: 260, age: 19, region: 'EU East', status: 'online',
    langs: ['uk'], mic: true, goal: 'ranked', styles: ['Командний', 'Стратег'],
    games: [{ id: 'dota2', rank: 'Ancient 4', level: 4, roles: ['Pos 2'] }],
    schedule: sched(ALL, ['evening']),
    bio: 'Маємо постійний стак, шукаємо п’ятого на вечір.',
    discord: 'artem.d2', gamesTogether: 0,
    records: [],
    reviews: [r('Laska', 5, ['Пунктуальний'], '', 4, 'dota2'), r('Lumen', 4, ['Сильний гравець'], '', 16, 'dota2')],
  },
  {
    id: 'yarik', nick: 'yarik', name: 'Ярослав', hue: 100, age: 18, region: 'EU East', status: 'online',
    langs: ['uk'], mic: false, goal: 'casual', styles: ['Тихий гравець'],
    games: [{ id: 'deadlock', rank: 'Initiate 2', level: 1, roles: ['Carry'] }, { id: 'cs2', rank: 'Premier 6 300', level: 1, roles: ['Rifler'] }],
    schedule: { ...sched([5, 6], ['day', 'evening']) },
    bio: 'Новачок у Deadlock, вчуся.',
    discord: 'yarik.dl', gamesTogether: 0,
    records: [],
    reviews: [],
  },
  {
    id: 'sasha', nick: 'Sasha_Apex', name: 'Олександра', hue: 15, age: 23, region: 'EU East', status: 'away',
    langs: ['uk', 'en'], mic: true, goal: 'ranked', styles: ['Агресивний', 'Шотколер'],
    games: [{ id: 'apex', rank: 'Master', level: 5, roles: ['IGL'] }],
    schedule: { ...sched(WEEKDAYS, ['evening', 'night']) },
    bio: 'IGL у ранкеді, шукаю тріо на сезон.',
    discord: 'sasha.apex', gamesTogether: 0,
    records: [{ id: 'r7', title: '20 kill badge', kind: 'link', url: 'https://youtu.be/', game: 'apex', date: now - 6 * D }],
    reviews: [r('shrike', 5, ['Добра комунікація', 'Сильний гравець'], 'Найкращий IGL, з яким грав.', 13, 'apex')],
  },
];
// Пошук серед гравців, отриманих із сервера
export const playerById = (id) => getPlayer(id);
export const playerByNick = (nick) => getPlayerByNick(nick);

// Профіль поточного користувача (персона «Максим» з лаб. № 2)
export const ME_DEFAULT = {
  nick: 'maks_fps',
  name: 'Максим',
  hue: 186,
  age: 18,
  showAge: false,
  region: 'EU East',
  langs: ['uk', 'en'],
  mic: true,
  goal: 'ranked',
  styles: ['Командний', 'Спокійний'],
  games: [
    { id: 'cs2', rank: 'Premier 13 000', level: 3, roles: ['Rifler'] },
    { id: 'deadlock', rank: 'Ritualist 1', level: 3, roles: ['Carry'] },
  ],
  schedule: { ...sched(WEEKDAYS, ['evening']), ...sched([5, 6], ['day', 'evening']) },
  bio: 'Студент, граю CS2 і Deadlock майже щовечора. Шукаю людей свого рівня без токсичності.',
  discord: 'maks_fps',
  records: [
    { id: 'm1', title: 'Premier, Dust2 — хайлайти', kind: 'link', url: 'https://youtu.be/', game: 'cs2', date: now - 4 * D },
    { id: 'm2', title: 'Clutch 1v3, Mirage', kind: 'file', size: '48 МБ', url: '', game: 'cs2', date: now - 9 * D },
  ],
  photo: null,
  color: '#0a99b8',
  notifications: { invites: true, reminders: true, reviews: true, news: false },
};

const min = 60e3;
export const INVITES_DEFAULT = [
  { id: 'i1', dir: 'in', player: 'frostbyte', game: 'valorant', mode: 'Competitive', time: 'today-21:00', message: 'Привіт! Бачу, ти теж граєш вечорами. Дуо в Competitive?', status: 'pending', createdAt: now - 4 * min },
  { id: 'i2', dir: 'in', player: 'marta', game: 'cs2', mode: 'Premier', time: 'today-20:00', message: 'Збираємо стак на Premier, бракує одного рифлера.', status: 'pending', createdAt: now - 9 * min },
  { id: 'i3', dir: 'out', player: 'shrike', game: 'cs2', mode: 'Premier', time: 'today-20:30', message: 'Го Premier о 20:30?', status: 'pending', createdAt: now - 6 * min },
  { id: 'i4', dir: 'out', player: 'dnipro', game: 'cs2', mode: 'Premier', time: 'today-22:00', message: '', status: 'accepted', createdAt: now - 3 * H, decidedAt: now - 2.5 * H },
  { id: 'i5', dir: 'in', player: 'toxic', game: 'cs2', mode: 'Competitive', time: 'now', message: 'го', status: 'declined', createdAt: now - 26 * H, decidedAt: now - 25 * H },
];

export const MATCHES_DEFAULT = [
  { id: 'g1', player: 'nova', game: 'cs2', mode: 'Premier', playedAt: now - 20 * H, result: 'Перемога 13:9', review: null },
  { id: 'g2', player: 'kotyk', game: 'deadlock', mode: 'Normal', playedAt: now - 30 * H, result: 'Поразка', review: null },
  { id: 'g3', player: 'shrike', game: 'cs2', mode: 'Premier', playedAt: now - 3 * D, result: 'Перемога 13:11', review: { rating: 5, tags: ['Грає на команду'], text: '' } },
  { id: 'g4', player: 'dnipro', game: 'cs2', mode: 'Premier', playedAt: now - 4 * D, result: 'Поразка 10:13', review: null },
];

export const REVIEW_WINDOW_H = 48;
export const INVITE_TIMEOUT_MIN = 15;
