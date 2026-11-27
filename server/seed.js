// Демо-профілі, щоб на новому сайті одразу було кого знайти.
// Вони позначені як демо, увійти під ними не можна. Вимкнути: змінна SEED_DEMO=false,
// прибрати з уже наповненої бази: npm run demo:remove
import { q, one, tx } from './db.js';
import { PLAYERS } from '../src/data/demo.js';
import { PLAYER_LOOKS, LOOK_DEFAULT, ITEMS } from '../src/data/cosmetics.js';
import { CHAT_SEED } from '../src/data/chat.js';

export async function seedDemo() {
  if (await one('SELECT 1 FROM users WHERE is_demo LIMIT 1')) return;
  // Якщо демо колись прибрали вручну, повторно не додаємо
  if (await one("SELECT 1 FROM users WHERE NOT is_demo LIMIT 1") && process.env.SEED_DEMO !== 'force') return;

  const byNick = new Map();
  for (const p of PLAYERS) { byNick.set(p.nick.toLowerCase(), p.id); byNick.set(p.id, p.id); }

  await tx(async (db) => {
    for (const p of PLAYERS) {
      const look = { ...LOOK_DEFAULT, ...(PLAYER_LOOKS[p.id] || {}) };
      const inventory = [...new Set([...Object.values(look).filter(Boolean), ...ITEMS.filter((i) => i.rarity === 'common').map((i) => i.id)])];
      await db.q(`INSERT INTO users (id, is_demo, demo_status, nick, name, age, show_age, region, langs, mic, goal, styles, games, schedule, bio, discord, records, hue, look, inventory, last_seen)
        VALUES ($1, TRUE, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)`,
      [p.id, p.status, p.nick, p.name, p.age, p.age != null, p.region, p.langs, p.mic, p.goal, p.styles,
        JSON.stringify(p.games), p.schedule, p.bio, p.discord,
        JSON.stringify((p.records || []).filter((r) => r.kind === 'link' && !r.unavailable)),
        p.hue, look, inventory, p.lastSeen ? new Date(p.lastSeen) : null]);
    }
    for (const p of PLAYERS) {
      for (const r of p.reviews) {
        const authorId = byNick.get(String(r.author).toLowerCase()) || null;
        const nick = authorId ? PLAYERS.find((x) => x.id === authorId).nick : r.author;
        await db.q('INSERT INTO reviews (id, author_id, author_nick, target_id, rating, tags, text, game, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
          ['seed-' + p.id + '-' + r.id, authorId, nick, p.id, r.rating, r.tags, r.text, r.game, new Date(r.date)]);
      }
    }
    for (const [channel, list] of Object.entries(CHAT_SEED)) {
      for (const m of list) {
        if (!byNick.has(m.from)) continue;
        await db.q('INSERT INTO chat_messages (channel, user_id, text, lfg, created_at) VALUES ($1, $2, $3, $4, $5)', [channel, m.from, m.text, m.lfg, new Date(m.at)]);
      }
    }
  });
  console.log(`Додано демо-профілів: ${PLAYERS.length}`);
}

export async function removeDemo() {
  const r = await q('DELETE FROM users WHERE is_demo');
  return r.rowCount;
}
