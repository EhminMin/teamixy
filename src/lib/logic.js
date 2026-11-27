import { SLOTS, DAYS, gameById, langShort, goalLabel, levelLabel, REVIEW_WINDOW_H, INVITE_TIMEOUT_MIN } from '../data/demo.js';

export const todayIdx = () => (new Date().getDay() + 6) % 7;
export const currentSlot = () => {
  const h = new Date().getHours();
  if (h >= 8 && h < 12) return 'morning';
  if (h >= 12 && h < 18) return 'day';
  if (h >= 18 && h < 22) return 'evening';
  return 'night';
};

export function reputation(player) {
  const list = player.reviews || [];
  if (!list.length) return { avg: 0, count: 0, positive: 0, tags: [], isNew: true };
  const sum = list.reduce((s, r) => s + r.rating, 0);
  const tags = {};
  list.forEach((r) => r.tags.forEach((t) => (tags[t] = (tags[t] || 0) + 1)));
  return {
    avg: Math.round((sum / list.length) * 10) / 10,
    count: list.length,
    positive: Math.round((list.filter((r) => r.rating >= 4).length / list.length) * 100),
    tags: Object.entries(tags).sort((a, b) => b[1] - a[1]),
    isNew: false,
  };
}

export const DEFAULT_FILTERS = {
  mode: 'detailed',
  game: 'cs2',
  gameMode: 'any',
  goal: 'any',
  when: 'evening', // now | evening | pick
  pickDay: todayIdx(),
  pickSlot: 'evening',
  levelMin: null, // null → «мій рівень ±1»
  levelMax: null,
  langs: [],      // [] → мови з мого профілю
  mic: 'any',     // any | required
  styles: [],
  minRep: 0,
  onlineOnly: false,
  useAge: false,
  ageMin: 16,
  ageMax: 30,
};

export function myLevel(me, gameId) {
  return me.games.find((g) => g.id === gameId)?.level ?? 2;
}

export function resolvedFilters(f, me) {
  const lvl = myLevel(me, f.game);
  return {
    ...f,
    levelMin: f.levelMin ?? Math.max(1, lvl - 1),
    levelMax: f.levelMax ?? Math.min(5, lvl + 1),
    langs: f.langs.length ? f.langs : me.langs,
  };
}

function timeOk(p, f) {
  if (f.when === 'now') return p.status === 'online' || p.status === 'ingame' || (p.schedule[todayIdx()] || []).includes(currentSlot());
  if (f.when === 'evening') return (p.schedule[todayIdx()] || []).includes('evening');
  return (p.schedule[f.pickDay] || []).includes(f.pickSlot);
}

// Критерії «збігу» — видно ДО першої гри (момент істини з CJM)
export function fitFor(p, rf) {
  const g = p.games.find((x) => x.id === rf.game);
  const rep = reputation(p);
  const items = [
    { key: 'level', label: 'Рівень', ok: !!g && g.level >= rf.levelMin && g.level <= rf.levelMax, detail: g ? `${levelLabel(g.level)} · ${g.rank}` : 'Не грає в цю гру' },
    { key: 'goal', label: 'Мета гри', ok: rf.goal === 'any' || p.goal === 'both' || p.goal === rf.goal, detail: goalLabel(p.goal) },
    { key: 'lang', label: 'Мова', ok: p.langs.some((l) => rf.langs.includes(l)), detail: p.langs.map(langShort).join(', ') },
    { key: 'mic', label: 'Мікрофон', ok: p.mic, detail: p.mic ? 'Є мікрофон' : 'Без мікрофона' },
    { key: 'time', label: 'Час', ok: timeOk(p, rf), detail: scheduleSummary(p.schedule) },
    { key: 'rep', label: 'Репутація', ok: rep.isNew || rep.avg >= 4, detail: rep.isNew ? 'Новий гравець, ще без відгуків' : `${rep.avg.toFixed(1)} з 5 · ${rep.count} відг.` },
  ];
  const score = items.reduce((s, i) => s + (i.ok ? (i.soft ? 0.5 : 1) : 0), 0);
  return { items, score, total: items.length };
}

