// Нараховує монети або прокрутки користувачу.
// Використання: npm run grant -- <нікнейм> <монети> [прокрутки]
import { pool, q, one } from './db.js';

const [nick, coinsArg, spinsArg = '0'] = process.argv.slice(2);
const coins = Number(coinsArg), spins = Number(spinsArg);
if (!nick || !Number.isInteger(coins) || !Number.isInteger(spins)) {
  console.log('Використання: npm run grant -- <нікнейм> <монети> [прокрутки]\nПриклад: npm run grant -- Oleh 500 3');
  process.exit(1);
}
const u = await one('SELECT id, nick FROM users WHERE lower(nick) = lower($1) AND NOT is_demo', [nick]);
if (!u) { console.log(`Користувача «${nick}» не знайдено.`); await pool.end(); process.exit(1); }
const r = await one('UPDATE users SET coins = coins + $2, spins = spins + $3 WHERE id = $1 RETURNING coins, spins', [u.id, coins, spins]);
console.log(`${u.nick}: тепер ${r.coins} монет, ${r.spins} прокруток.`);
await pool.end();
