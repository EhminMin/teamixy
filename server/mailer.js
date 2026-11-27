// Надсилання листів. Спосіб обирається за змінними середовища:
//   1) Gmail API (HTTPS, працює на безкоштовному Render):
//        GMAIL_USER, GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN
//   2) Gmail SMTP з паролем застосунку (локально або на платному Render):
//        GMAIL_USER, GMAIL_APP_PASSWORD
//   3) Нічого не задано: лист не надсилається, а виводиться в лог сервера (для розробки).
import crypto from 'node:crypto';
import nodemailer from 'nodemailer';

const env = process.env;
const FROM_NAME = env.MAIL_FROM_NAME || 'Teamixy';
const OAUTH_URL = env.GMAIL_OAUTH_URL || 'https://oauth2.googleapis.com/token';
const API_URL = env.GMAIL_API_URL || 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';

export function mailMode() {
  if (env.GMAIL_USER && env.GMAIL_CLIENT_ID && env.GMAIL_CLIENT_SECRET && env.GMAIL_REFRESH_TOKEN) return 'gmail-api';
  if (env.GMAIL_USER && env.GMAIL_APP_PASSWORD) return 'gmail-smtp';
  return 'console';
}

/* ---------- Gmail API ---------- */
let token = null; // { value, exp }
async function accessToken() {
  if (token && token.exp > Date.now() + 60e3) return token.value;
  const r = await fetch(OAUTH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.GMAIL_CLIENT_ID, client_secret: env.GMAIL_CLIENT_SECRET,
      refresh_token: env.GMAIL_REFRESH_TOKEN, grant_type: 'refresh_token',
    }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error(`Gmail OAuth: ${j.error || r.status} ${j.error_description || ''}`.trim());
  token = { value: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
  return token.value;
}

const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
const wrap76 = (s) => s.replace(/.{1,76}/g, '$&\r\n').trimEnd();
const encodeHeader = (s) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(s)}?=`);

// Лист у форматі RFC 2822 з текстовою й HTML-версіями
export function buildMime({ from, to, subject, text, html }) {
  const boundary = 'tmx_' + crypto.randomBytes(12).toString('hex');
  return [
    `From: ${encodeHeader(FROM_NAME)} <${from}>`,
    `To: ${to}`,
    `Subject: ${encodeHeader(subject)}`,
    'MIME-Version: 1.0',
    `Message-ID: <${crypto.randomUUID()}@${from.split('@')[1] || 'teamixy'}>`,
    `Date: ${new Date().toUTCString()}`,
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    wrap76(b64(text)),
    `--${boundary}`,
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    wrap76(b64(html)),
    `--${boundary}--`,
    '',
  ].join('\r\n');
}

async function sendViaApi(msg) {
  const raw = Buffer.from(buildMime({ ...msg, from: env.GMAIL_USER }), 'utf8').toString('base64url');
  const r = await fetch(API_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await accessToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw }),
  });
  if (!r.ok) {
    if (r.status === 401) token = null;
    const j = await r.json().catch(() => ({}));
    throw new Error(`Gmail API ${r.status}: ${j.error?.message || 'помилка надсилання'}`);
  }
}

/* ---------- Gmail SMTP ---------- */
let smtp = null;
async function sendViaSmtp(msg) {
  smtp ||= nodemailer.createTransport({
    host: 'smtp.gmail.com', port: 465, secure: true,
    auth: { user: env.GMAIL_USER, pass: env.GMAIL_APP_PASSWORD.replace(/\s+/g, '') },
    connectionTimeout: 15000,
  });
  await smtp.sendMail({ from: { name: FROM_NAME, address: env.GMAIL_USER }, to: msg.to, subject: msg.subject, text: msg.text, html: msg.html });
}

export async function sendMail(msg) {
  const mode = mailMode();
  if (mode === 'gmail-api') return sendViaApi(msg);
  if (mode === 'gmail-smtp') return sendViaSmtp(msg);
  console.log(`\n[пошта не налаштована — лист лише в лозі]\nКому: ${msg.to}\nТема: ${msg.subject}\n${msg.text}\n`);
}

/* ---------- Шаблони листів ---------- */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function layout({ title, intro, button, link, outro }) {
  const html = `<!doctype html><html lang="uk"><body style="margin:0;background:#eef7f9;font-family:Arial,Helvetica,sans-serif;color:#0b1a22">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef7f9;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden">
<tr><td style="background:#050e14;padding:20px 28px"><span style="display:inline-block;background:#22d3ee;color:#031a20;font-weight:800;border-radius:8px;padding:4px 9px;margin-right:8px">T</span><span style="color:#f2fbfc;font-size:20px;font-weight:800">teamixy</span></td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 12px;font-size:22px;line-height:28px">${esc(title)}</h1>
<p style="margin:0 0 20px;font-size:15px;line-height:22px;color:#3d5a61">${esc(intro)}</p>
${button ? `<p style="margin:0 0 20px"><a href="${esc(link)}" style="display:inline-block;background:#22d3ee;color:#031a20;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:10px">${esc(button)}</a></p>
<p style="margin:0 0 20px;font-size:13px;line-height:19px;color:#3d5a61">Якщо кнопка не працює, скопіюйте посилання в браузер:<br><a href="${esc(link)}" style="color:#0a7f99;word-break:break-all">${esc(link)}</a></p>` : ''}
<p style="margin:0;font-size:13px;line-height:19px;color:#3d5a61">${esc(outro)}</p>
</td></tr>
<tr><td style="padding:16px 28px;background:#f4fafb;font-size:12px;color:#6b8790">Teamixy — пошук тіммейтів свого рівня. Цей лист надіслано автоматично, відповідати на нього не потрібно.</td></tr>
</table></td></tr></table></body></html>`;
  const text = [title, '', intro, ...(button ? ['', `${button}: ${link}`] : []), '', outro, '', '— Teamixy'].join('\n');
  return { html, text };
}

export function resetEmail(nick, link, minutes) {
  return {
    subject: 'Відновлення пароля Teamixy',
    ...layout({
      title: `Привіт, ${nick}!`,
      intro: `Хтось (сподіваємось, ви) попросив відновити пароль до акаунта Teamixy. Натисніть кнопку, щоб задати новий пароль. Посилання діє ${minutes} хвилин і спрацює лише один раз.`,
      button: 'Задати новий пароль', link,
      outro: 'Якщо ви не просили відновлення, просто проігноруйте цей лист — пароль залишиться тим самим.',
    }),
  };
}

export function passwordChangedEmail(nick, link) {
  return {
    subject: 'Пароль Teamixy змінено',
    ...layout({
      title: `Пароль змінено, ${nick}`,
      intro: `Пароль до вашого акаунта Teamixy щойно змінили (${new Date().toLocaleString('uk-UA', { timeZone: 'Europe/Kyiv' })}, за київським часом). Усі інші пристрої вийшли з акаунта.`,
      button: 'Відкрити Teamixy', link,
      outro: 'Якщо це були не ви, одразу відновіть пароль через «Забули пароль?» на сторінці входу і напишіть нам через «Написати нам».',
    }),
  };
}
