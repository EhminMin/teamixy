// Видаляє демо-профілі та все, що з ними повʼязано (відгуки, повідомлення, запрошення).
import { pool } from './db.js';
import { removeDemo } from './seed.js';

const n = await removeDemo();
console.log(`Видалено демо-профілів: ${n}. Щоб вони не зʼявились знову, задайте змінну SEED_DEMO=false.`);
await pool.end();
