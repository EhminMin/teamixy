// Одноразове отримання GMAIL_REFRESH_TOKEN для надсилання листів через Gmail API.
// Запуск на своєму компʼютері:
//   npm run gmail:token -- <CLIENT_ID> <CLIENT_SECRET>
// Скрипт відкриє сторінку входу Google, ви дозволите доступ «Надсилати пошту від вашого імені»,
// і він виведе три змінні, які треба вставити в Render → Environment.
import http from 'node:http';
import crypto from 'node:crypto';
import { exec } from 'node:child_process';

const [clientId = process.env.GMAIL_CLIENT_ID, clientSecret = process.env.GMAIL_CLIENT_SECRET] = process.argv.slice(2);
if (!clientId || !clientSecret) {
  console.error('Вкажіть Client ID і Client secret:\n  npm run gmail:token -- <CLIENT_ID> <CLIENT_SECRET>');
  process.exit(1);
}

const PORT = 5555;
const redirect = `http://127.0.0.1:${PORT}/callback`;
const state = crypto.randomBytes(16).toString('hex');
const verifier = crypto.randomBytes(48).toString('base64url');
const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
const SCOPES = 'https://www.googleapis.com/auth/gmail.send openid email';

const authUrl = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
  client_id: clientId, redirect_uri: redirect, response_type: 'code', scope: SCOPES,
  access_type: 'offline', prompt: 'consent', state, code_challenge: challenge, code_challenge_method: 'S256',
});

const page = (title, body) => `<!doctype html><meta charset="utf-8"><title>${title}</title>
<body style="font-family:system-ui;max-width:560px;margin:60px auto;padding:0 16px;line-height:1.5"><h1>${title}</h1>${body}</body>`;

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, redirect);
  if (url.pathname !== '/callback') { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  if (url.searchParams.get('state') !== state) { res.end(page('Помилка', '<p>Неправильний state. Запустіть скрипт ще раз.</p>')); return; }
  if (url.searchParams.get('error')) { res.end(page('Доступ не надано', `<p>${url.searchParams.get('error')}</p>`)); finish(1); return; }
  try {
    const r = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ code: url.searchParams.get('code'), client_id: clientId, client_secret: clientSecret, redirect_uri: redirect, grant_type: 'authorization_code', code_verifier: verifier }),
    });
    const j = await r.json();
    if (!j.refresh_token) throw new Error(j.error_description || j.error || 'Google не повернув refresh_token');
    let email = '';
    try { email = JSON.parse(Buffer.from(j.id_token.split('.')[1], 'base64url').toString()).email || ''; } catch { /* без email */ }
    res.end(page('Готово ✅', '<p>Можна закрити цю вкладку й повернутися в термінал.</p>'));
    console.log('\nГотово! Додайте ці змінні в Render → сервіс teamixy → Environment:\n');
    console.log(`GMAIL_USER=${email || '<ваша адреса Gmail>'}`);
    console.log(`GMAIL_CLIENT_ID=${clientId}`);
    console.log(`GMAIL_CLIENT_SECRET=${clientSecret}`);
    console.log(`GMAIL_REFRESH_TOKEN=${j.refresh_token}\n`);
    console.log('Нікому не показуйте ці значення: з ними можна надсилати листи від вашого імені.');
    finish(0);
  } catch (e) {
    res.end(page('Помилка', `<p>${String(e.message).replace(/</g, '&lt;')}</p>`));
    console.error('\nПомилка:', e.message);
    finish(1);
  }
});

function finish(code) { setTimeout(() => { server.close(); process.exit(code); }, 300); }

server.listen(PORT, '127.0.0.1', () => {
  console.log('\nВідкрийте це посилання в браузері й увійдіть у Gmail, з якого сайт надсилатиме листи:\n');
  console.log(authUrl + '\n');
  const open = process.platform === 'win32' ? `start "" "${authUrl}"` : process.platform === 'darwin' ? `open "${authUrl}"` : `xdg-open "${authUrl}"`;
  exec(open, () => {});
});
