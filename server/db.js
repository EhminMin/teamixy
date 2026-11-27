import pg from 'pg';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Тип TIMESTAMPTZ повертаємо як мілісекунди (так зручніше фронтенду)
pg.types.setTypeParser(1184, (v) => (v === null ? null : new Date(v).getTime()));
pg.types.setTypeParser(20, (v) => (v === null ? null : Number(v))); // BIGINT → number

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL не задано. Приклад: postgres://user:pass@localhost:5432/teamixy');
  process.exit(1);
}
// SSL: вимкнено для локальної бази та внутрішньої мережі Render (хост без крапки, напр. dpg-xxxx-a),
// увімкнено для зовнішніх адрес (Neon, Supabase, External URL Render). Перевизначити: PGSSL=true|false
function sslFor(u) {
  if (process.env.PGSSL === 'false') return false;
  if (process.env.PGSSL === 'true') return { rejectUnauthorized: false };
  let host = '';
  try { host = new URL(u).hostname; } catch { /* нестандартний рядок */ }
  if (!host || host === 'localhost' || host === '127.0.0.1' || !host.includes('.') || /host=\//.test(u)) return false;
  return { rejectUnauthorized: false };
}
export const pool = new pg.Pool({
  connectionString: url,
  ssl: sslFor(url),
  max: 10,
});

export const q = (text, params) => pool.query(text, params);
export const one = async (text, params) => (await pool.query(text, params)).rows[0] || null;
export const all = async (text, params) => (await pool.query(text, params)).rows;

export async function tx(fn) {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    const r = await fn({
      q: (t, p) => c.query(t, p),
      one: async (t, p) => (await c.query(t, p)).rows[0] || null,
      all: async (t, p) => (await c.query(t, p)).rows,
    });
    await c.query('COMMIT');
    return r;
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {});
    throw e;
  } finally { c.release(); }
}

export async function migrate() {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(sql);
}
