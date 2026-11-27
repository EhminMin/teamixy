// Перевірка пошти: npm run mail:test -- адреса@gmail.com
// Використовує ті самі змінні середовища, що й сервер (GMAIL_...).
import { sendMail, mailMode, resetEmail } from './mailer.js';

const to = process.argv[2];
if (!to) { console.error('Вкажіть адресу: npm run mail:test -- you@gmail.com'); process.exit(1); }
console.log('Спосіб надсилання:', mailMode());
try {
  await sendMail({ to, ...resetEmail('тест', (process.env.APP_URL || 'http://localhost:3000') + '/#reset-test', 60) });
  console.log(mailMode() === 'console' ? 'Пошта не налаштована: лист показано вище.' : `Лист надіслано на ${to}. Перевірте пошту (і «Спам»).`);
} catch (e) {
  console.error('Не вдалося надіслати:', e.message);
  if (/invalid_grant/.test(e.message)) console.error('Ключ GMAIL_REFRESH_TOKEN недійсний. Перевірте, що застосунок у Google опубліковано (In production), і отримайте ключ заново: npm run gmail:token');
  process.exit(1);
}
