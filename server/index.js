import express from 'express';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { q, one, all, tx, migrate } from './db.js';
import { seedDemo } from './seed.js';
import { sendMail, mailMode, resetEmail, passwordChangedEmail } from './mailer.js';
import { GAMES, gameById, LANGS, STYLES, SLOTS, REVIEW_TAGS_POS, REVIEW_TAGS_NEG, REVIEW_WINDOW_H, INVITE_TIMEOUT_MIN } from '../src/data/demo.js';
import { ITEMS, itemById, ECONOMY, rollItem } from '../src/data/cosmetics.js';
import { CHANNELS, DM_REPLIES } from '../src/data/chat.js';
import { validateNick, validateDiscord, validateAge, validateUrl } from '../src/lib/logic.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROD = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 3000;
const COOKIE = 'tmx_session';
const SESSION_DAYS = 30;
const H = 3600e3;
const RESET_MIN = 60;

// Адреса сайту для посилань у листах. На Render RENDER_EXTERNAL_URL задається автоматично.
const siteUrl = (req) => (process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
const mailLater = (to, msg) => sendMail({ to, ...msg }).catch((e) => console.error('Лист не надіслано:', e.message));

/* ---------------- Утиліти ---------------- */
const uid = (p) => p + crypto.randomBytes(6).toString('hex');
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const now = () => Date.now();
const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
const fail = (status, message) => { throw new HttpError(status, message); };
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Простий обмежувач частоти запитів у памʼяті
const buckets = new Map();
function limit(key, max, windowMs) {
  const t = now();
  const b = buckets.get(key);
  if (!b || b.reset < t) { buckets.set(key, { n: 1, reset: t + windowMs }); return; }
  if (++b.n > max) fail(429, 'Забагато спроб. Зачекайте трохи й спробуйте ще раз.');
}
setInterval(() => { const t = now(); for (const [k, b] of buckets) if (b.reset < t) buckets.delete(k); }, 60e3).unref();

/* ---------------- Сесії ---------------- */
async function createSession(res, userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  await q('INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, now() + $3::interval)', [sha(token), userId, `${SESSION_DAYS} days`]);
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: PROD, maxAge: SESSION_DAYS * 24 * H, path: '/' });
}
async function auth(req, _res, next) {
  const token = req.cookies?.[COOKIE];
  if (token) {
    const s = await one('SELECT user_id FROM sessions WHERE id = $1 AND expires_at > now()', [sha(token)]);
    if (s) req.userId = s.user_id;
  }
  next();
}
const needUser = (req, _res, next) => (req.userId ? next() : next(new HttpError(401, 'Потрібно увійти')));

/* ---------------- Статуси й видимість ---------------- */
function statusOf(u, ingame) {
  if (u.is_demo) return { status: u.demo_status || 'offline', lastSeen: u.last_seen };
  const seen = u.last_seen ? now() - u.last_seen : Infinity;
  if (ingame.has(u.id) && seen < 15 * 60e3) return { status: 'ingame' };
  if (seen < 2 * 60e3) return { status: 'online' };
  if (seen < 15 * 60e3) return { status: 'away' };
  return { status: 'offline', lastSeen: u.last_seen };
}
const photoUrl = (u) => (u.photo ? `/api/photo/${u.id}?v=${u.photo_version}` : null);
const isOn = (s) => s === 'online' || s === 'ingame';

function inviteView(i, me) {
  const out = i.from_user === me;
  return {
    id: i.id, dir: out ? 'out' : 'in', player: out ? i.to_user : i.from_user,
    game: i.game, mode: i.mode, time: i.is_now ? 'now' : i.scheduled_at, scheduledAt: i.scheduled_at,
    message: i.message, status: i.status, reason: i.reason, countered: i.countered,
    createdAt: i.created_at, decidedAt: i.decided_at, shareDiscord: i.share_discord,
  };
}