// Жорсткі фільтри — повертає ключі фільтрів, які гравець НЕ проходить
export function failedFilters(p, rf) {
  const fails = [];
  const g = p.games.find((x) => x.id === rf.game);
  if (!g) return ['game'];
  if (rf.gameMode !== 'any' && !gameById[rf.game].modes.includes(rf.gameMode)) fails.push('gameMode');
  if (g.level < rf.levelMin || g.level > rf.levelMax) fails.push('level');
  if (rf.goal !== 'any' && p.goal !== 'both' && p.goal !== rf.goal) fails.push('goal');
  if (!p.langs.some((l) => rf.langs.includes(l))) fails.push('langs');
  if (rf.mic === 'required' && !p.mic) fails.push('mic');
  if (!timeOk(p, rf)) fails.push('when');
  if (rf.mode === 'detailed') {
    if (rf.styles.length && !rf.styles.some((s) => p.styles.includes(s))) fails.push('styles');
    const rep = reputation(p);
    if (rf.minRep > 0 && (rep.isNew || rep.avg < rf.minRep)) fails.push('minRep');
    if (rf.onlineOnly && !(p.status === 'online' || p.status === 'ingame')) fails.push('onlineOnly');
    if (rf.useAge && (p.age == null || p.age < rf.ageMin || p.age > rf.ageMax)) fails.push('age');
  }
  return fails;
}

export function search(players, filters, me, blocked = []) {
  const rf = resolvedFilters(filters, me);
  const pool = players.filter((p) => !blocked.includes(p.id));
  const results = pool
    .filter((p) => failedFilters(p, rf).length === 0)
    .map((p) => ({ player: p, fit: fitFor(p, rf), rep: reputation(p) }));
  // Підказки для порожнього стану: що буде, якщо зняти один фільтр
  const suggestions = [];
  if (results.length < 3) {
    const keys = ['level', 'goal', 'langs', 'mic', 'when', 'styles', 'minRep', 'onlineOnly', 'age', 'gameMode'];
    keys.forEach((k) => {
      const n = pool.filter((p) => {
        const f = failedFilters(p, rf);
        return f.length === 1 && f[0] === k;
      }).length;
      if (n > 0) suggestions.push({ key: k, gain: n });
    });
    suggestions.sort((a, b) => b.gain - a.gain);
    // Якщо жоден окремий фільтр не допомагає — шукаємо пари фільтрів
    if (!suggestions.length) {
      const pairs = [];
      keys.forEach((a, i) => keys.slice(i + 1).forEach((b) => {
        const n = pool.filter((p) => {
          const f = failedFilters(p, rf);
          return f.length > 0 && f.length <= 2 && f.every((k) => k === a || k === b);
        }).length;
        if (n > 0) pairs.push({ key: a, key2: b, gain: n });
      }));
      pairs.sort((x, y) => y.gain - x.gain);
      suggestions.push(...pairs.slice(0, 2));
    }
  }
  return { results, suggestions, rf };
}

export function sortResults(list, sort) {
  const a = [...list];
  const on = (p) => (p.status === 'online' ? 2 : p.status === 'ingame' ? 1 : 0);
  if (sort === 'rep') a.sort((x, y) => y.rep.avg - x.rep.avg || y.rep.count - x.rep.count);
  else if (sort === 'online') a.sort((x, y) => on(y.player) - on(x.player) || y.fit.score - x.fit.score);
  else a.sort((x, y) => y.fit.score - x.fit.score || y.rep.avg - x.rep.avg);
  return a;
}

export function scheduleSummary(schedule) {
  // Групуємо дні з однаковими слотами: «Будні · вечір · Вихідні · день, вечір»
  const groups = new Map();
  Object.keys(schedule).map(Number).sort().forEach((d) => {
    const key = SLOTS.filter((s) => (schedule[d] || []).includes(s.id)).map((s) => s.id).join(',');
    if (!key) return;
    groups.set(key, [...(groups.get(key) || []), d]);
  });
  const dayLabel = (days) => {
    const j = days.join(',');
    return days.length === 7 ? 'Щодня' : j === '0,1,2,3,4' ? 'Будні' : j === '5,6' ? 'Вихідні' : days.map((d) => DAYS[d]).join(' ');
  };
  return [...groups.entries()].map(([key, days]) => `${dayLabel(days)} · ${SLOTS.filter((s) => key.split(',').includes(s.id)).map((s) => s.label.toLowerCase()).join(', ')}`).join(' · ');
}

export function daysAgo(ts) {
  const d = Math.max(0, Math.round((Date.now() - ts) / 864e5));
  if (d === 0) return 'сьогодні';
  if (d === 1) return 'вчора';
  const a = d % 10, b = d % 100;
  const w = a === 1 && b !== 11 ? 'день' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'дні' : 'днів';
  return `${d} ${w} тому`;
}

