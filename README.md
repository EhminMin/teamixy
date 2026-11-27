# Teamixy

Сервіс пошуку тіммейтів для онлайн-ігор: реєстрація, відновлення пароля через Gmail, профіль з іграми й розкладом, пошук за рівнем, мовою, мікрофоном і часом, запрошення на гру, відгуки й репутація, загальний чат і приватні повідомлення, крутки з косметикою, світла й темна теми, UA / EN.

**Стек:** React 18 + Vite (фронтенд), Node.js + Express (API), PostgreSQL (дані). Один сервер віддає і сайт, і API.

## Структура

```
server/
  index.js       API, сесії, віддача зібраного сайту
  db.js          підключення до PostgreSQL
  schema.sql     таблиці (створюються автоматично під час старту)
  seed.js        демо-профілі для порожньої бази
  remove-demo.js видалення демо-профілів
  mailer.js      надсилання листів (Gmail API / Gmail SMTP)
  gmail-token.js одноразове отримання ключа Gmail
  mail-test.js   тестовий лист
src/             фронтенд (React)
render.yaml      налаштування для Render
```

## Деплой на Render

1. Залийте папку в репозиторій на GitHub.
2. dashboard.render.com → **New → Blueprint** → оберіть репозиторій → **Apply**.
   Render створить базу `teamixy-db` і сервіс `teamixy` з `render.yaml`.
3. Після збірки сайт відкриється за адресою `https://teamixy.onrender.com` (або схожою).

Таблиці створюються самі під час першого запуску, демо-профілі додаються в порожню базу.

**Обмеження безкоштовного плану Render:**
- сервіс засинає після 15 хв без відвідувачів, перше відкриття після цього триває до хвилини;
- безкоштовна база PostgreSQL працює 30 днів, потім її треба перевести на платний план (від ~$6/міс) або перенести дані. Альтернатива: безкоштовна база на Neon (neon.tech) — вставте її адресу у змінну `DATABASE_URL` сервісу.

## Пошта (відновлення пароля через Gmail)

Безкоштовний Render блокує поштові порти SMTP (25, 465, 587), тому сайт надсилає листи через **Gmail API** — звичайними HTTPS-запитами. Налаштування займає ~10 хвилин і робиться один раз.

1. **Google Cloud.** Відкрийте console.cloud.google.com, створіть проєкт «Teamixy».
2. **Увімкніть Gmail API:** APIs & Services → Library → «Gmail API» → Enable.
3. **Екран згоди:** APIs & Services → OAuth consent screen (Google Auth Platform) → Get started.
   Назва «Teamixy», ваш email, тип **External** → Create. У розділі **Audience** натисніть **Publish app** → Confirm.
   Це важливо: у режимі «Testing» ключ перестає діяти через 7 днів.
4. **Ключі клієнта:** Clients (Credentials) → Create client → тип **Desktop app** → Create. Скопіюйте Client ID і Client secret.
5. **Отримайте ключ доступу** на своєму компʼютері, у папці проєкту:
   ```bash
   npm install
   npm run gmail:token -- <CLIENT_ID> <CLIENT_SECRET>
   ```
   Відкриється вхід Google. Увійдіть у Gmail, з якого надсилатимуться листи. Google попередить «Google hasn't verified this app» — це ваш власний застосунок: Advanced → Go to Teamixy (unsafe) → Continue. Скрипт виведе 4 змінні.
6. **Render:** сервіс teamixy → Environment → додайте `GMAIL_USER`, `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN` → Save. Сервіс перезапуститься, у лозі буде `Пошта: Gmail API`.

Перевірити локально: задайте ці 4 змінні й виконайте `npm run mail:test -- ваша@адреса`.

Інший варіант — пароль застосунку Gmail (`GMAIL_USER` + `GMAIL_APP_PASSWORD`, SMTP). Він простіший, але на безкоштовному Render не працює через заблоковані порти; підходить для локального запуску або платного плану.

Без налаштованої пошти сайт працює, але лист для відновлення лише виводиться в лог сервера.

Ліміти Gmail: звичайний акаунт може надсилати до ~500 листів на добу — для навчального проєкту з запасом.

## Локальний запуск

Потрібні Node.js 20+ і PostgreSQL.

```bash
npm install
createdb teamixy
export DATABASE_URL=postgres://postgres:postgres@localhost:5432/teamixy
npm run dev        # API на :3000, сайт на http://localhost:5173
```

Або як на сервері: `npm run build && npm start` → http://localhost:3000

## Змінні середовища

| Змінна | Призначення |
| --- | --- |
| `DATABASE_URL` | адреса PostgreSQL (обовʼязково) |
| `PORT` | порт сервера (Render задає сам) |
| `NODE_ENV=production` | захищені cookie (лише HTTPS) |
| `SEED_DEMO=false` | не додавати демо-профілі |
| `GOOGLE_CLIENT_ID` | вхід через Google (Web client ID). Без нього кнопки Google на сайті немає |
| `PGSSL=true/false` | примусово увімкнути / вимкнути SSL до бази |
| `GMAIL_USER` | адреса Gmail, з якої йдуть листи |
| `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN` | Gmail API (див. «Пошта») |
| `GMAIL_APP_PASSWORD` | замість трьох попередніх: SMTP з паролем застосунку |
| `APP_URL` | адреса сайту в листах (на Render визначається сама) |

## Демо-профілі

14 прикладів гравців, щоб сайт не був порожнім. Вони позначені «Демо», увійти під ними не можна, вони автоматично приймають запрошення й коротко відповідають у приватних. Прибрати: `npm run demo:remove` (на Render: Shell сервісу на платному плані, або тимчасово виконати локально з `DATABASE_URL` від External URL бази) і задати `SEED_DEMO=false`.

## Безпека

- паролі зберігаються як bcrypt-хеш, сесія — httpOnly cookie;
- змінювати дані можна лише JSON-запитами (захист від CSRF);
- монети, крутки, відгуки й запрошення перевіряються на сервері;
- обмеження частоти для входу, реєстрації, чату й запрошень;
- Discord гравця видно лише після домовленої гри, email не видно нікому.

- відновлення пароля: одноразове посилання на 60 хв (у базі лише хеш), після зміни всі сесії завершуються, на пошту приходить сповіщення.

## Що поки не реалізовано

- підтвердження email під час реєстрації;
- панель модератора: скарги й звернення зберігаються в таблицях `reports` і `feedback`, їх можна переглядати в базі.


## Вхід через Google

1. Google Cloud → APIs & Services → Credentials (або Google Auth Platform → Clients) → Create client → **Web application**.
2. **Authorized JavaScript origins**: адреса сайту (`https://teamixy-xxxx.onrender.com`) і для локальної перевірки `http://localhost:3000`. Redirect URI не потрібен.
3. Скопіюйте **Client ID** і додайте на Render змінну `GOOGLE_CLIENT_ID`.
4. Якщо акаунта з такою поштою ще немає, гравець обирає нікнейм і погоджується з правилами. Якщо є, він просто входить.