/* ---------------- Повний стан для поточного користувача ---------------- */
async function buildState(me) {
  const [users, reviews, myInvites, myMatches, rel, blk, dms, chat, ingameRows] = await Promise.all([
    all('SELECT id, is_demo, demo_status, nick, name, age, show_age, region, langs, mic, goal, styles, games, schedule, bio, discord, records, photo IS NOT NULL AS photo, photo_version, color, hue, look, last_seen, email, (password_hash IS NOT NULL) AS has_password, notifications, coins, inventory, last_free_spin, spins FROM users'),
    all('SELECT id, match_id, author_id, author_nick, target_id, rating, tags, text, game, created_at FROM reviews WHERE rating IS NOT NULL ORDER BY created_at DESC'),
    all('SELECT * FROM invites WHERE from_user = $1 OR to_user = $1 ORDER BY created_at DESC LIMIT 200', [me]),
    all('SELECT m.*, r.rating, r.tags, r.text, r.not_played FROM matches m LEFT JOIN reviews r ON r.match_id = m.id AND r.author_id = $1 WHERE (m.user_a = $1 OR m.user_b = $1) AND m.played_at <= now() ORDER BY m.played_at DESC LIMIT 100', [me]),
    all('SELECT target_id FROM reliable WHERE user_id = $1 ORDER BY created_at', [me]),
    all('SELECT target_id FROM blocks WHERE user_id = $1 ORDER BY created_at', [me]),
    all(`SELECT id, from_user, to_user, peer_user, kind, text, read_at, created_at FROM direct_messages
         WHERE from_user = $1 OR to_user = $1 ORDER BY id DESC LIMIT 3000`, [me]),
    all(`SELECT * FROM (SELECT id, channel, user_id, text, lfg, created_at, row_number() OVER (PARTITION BY channel ORDER BY id DESC) AS rn FROM chat_messages) t
         WHERE rn <= 80 ORDER BY id`),
    all("SELECT user_a, user_b FROM matches WHERE played_at BETWEEN now() - interval '1 hour' AND now()"),
  ]);
  const meRow = users.find((u) => u.id === me);
  if (!meRow) fail(401, 'Потрібно увійти');
  const ingame = new Set(ingameRows.flatMap((r) => [r.user_a, r.user_b]));

  // Discord видно лише після домовленої гри
  const discordOk = new Set();
  const together = {};
  for (const i of myInvites) {
    if (i.status !== 'accepted') continue;
    const otherIsFrom = i.to_user === me;
    const other = otherIsFrom ? i.from_user : i.to_user;
    if (!otherIsFrom || i.share_discord) discordOk.add(other);
  }
  for (const m of myMatches) { const o = m.user_a === me ? m.user_b : m.user_a; together[o] = (together[o] || 0) + 1; }

  const revBy = {};
  for (const r of reviews) {
    (revBy[r.target_id] ||= []).push({ id: r.id, author: r.author_nick, authorId: r.author_id, rating: r.rating, tags: r.tags, text: r.text, date: r.created_at, game: r.game, mine: r.author_id === me });
  }

  const players = users.filter((u) => u.id !== me).map((u) => ({
    id: u.id, nick: u.nick, name: u.name, hue: u.hue, age: u.show_age ? u.age : null, region: u.region,
    ...statusOf(u, ingame),
    langs: u.langs, mic: u.mic, goal: u.goal, styles: u.styles, games: u.games, schedule: u.schedule, bio: u.bio,
    discord: discordOk.has(u.id) ? u.discord : null, gamesTogether: together[u.id] || 0,
    records: u.records, reviews: revBy[u.id] || [], look: u.look, photo: photoUrl(u), color: u.color, demo: u.is_demo,
  }));

  const dmMap = {};
  for (const d of dms.reverse()) {
    const other = d.from_user === me ? d.to_user : d.from_user || d.peer_user;
    const t = (dmMap[other] ||= { unread: 0, messages: [] });
    const from = d.from_user === null ? 'system' : d.from_user === me ? 'me' : 'them';
    t.messages.push({ id: 'd' + d.id, from, kind: d.kind, text: d.text, at: d.created_at });
    if (d.to_user === me && !d.read_at && from !== 'me') t.unread++;
  }
  for (const t of Object.values(dmMap)) t.messages = t.messages.slice(-100);

  const chatMap = Object.fromEntries(CHANNELS.map((c) => [c.id, []]));
  for (const m of chat) chatMap[m.channel]?.push({ id: 'c' + m.id, from: m.user_id === me ? 'me' : m.user_id, text: m.text, lfg: m.lfg, at: m.created_at });

  const onlineUsers = [meRow, ...users.filter((u) => u.id !== me)].filter((u) => u.id === me || isOn(statusOf(u, ingame).status));
  const online = {
    world: onlineUsers.length,
    region: onlineUsers.filter((u) => u.region === meRow.region).length,
    country: onlineUsers.filter((u) => (u.langs || []).includes('uk')).length,
  };

  return {
    me: {
      id: meRow.id, email: meRow.email, nick: meRow.nick, name: meRow.name, hue: meRow.hue, age: meRow.age, showAge: meRow.show_age,
      region: meRow.region, langs: meRow.langs, mic: meRow.mic, goal: meRow.goal, styles: meRow.styles, games: meRow.games,
      schedule: meRow.schedule, bio: meRow.bio, discord: meRow.discord, records: meRow.records, photo: photoUrl(meRow),
      color: meRow.color, notifications: meRow.notifications, hasPassword: meRow.has_password,
    },
    coins: meRow.coins, inventory: meRow.inventory, look: meRow.look, lastFreeSpin: meRow.last_free_spin, spins: meRow.spins,
    reliable: rel.map((r) => r.target_id),
    blocked: blk.map((r) => r.target_id),
    invites: myInvites.map((i) => inviteView(i, me)),
    matches: myMatches.map((m) => ({
      id: m.id, player: m.user_a === me ? m.user_b : m.user_a, game: m.game, mode: m.mode, playedAt: m.played_at,
      review: m.rating ? { rating: m.rating, tags: m.tags, text: m.text } : null, notPlayed: m.not_played || null,
    })),
    dms: dmMap, chat: chatMap, online, players,
  };
}

/* ---------------- Валідація профілю ---------------- */
const SWATCH = /^#[0-9a-f]{6}$/i;
const REGIONS = ['EU East', 'EU West', 'NA', 'Asia'];
const NOTIFY_KEYS = ['invites', 'reminders', 'reviews', 'news'];