// Час гри: 'now' або мітка часу (мс). Підтримуються й старі рядки виду 'today-20:00'.
export function timeLabel(t) {
  if (!t || t === 'now') return 'Зараз';
  if (typeof t === 'string') {
    const [d, hm] = t.split('-');
    if (d === 'today') return `Сьогодні о ${hm}`;
    if (d === 'tomorrow') return `Завтра о ${hm}`;
    return t;
  }
  const d = new Date(t), n = new Date();
  const hm = d.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
  const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(d) - day(n)) / 864e5);
  if (diff === 0) return `Сьогодні о ${hm}`;
  if (diff === 1) return `Завтра о ${hm}`;
  if (diff === -1) return `Вчора о ${hm}`;
  return `${d.toLocaleDateString('uk-UA', { weekday: 'short', day: 'numeric', month: 'short' })} о ${hm}`;
}

// Варіанти часу для запрошення: найближчі «круглі» години сьогодні + завтра ввечері
export function timeOptions(extra = []) {
  const n = new Date();
  const opts = [{ value: 'now', label: 'Зараз' }];
  const add = (dayOffset, h, m = 0) => {
    const d = new Date(n.getFullYear(), n.getMonth(), n.getDate() + dayOffset, h, m);
    if (d.getTime() > Date.now() + 10 * 60e3) opts.push({ value: String(d.getTime()), label: timeLabel(d.getTime()) });
  };
  [18, 19, 20, 21, 22, 23].forEach((h) => add(0, h));
  [12, 16, 18, 20, 21, 22].forEach((h) => add(1, h));
  [18, 20].forEach((h) => add(2, h));
  extra.forEach((v) => { if (!opts.some((o) => o.value === String(v))) opts.push({ value: String(v), label: timeLabel(Number(v)) }); });
  return opts;
}

export function ago(ts) {
  const diff = Date.now() - ts;
  const m = Math.round(diff / 60e3);
  if (m < 1) return 'щойно';
  if (m < 60) return `${m} хв тому`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} год тому`;
  const d = Math.round(h / 24);
  if (d === 1) return 'вчора';
  if (d < 7) return `${d} дн. тому`;
  return new Date(ts).toLocaleDateString('uk-UA', { day: 'numeric', month: 'short' });
}

export const reviewOpen = (match) => !match.review && !match.notPlayed && Date.now() - match.playedAt < REVIEW_WINDOW_H * 3600e3;
export const reviewExpired = (match) => !match.review && !match.notPlayed && Date.now() - match.playedAt >= REVIEW_WINDOW_H * 3600e3;

export function inviteState(inv) {
  if (inv.status !== 'pending') return inv.status;
  // На запрошення відповідають протягом 15 хв (однаково для обох сторін)
  if (Date.now() - inv.createdAt > INVITE_TIMEOUT_MIN * 60e3) return 'expired';
  return 'pending';
}
export const inviteLeftMs = (inv) => Math.max(0, INVITE_TIMEOUT_MIN * 60e3 - (Date.now() - inv.createdAt));

// Валідація нікнейму: латиниця, кирилиця (включно з ґ, є, і, ї та апострофом), цифри, _ . -
// (врахована проблема з лаб. № 1 — хибна помилка на українських літерах)
export function validateNick(v) {
  const s = v.trim();
  if (!s) return 'Вкажіть нікнейм — за ним вас знаходитимуть інші гравці';
  if (s.length < 3) return 'Мінімум 3 символи';
  if (s.length > 20) return 'Максимум 20 символів';
  if (!/^[A-Za-zА-Яа-яҐґЄєІіЇїЁё0-9_.\-'’ʼ]+$/.test(s)) return 'Можна літери (латиниця або кирилиця), цифри та символи _ . - \'';
  return null;
}
export function validateDiscord(v) {
  const s = v.trim();
  if (!s) return 'Discord-тег потрібен, щоб тіммейти могли написати вам після домовленості';
  if (!/^[a-z0-9_.]{2,32}(#\d{4})?$/i.test(s)) return 'Формат: 2–32 символи (латиниця, цифри, _ та .), напр. maks_fps';
  return null;
}
export function validateUrl(v) {
  const s = v.trim();
  if (!s) return 'Вставте посилання на запис';
  try {
    const u = new URL(s);
    if (!/^https?:$/.test(u.protocol)) throw 0;
    return null;
  } catch {
    return 'Посилання має починатися з https:// (YouTube, Twitch, Dotabuff тощо)';
  }
}
export function validateAge(v) {
  if (v === '' || v == null) return null;
  const n = Number(v);
  if (!Number.isInteger(n)) return 'Вкажіть ціле число';
  if (n < 13 || n > 99) return 'Вік — від 13 до 99 років';
  return null;
}