function cleanProfile(b) {
  const e = {};
  const nick = str(b.nick, 40); const n = validateNick(nick); if (n) e.nick = n;
  const discord = str(b.discord, 40); const d = validateDiscord(discord); if (d) e.discord = d;
  const age = b.age === '' || b.age == null ? null : Number(b.age); const a = validateAge(age ?? ''); if (a) e.age = a;
  const langs = Array.isArray(b.langs) ? [...new Set(b.langs.filter((l) => LANGS.some((x) => x.id === l)))] : [];
  if (!langs.length) e.langs = 'Оберіть хоча б одну мову спілкування';
  const games = Array.isArray(b.games) ? b.games.filter((g) => gameById[g?.id]).slice(0, GAMES.length).map((g) => ({
    id: g.id, level: Math.min(5, Math.max(1, Math.round(Number(g.level) || 2))), rank: str(g.rank, 40),
    roles: Array.isArray(g.roles) ? g.roles.map((r) => str(r, 24)).filter(Boolean).slice(0, 4) : [],
  })) : [];
  if (new Set(games.map((g) => g.id)).size !== games.length) e.games = 'Кожну гру можна додати лише раз';
  if (!games.length) e.games = 'Додайте хоча б одну гру — без неї вас не знайдуть у пошуку';
  const bio = typeof b.bio === 'string' ? b.bio.trim() : '';
  if (bio.length > 240) e.bio = 'Максимум 240 символів';
  const schedule = {};
  if (b.schedule && typeof b.schedule === 'object') {
    for (const [k, v] of Object.entries(b.schedule)) {
      const day = Number(k);
      if (!Number.isInteger(day) || day < 0 || day > 6 || !Array.isArray(v)) continue;
      const slots = [...new Set(v.filter((s) => SLOTS.some((x) => x.id === s)))];
      if (slots.length) schedule[day] = slots;
    }
  }
  const records = [];
  for (const r of Array.isArray(b.records) ? b.records.slice(0, 12) : []) {
    if (r?.kind !== 'link') continue;
    const url = str(r.url, 500);
    if (validateUrl(url)) continue;
    records.push({ id: str(r.id, 30) || uid('r'), title: str(r.title, 80) || 'Запис матчу', kind: 'link', url, game: gameById[r.game] ? r.game : games[0]?.id || 'cs2', date: Number(r.date) || now() });
  }
  if (Object.keys(e).length) { const err = new HttpError(422, Object.values(e)[0]); err.fields = e; throw err; }
  return {
    nick, discord, age, langs, games, bio, schedule, records,
    name: str(b.name, 40), show_age: !!b.showAge,
    region: REGIONS.includes(b.region) ? b.region : 'EU East',
    mic: !!b.mic, goal: ['ranked', 'casual', 'both'].includes(b.goal) ? b.goal : 'both',
    styles: Array.isArray(b.styles) ? [...new Set(b.styles.filter((s) => STYLES.includes(s)))] : [],
    color: SWATCH.test(b.color || '') ? b.color : '#0a99b8',
    notifications: Object.fromEntries(NOTIFY_KEYS.map((k) => [k, !!b.notifications?.[k]])),
  };
}

function parsePhoto(v) {
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(v || '');
  if (!m) fail(422, 'Фото має бути у форматі JPG, PNG або WebP');
  if (m[2].length > 400_000) fail(422, 'Фото завелике');
  return v;
}

/* ---------------- Системні повідомлення в приватному чаті ---------------- */
async function systemDm(db, a, b, text, kind = 'match') {
  await db.q('INSERT INTO direct_messages (from_user, to_user, peer_user, kind, text) VALUES (NULL, $1, $2, $3, $4), (NULL, $2, $1, $3, $4)', [a, b, kind, text]);
}
const fmtWhen = (ms, isNow) => {
  if (isNow) return 'зараз';
  const d = new Date(ms);
  const t = d.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Kyiv' });
  const day = d.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', timeZone: 'Europe/Kyiv' });
  return `${day}, ${t}`;
};

async function acceptInvite(db, inv) {
  await db.q("UPDATE invites SET status = 'accepted', decided_at = now() WHERE id = $1", [inv.id]);
  await db.q('INSERT INTO matches (id, invite_id, user_a, user_b, game, mode, played_at) VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (invite_id) DO NOTHING',
    [uid('g'), inv.id, inv.from_user, inv.to_user, inv.game, inv.mode, new Date(inv.scheduled_at)]);
  await systemDm(db, inv.from_user, inv.to_user, `Гру домовлено · ${gameById[inv.game].short} ${inv.mode} · ${fmtWhen(inv.scheduled_at, inv.is_now)}`);
}

const pendingExpired = (inv) => inv.status === 'pending' && now() - inv.created_at > INVITE_TIMEOUT_MIN * 60e3;

/* ---------------- Демо-профілі: автоматичні відповіді ---------------- */
async function demoTick() {
  const rows = await all(`SELECT i.* FROM invites i JOIN users u ON u.id = i.to_user
    WHERE u.is_demo AND i.status = 'pending' AND i.created_at < now() - interval '6 seconds' AND i.created_at > now() - interval '${INVITE_TIMEOUT_MIN} minutes'`);
  for (const inv of rows) await tx((db) => acceptInvite(db, inv)).catch((e) => console.error('demo accept', e.message));
}

/* ---------------- Додаток ---------------- */
const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(compression());
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
});
app.use(cookieParser());
app.use('/api', express.json({ limit: '700kb' }));
// Захист від CSRF: змінювати дані можна лише JSON-запитом (його не надіслати з чужого сайту без CORS)
app.use('/api', (req, _res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && !req.is('application/json')) return next(new HttpError(415, 'Очікується JSON'));
  next();
});
app.use('/api', wrap(auth));

app.get('/api/health', wrap(async (_req, res) => { await q('SELECT 1'); res.json({ ok: true }); }));

/* ---- Реєстрація і вхід ---- */
async function insertUser(email, hash, nick) {
  const id = uid('u');
  const starter = ['b-dusk', 'f-steel', 't-rookie'];
  const colors = ['#0a99b8', '#2666bf', '#6b33b8', '#b82680', '#b84d1a', '#1a9959'];
  await q(`INSERT INTO users (id, email, password_hash, nick, discord, hue, color, coins, inventory, look, last_seen)
           VALUES ($1, $2, $3, $4, '', $5, $6, $7, $8, $9, now())`,
  [id, email, hash, nick, Math.floor(Math.random() * 360), colors[Math.floor(Math.random() * colors.length)], ECONOMY.start, starter,
    { banner: 'b-dusk', frame: 'f-steel', title: 't-rookie', skin: null }]);
  return id;
}

app.post('/api/auth/register', wrap(async (req, res) => {
  limit('reg:' + req.ip, 10, 60 * 60e3);
  const email = str(req.body.email, 120).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const nick = str(req.body.nick, 40);
  const fields = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) fields.email = 'Вкажіть коректний email';
  if (password.length < 8) fields.password = 'Пароль — щонайменше 8 символів';
  if (password.length > 200) fields.password = 'Пароль задовгий';
  const nErr = validateNick(nick); if (nErr) fields.nick = nErr;
  if (!req.body.agree) fields.agree = 'Потрібно погодитись з умовами та правилами';
  if (!fields.email && await one('SELECT 1 FROM users WHERE email = $1', [email])) fields.email = 'Акаунт з таким email уже існує';
  if (!fields.nick && await one('SELECT 1 FROM users WHERE lower(nick) = lower($1)', [nick])) fields.nick = 'Цей нікнейм уже зайнятий';
  if (Object.keys(fields).length) { const e = new HttpError(422, Object.values(fields)[0]); e.fields = fields; throw e; }

  const id = await insertUser(email, await bcrypt.hash(password, 10), nick);
  await createSession(res, id);
  res.status(201).json(await buildState(id));
}));

app.post('/api/auth/login', wrap(async (req, res) => {
  const email = str(req.body.email, 120).toLowerCase();
  limit('login:' + req.ip, 20, 15 * 60e3);
  limit('login:' + email, 8, 15 * 60e3);
  const u = await one('SELECT id, password_hash FROM users WHERE email = $1 AND NOT is_demo', [email]);
  const ok = u && u.password_hash && await bcrypt.compare(String(req.body.password || ''), u.password_hash);
  if (!ok) fail(401, u && !u.password_hash ? 'Цей акаунт створено через Google — натисніть «Увійти через Google» або відновіть пароль' : 'Невірний email або пароль');
  await q('UPDATE users SET last_seen = now() WHERE id = $1', [u.id]);
  await createSession(res, u.id);
  res.json(await buildState(u.id));
}));

/* ---- Вхід через Google (Google Identity Services, перевірка ID-токена) ---- */
const GOOGLE_TOKENINFO = process.env.GOOGLE_TOKENINFO_URL || 'https://oauth2.googleapis.com/tokeninfo';
app.get('/api/config', (_req, res) => res.json({ googleClientId: process.env.GOOGLE_CLIENT_ID || null }));

async function verifyGoogle(credential) {
  const cid = process.env.GOOGLE_CLIENT_ID;
  if (!cid) fail(404, 'Вхід через Google не налаштовано');
  let j;
  try {
    const r = await fetch(`${GOOGLE_TOKENINFO}?id_token=${encodeURIComponent(String(credential || ''))}`);
    if (!r.ok) throw new Error('bad token');
    j = await r.json();
  } catch { fail(401, 'Не вдалося перевірити вхід через Google. Спробуйте ще раз'); }
  const issOk = j.iss === 'accounts.google.com' || j.iss === 'https://accounts.google.com';
  if (j.aud !== cid || !issOk || String(j.email_verified) !== 'true' || !j.email) fail(401, 'Не вдалося перевірити вхід через Google. Спробуйте ще раз');
  return { email: String(j.email).toLowerCase(), name: String(j.name || '') };
}

app.post('/api/auth/google', wrap(async (req, res) => {
  limit('google:' + req.ip, 30, 15 * 60e3);
  const g = await verifyGoogle(req.body.credential);
  const u = await one('SELECT id FROM users WHERE email = $1 AND NOT is_demo', [g.email]);
  if (u) {
    await q('UPDATE users SET last_seen = now() WHERE id = $1', [u.id]);
    await createSession(res, u.id);
    return res.json(await buildState(u.id));
  }
  // Новий гравець: потрібен нікнейм і згода з правилами
  const nick = str(req.body.nick, 40);
  if (!nick) {
    const guess = g.name.trim().replace(/\s+/g, '_').replace(/[^A-Za-zА-Яа-яҐґЄєІіЇїЁё0-9_.-]/g, '').slice(0, 20);
    return res.json({ needNick: true, email: g.email, suggestedNick: validateNick(guess) ? '' : guess });
  }
  const fields = {};
  const nErr = validateNick(nick); if (nErr) fields.nick = nErr;
  if (!req.body.agree) fields.agree = 'Потрібно погодитись з умовами та правилами';
  if (!fields.nick && await one('SELECT 1 FROM users WHERE lower(nick) = lower($1)', [nick])) fields.nick = 'Цей нікнейм уже зайнятий';
  if (Object.keys(fields).length) { const e = new HttpError(422, Object.values(fields)[0]); e.fields = fields; throw e; }
  const id = await insertUser(g.email, null, nick);
  await createSession(res, id);
  res.status(201).json(await buildState(id));
}));

/* ---- Відновлення пароля ---- */
app.post('/api/auth/forgot', wrap(async (req, res) => {
  const email = str(req.body.email, 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { const e = new HttpError(422, 'Вкажіть коректний email'); e.fields = { email: e.message }; throw e; }
  limit('forgot:' + req.ip, 10, 60 * 60e3);
  limit('forgot:' + email, 3, 60 * 60e3);
  const u = await one('SELECT id, email, nick FROM users WHERE email = $1 AND NOT is_demo', [email]);
  if (u) {
    const tokenValue = crypto.randomBytes(32).toString('base64url');
    await q('UPDATE password_resets SET used_at = now() WHERE user_id = $1 AND used_at IS NULL', [u.id]); // старі посилання більше не діють
    await q('INSERT INTO password_resets (id, user_id, expires_at) VALUES ($1, $2, now() + $3::interval)', [sha(tokenValue), u.id, `${RESET_MIN} minutes`]);
    mailLater(u.email, resetEmail(u.nick, `${siteUrl(req)}/#reset-${tokenValue}`, RESET_MIN));
  }
  // Однакова відповідь незалежно від того, чи є такий акаунт (щоб не можна було перевіряти чужі email)
  res.json({ ok: true });
}));

async function findReset(tokenValue) {
  if (typeof tokenValue !== 'string' || tokenValue.length < 20) return null;
  return one(`SELECT r.id, r.user_id, u.email, u.nick FROM password_resets r JOIN users u ON u.id = r.user_id
              WHERE r.id = $1 AND r.used_at IS NULL AND r.expires_at > now()`, [sha(tokenValue)]);
}

app.get('/api/auth/reset/:token', wrap(async (req, res) => {
  limit('resetcheck:' + req.ip, 30, 15 * 60e3);
  const r = await findReset(req.params.token);
  if (!r) fail(410, 'Посилання недійсне або застаріло. Попросіть нове.');
  res.json({ ok: true, nick: r.nick });
}));

app.post('/api/auth/reset', wrap(async (req, res) => {
  limit('reset:' + req.ip, 10, 15 * 60e3);
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (password.length < 8 || password.length > 200) { const e = new HttpError(422, 'Пароль — щонайменше 8 символів'); e.fields = { password: e.message }; throw e; }
  const r = await findReset(req.body.token);
  if (!r) fail(410, 'Посилання недійсне або застаріло. Попросіть нове.');
  await tx(async (db) => {
    await db.q('UPDATE password_resets SET used_at = now() WHERE id = $1', [r.id]);
    await db.q('UPDATE users SET password_hash = $2, last_seen = now() WHERE id = $1', [r.user_id, await bcrypt.hash(password, 10)]);
    await db.q('DELETE FROM sessions WHERE user_id = $1', [r.user_id]); // вийти з усіх пристроїв
  });
  await createSession(res, r.user_id);
  mailLater(r.email, passwordChangedEmail(r.nick, siteUrl(req) + '/'));
  res.json(await buildState(r.user_id));
}));

app.post('/api/auth/logout', wrap(async (req, res) => {
  const token = req.cookies?.[COOKIE];
  if (token) await q('DELETE FROM sessions WHERE id = $1', [sha(token)]);
  res.clearCookie(COOKIE, { path: '/' });
  res.json({ ok: true });
}));

/* ---- Стан (опитування кожні кілька секунд) ---- */
app.get('/api/state', wrap(async (req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  if (!req.userId) return res.json({ anon: true }); // гість: не помилка, просто показуємо вхід
  await q("UPDATE users SET last_seen = now() WHERE id = $1 AND (last_seen IS NULL OR last_seen < now() - interval '30 seconds')", [req.userId]);
  res.setHeader('Cache-Control', 'no-cache');
  res.json(await buildState(req.userId));
}));

app.get('/api/photo/:id', wrap(async (req, res) => {
  const u = await one('SELECT photo FROM users WHERE id = $1', [req.params.id]);
  const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(u?.photo || '');
  if (!m) return res.status(404).end();
  res.setHeader('Content-Type', m[1]);
  res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
  res.send(Buffer.from(m[2], 'base64'));
}));

/* ---- Профіль ---- */
app.put('/api/me', needUser, wrap(async (req, res) => {
  const p = cleanProfile(req.body || {});
  if (await one('SELECT 1 FROM users WHERE lower(nick) = lower($1) AND id <> $2', [p.nick, req.userId])) {
    const e = new HttpError(422, 'Цей нікнейм уже зайнятий'); e.fields = { nick: e.message }; throw e;
  }
  await q(`UPDATE users SET nick=$2, discord=$3, age=$4, langs=$5, games=$6, bio=$7, schedule=$8, records=$9, name=$10, show_age=$11,
           region=$12, mic=$13, goal=$14, styles=$15, color=$16, notifications=$17 WHERE id=$1`,
  [req.userId, p.nick, p.discord, p.age, p.langs, JSON.stringify(p.games), p.bio, p.schedule, JSON.stringify(p.records), p.name, p.show_age,
    p.region, p.mic, p.goal, p.styles, p.color, p.notifications]);
  if (req.body.photo === null) await q('UPDATE users SET photo = NULL WHERE id = $1', [req.userId]);
  else if (typeof req.body.photo === 'string' && req.body.photo.startsWith('data:')) {
    await q('UPDATE users SET photo = $2, photo_version = photo_version + 1 WHERE id = $1', [req.userId, parsePhoto(req.body.photo)]);
  }
  res.json(await buildState(req.userId));
}));

app.put('/api/me/look', needUser, wrap(async (req, res) => {
  const u = await one('SELECT inventory, look FROM users WHERE id = $1', [req.userId]);
  // Змінюємо лише ті слоти, що прийшли в запиті; решта лишається як є.
  // Предмет, який уже одягнено, не перевіряємо повторно, щоб стара колекція не блокувала зміну іншого слота.
  const cur = u.look || {};
  const look = { banner: cur.banner ?? null, frame: cur.frame ?? null, title: cur.title ?? null, skin: cur.skin ?? null };
  for (const slot of ['banner', 'frame', 'title', 'skin']) {
    if (!req.body || !(slot in req.body)) continue;
    const v = req.body[slot] ?? null;
    if (v === null || v === cur[slot]) { look[slot] = v; continue; }
    if (!itemById[v] || itemById[v].type !== slot) fail(422, 'Невідомий предмет');
    if (!u.inventory.includes(v)) fail(403, 'Цього предмета ще немає у вашій колекції');
    look[slot] = v;
  }
  if (!look.banner) look.banner = u.inventory.find((i) => itemById[i]?.type === 'banner') || null;
  await q('UPDATE users SET look = $2 WHERE id = $1', [req.userId, look]);
  res.json(await buildState(req.userId));
}));

app.put('/api/account/password', needUser, wrap(async (req, res) => {
  limit('pw:' + req.userId, 10, 15 * 60e3);
  const u = await one('SELECT password_hash FROM users WHERE id = $1', [req.userId]);
  if (u.password_hash && !await bcrypt.compare(String(req.body.current || ''), u.password_hash)) { const e = new HttpError(422, 'Поточний пароль невірний'); e.fields = { current: e.message }; throw e; }
  const next = String(req.body.next || '');
  if (next.length < 8 || next.length > 200) { const e = new HttpError(422, 'Новий пароль — щонайменше 8 символів'); e.fields = { next: e.message }; throw e; }
  await q('UPDATE users SET password_hash = $2 WHERE id = $1', [req.userId, await bcrypt.hash(next, 10)]);
  const token = req.cookies?.[COOKIE];
  await q('DELETE FROM sessions WHERE user_id = $1 AND id <> $2', [req.userId, sha(token || '')]);
  const u2 = await one('SELECT email, nick FROM users WHERE id = $1', [req.userId]);
  mailLater(u2.email, passwordChangedEmail(u2.nick, siteUrl(req) + '/'));
  res.json({ ok: true });
}));

app.delete('/api/account', needUser, wrap(async (req, res) => {
  const u = await one('SELECT password_hash FROM users WHERE id = $1', [req.userId]);
  if (u.password_hash && !await bcrypt.compare(String(req.body.password || ''), u.password_hash)) { const e = new HttpError(422, 'Пароль невірний'); e.fields = { password: e.message }; throw e; }
  await q('DELETE FROM users WHERE id = $1', [req.userId]);
  res.clearCookie(COOKIE, { path: '/' });
  res.json({ ok: true });
}));

/* ---- Рулетка ---- */
app.post('/api/spin', needUser, wrap(async (req, res) => {
  const free = !!req.body.free;
  const result = await tx(async (db) => {
    const u = await db.one('SELECT coins, inventory, last_free_spin FROM users WHERE id = $1 FOR UPDATE', [req.userId]);
    if (free) {
      if (u.last_free_spin && now() - u.last_free_spin < ECONOMY.freeEveryH * H) fail(409, 'Безкоштовна спроба ще недоступна');
    } else if (u.coins < ECONOMY.spinCost) fail(409, 'Не вистачає монет');
    const item = rollItem(() => crypto.randomInt(0, 1_000_000) / 1_000_000);
    const dup = u.inventory.includes(item.id);
    const coins = u.coins - (free ? 0 : ECONOMY.spinCost) + (dup ? ECONOMY.duplicate : 0);
    await db.q(`UPDATE users SET coins = $2, inventory = $3, spins = spins + 1, last_free_spin = CASE WHEN $4 THEN now() ELSE last_free_spin END WHERE id = $1`,
      [req.userId, coins, dup ? u.inventory : [...u.inventory, item.id], free]);
    return { item: item.id, dup };
  });
  res.json({ ...result, state: await buildState(req.userId) });
}));

/* ---- Надійні, блокування, скарги ---- */
const userExists = async (id) => !!(id && await one('SELECT 1 FROM users WHERE id = $1', [id]));

app.post('/api/reliable/:id', needUser, wrap(async (req, res) => {
  const id = req.params.id;
  if (id === req.userId || !await userExists(id)) fail(404, 'Гравця не знайдено');
  if (req.body.on) await q('INSERT INTO reliable (user_id, target_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [req.userId, id]);
  else await q('DELETE FROM reliable WHERE user_id = $1 AND target_id = $2', [req.userId, id]);
  res.json(await buildState(req.userId));
}));

app.post('/api/blocks/:id', needUser, wrap(async (req, res) => {
  const id = req.params.id;
  if (id === req.userId || !await userExists(id)) fail(404, 'Гравця не знайдено');
  if (req.body.on) {
    await q('INSERT INTO blocks (user_id, target_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [req.userId, id]);
    await q('DELETE FROM reliable WHERE user_id = $1 AND target_id = $2', [req.userId, id]);
  } else await q('DELETE FROM blocks WHERE user_id = $1 AND target_id = $2', [req.userId, id]);
  res.json(await buildState(req.userId));
}));

const REPORT_REASONS = ['Токсична поведінка', 'Образи в чаті', 'Чіти / нечесна гра', 'Фейковий профіль', 'Спам', 'Інше'];
app.post('/api/reports', needUser, wrap(async (req, res) => {
  limit('report:' + req.userId, 20, 60 * 60e3);
  const id = req.body.target;
  if (!await userExists(id) || id === req.userId) fail(404, 'Гравця не знайдено');
  const reasons = (Array.isArray(req.body.reasons) ? req.body.reasons : []).filter((r) => REPORT_REASONS.includes(r));
  if (!reasons.length) fail(422, 'Оберіть хоча б одну причину');
  await q('INSERT INTO reports (reporter_id, target_id, reasons, text, context) VALUES ($1, $2, $3, $4, $5)',
    [req.userId, id, reasons, str(req.body.text, 500), str(req.body.context, 300) || null]);
  res.json({ ok: true });
}));

/* ---- Запрошення ---- */
function parseWhen(body) {
  if (body.time === 'now') return { at: new Date(), isNow: true };
  const at = Number(body.time);
  if (!Number.isFinite(at)) fail(422, 'Оберіть час гри');
  if (at < now() - 5 * 60e3) fail(422, 'Цей час уже минув — оберіть інший');
  if (at > now() + 14 * 24 * H) fail(422, 'Можна домовитись не більше ніж на 2 тижні вперед');
  return { at: new Date(at), isNow: false };
}

app.post('/api/invites', needUser, wrap(async (req, res) => {
  limit('invite:' + req.userId, 30, 60 * 60e3);
  const to = req.body.to;
  if (to === req.userId) fail(422, 'Не можна запросити себе');
  const target = await one('SELECT id, games FROM users WHERE id = $1', [to]);
  if (!target) fail(404, 'Гравця не знайдено');
  if (await one('SELECT 1 FROM blocks WHERE (user_id = $1 AND target_id = $2) OR (user_id = $2 AND target_id = $1)', [req.userId, to])) fail(403, 'Запрошення цьому гравцю недоступне');
  const game = gameById[req.body.game];
  if (!game) fail(422, 'Оберіть гру');
  const mode = game.modes.includes(req.body.mode) ? req.body.mode : game.modes[0];
  const message = str(req.body.message, 200);
  const { at, isNow } = parseWhen(req.body);
  const dupe = await one(`SELECT id FROM invites WHERE from_user = $1 AND to_user = $2 AND status = 'pending' AND created_at > now() - interval '${INVITE_TIMEOUT_MIN} minutes'`, [req.userId, to]);
  if (dupe) fail(409, 'Ви вже надіслали запрошення цьому гравцю');
  const id = uid('i');
  await q('INSERT INTO invites (id, from_user, to_user, game, mode, scheduled_at, is_now, message, share_discord) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
    [id, req.userId, to, game.id, mode, at, isNow, message, req.body.shareDiscord !== false]);
  res.status(201).json({ id, state: await buildState(req.userId) });
}));

app.post('/api/invites/:id/:action', needUser, wrap(async (req, res) => {
  const { id, action } = req.params;
  await tx(async (db) => {
    const inv = await db.one('SELECT * FROM invites WHERE id = $1 FOR UPDATE', [id]);
    if (!inv || (inv.from_user !== req.userId && inv.to_user !== req.userId)) fail(404, 'Запрошення не знайдено');
    const isTo = inv.to_user === req.userId;
    const other = isTo ? inv.from_user : inv.to_user;
    if (action === 'accept' || action === 'decline' || action === 'counter') {
      if (!isTo) fail(403, 'Відповісти може лише той, кого запросили');
      if (inv.status !== 'pending') fail(409, 'На це запрошення вже відповіли');
      if (pendingExpired(inv)) fail(409, 'Час відповіді минув');
    }
    if (action === 'accept') {
      if (!inv.is_now && inv.scheduled_at < now() - 5 * 60e3) fail(409, 'Час гри вже минув — запропонуйте інший');
      await acceptInvite(db, inv);
    } else if (action === 'decline') {
      await db.q("UPDATE invites SET status = 'declined', reason = $2, decided_at = now() WHERE id = $1", [id, str(req.body.reason, 100) || null]);
    } else if (action === 'counter') {
      const { at, isNow } = parseWhen(req.body);
      // Пропозиція іншого часу: тепер відповідати має автор запрошення
      await db.q("UPDATE invites SET from_user = $2, to_user = $3, scheduled_at = $4, is_now = $5, countered = TRUE, created_at = now(), share_discord = TRUE WHERE id = $1",
        [id, inv.to_user, inv.from_user, at, isNow]);
    } else if (action === 'cancel') {
      if (inv.status === 'pending') {
        if (isTo) fail(403, 'Скасувати може лише автор запрошення');
      } else if (inv.status === 'accepted') {
        const m = await db.one('SELECT played_at FROM matches WHERE invite_id = $1', [id]);
        if (m && m.played_at < now() - 60 * 60e3) fail(409, 'Гра вже відбулася');
        await db.q('DELETE FROM matches WHERE invite_id = $1', [id]);
        await systemDm(db, req.userId, other, `Гру скасовано · ${gameById[inv.game].short} ${inv.mode} · ${fmtWhen(inv.scheduled_at, inv.is_now)}`, 'cancel');
      } else fail(409, 'Запрошення вже закрите');
      await db.q("UPDATE invites SET status = 'cancelled', decided_at = now() WHERE id = $1", [id]);
    } else fail(404, 'Невідома дія');
  });
  res.json(await buildState(req.userId));
}));

/* ---- Відгуки ---- */
app.post('/api/matches/:id/review', needUser, wrap(async (req, res) => {
  const reward = await tx(async (db) => {
    const m = await db.one('SELECT * FROM matches WHERE id = $1', [req.params.id]);
    if (!m || (m.user_a !== req.userId && m.user_b !== req.userId)) fail(404, 'Гру не знайдено');
    if (m.played_at > now()) fail(409, 'Гра ще не почалась');
    if (now() - m.played_at > REVIEW_WINDOW_H * H) fail(409, 'Час для відгуку минув');
    if (await db.one('SELECT 1 FROM reviews WHERE match_id = $1 AND author_id = $2', [m.id, req.userId])) fail(409, 'Ви вже залишили відгук на цю гру');
    const target = m.user_a === req.userId ? m.user_b : m.user_a;
    const me = await db.one('SELECT nick FROM users WHERE id = $1', [req.userId]);
    if (req.body.notPlayed) {
      const reason = ['Гравець не прийшов', 'Я не зміг', 'Перенесли на інший час'].includes(req.body.notPlayed) ? req.body.notPlayed : 'Гра не відбулася';
      await db.q('INSERT INTO reviews (id, match_id, author_id, author_nick, target_id, game, not_played) VALUES ($1,$2,$3,$4,$5,$6,$7)', [uid('v'), m.id, req.userId, me.nick, target, m.game, reason]);
      return 0;
    }
    const rating = Number(req.body.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) fail(422, 'Поставте оцінку від 1 до 5 зірок');
    const tags = [...new Set((Array.isArray(req.body.tags) ? req.body.tags : []).filter((t) => REVIEW_TAGS_POS.includes(t) || REVIEW_TAGS_NEG.includes(t)))];
    const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
    if (text.length > 300) fail(422, 'Максимум 300 символів');
    if (rating <= 2 && !tags.some((t) => REVIEW_TAGS_NEG.includes(t)) && text.length < 10) fail(422, 'Для низької оцінки оберіть причину або опишіть, що сталося (від 10 символів)');
    await db.q('INSERT INTO reviews (id, match_id, author_id, author_nick, target_id, rating, tags, text, game) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
      [uid('v'), m.id, req.userId, me.nick, target, rating, tags, text, m.game]);
    await db.q('UPDATE users SET coins = coins + $2 WHERE id = $1', [req.userId, ECONOMY.review]);
    if (req.body.addReliable) await db.q('INSERT INTO reliable (user_id, target_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [req.userId, target]);
    return ECONOMY.review;
  });
  res.json({ reward, state: await buildState(req.userId) });
}));

/* ---- Чат ---- */
app.post('/api/chat', needUser, wrap(async (req, res) => {
  limit('chat:' + req.userId, 12, 30e3);
  const channel = CHANNELS.some((c) => c.id === req.body.channel) ? req.body.channel : null;
  if (!channel) fail(422, 'Невідомий канал');
  const text = str(req.body.text, 300);
  if (!text) fail(422, 'Порожнє повідомлення');
  let lfg = null;
  if (req.body.lfg && gameById[req.body.lfg.game]) {
    const g = gameById[req.body.lfg.game];
    lfg = { game: g.id, mode: g.modes.includes(req.body.lfg.mode) ? req.body.lfg.mode : g.modes[0], need: Math.min(4, Math.max(1, Number(req.body.lfg.need) || 1)), level: str(req.body.lfg.level, 20) };
  }
  await q('INSERT INTO chat_messages (channel, user_id, text, lfg) VALUES ($1, $2, $3, $4)', [channel, req.userId, text, lfg]);
  res.json(await buildState(req.userId));
}));

/* ---- Приватні повідомлення ---- */
app.post('/api/dm/:id', needUser, wrap(async (req, res) => {
  limit('dm:' + req.userId, 30, 60e3);
  const to = req.params.id;
  if (to === req.userId) fail(422, 'Не можна написати собі');
  const target = await one('SELECT id, is_demo FROM users WHERE id = $1', [to]);
  if (!target) fail(404, 'Гравця не знайдено');
  if (await one('SELECT 1 FROM blocks WHERE user_id = $1 AND target_id = $2', [to, req.userId])) fail(403, 'Гравець обмежив вам повідомлення');
  const text = str(req.body.text, 500);
  if (!text) fail(422, 'Порожнє повідомлення');
  await q('INSERT INTO direct_messages (from_user, to_user, peer_user, text) VALUES ($1, $2, $2, $3)', [req.userId, to, text]);
  if (target.is_demo) {
    const me = req.userId;
    setTimeout(() => {
      q('INSERT INTO direct_messages (from_user, to_user, peer_user, text) VALUES ($1, $2, $2, $3)', [to, me, DM_REPLIES[Math.floor(Math.random() * DM_REPLIES.length)]]).catch(() => {});
    }, 2500);
  }
  res.json(await buildState(req.userId));
}));

app.post('/api/dm/:id/read', needUser, wrap(async (req, res) => {
  await q('UPDATE direct_messages SET read_at = now() WHERE to_user = $1 AND read_at IS NULL AND (from_user = $2 OR (from_user IS NULL AND peer_user = $2))', [req.userId, req.params.id]);
  res.json({ ok: true });
}));

/* ---- Зворотний зв'язок ---- */
app.post('/api/feedback', wrap(async (req, res) => {
  limit('fb:' + req.ip, 5, 60 * 60e3);
  const text = str(req.body.text, 2000);
  if (text.length < 10) { const e = new HttpError(422, 'Опишіть питання (від 10 символів)'); e.fields = { text: e.message }; throw e; }
  const email = str(req.body.email, 120);
  if (!req.userId && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { const e = new HttpError(422, 'Вкажіть email, щоб ми могли відповісти'); e.fields = { email: e.message }; throw e; }
  await q('INSERT INTO feedback (user_id, email, topic, text) VALUES ($1, $2, $3, $4)', [req.userId || null, email || null, str(req.body.topic, 60) || null, text]);
  res.json({ ok: true });
}));

app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Не знайдено')));

/* ---- Статика (зібраний фронтенд) ---- */
const dist = path.join(__dirname, '..', 'dist');
if (fs.existsSync(dist)) {
  app.use('/assets', express.static(path.join(dist, 'assets'), { immutable: true, maxAge: '1y' }));
  app.use(express.static(dist, { index: false, maxAge: '1h' }));
  app.get('*', (_req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(dist, 'index.html')); });
}

/* ---- Помилки ---- */
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Завеликий запит (фото має бути до 2 МБ)' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Некоректний JSON' });
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Помилка сервера. Спробуйте ще раз.' : err.message, fields: err.fields });
});

/* ---- Старт ---- */
await migrate();
if (process.env.SEED_DEMO !== 'false') await seedDemo();
await q('DELETE FROM sessions WHERE expires_at < now()');
console.log('Пошта:', { 'gmail-api': 'Gmail API', 'gmail-smtp': 'Gmail SMTP', console: 'не налаштована (листи виводяться в лог)' }[mailMode()]);
setInterval(() => q("DELETE FROM password_resets WHERE expires_at < now() - interval '1 day'").catch(() => {}), 6 * H).unref();
setInterval(() => demoTick().catch((e) => console.error('demoTick', e.message)), 4000).unref();
setInterval(() => q('DELETE FROM sessions WHERE expires_at < now()').catch(() => {}), 6 * H).unref();
app.listen(PORT, () => console.log(`Teamixy працює на http://localhost:${PORT}`));
