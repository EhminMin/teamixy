import React, { useState } from 'react';
import { ArrowLeft, Send } from 'lucide-react';
import { useStore, apiRequest } from '../state/store.jsx';
import { goBack, Link } from '../lib/router.jsx';
import { Button, TextInput, TextArea, Select, Alert } from '../components/ui.jsx';
import { ECONOMY, RARITY, RARITY_ORDER } from '../data/cosmetics.js';
import { REVIEW_WINDOW_H, INVITE_TIMEOUT_MIN } from '../data/demo.js';

export const INFO_PAGES = {
  rules: { eyebrow: 'Спільнота', title: 'Правила чату' },
  safety: { eyebrow: 'Спільнота', title: 'Безпека й скарги' },
  ratings: { eyebrow: 'Спільнота', title: 'Рейтинг і відгуки' },
  help: { eyebrow: 'Підтримка', title: 'Допомога' },
  contact: { eyebrow: 'Підтримка', title: 'Написати нам' },
  privacy: { eyebrow: 'Підтримка', title: 'Політика приватності' },
  terms: { eyebrow: 'Підтримка', title: 'Умови користування' },
};

const P = ({ children }) => <p className="t-body info-p">{children}</p>;
const H = ({ children }) => <h2 className="t-h4 info-h">{children}</h2>;
const L = ({ items }) => <ul className="info-list">{items.map((t) => <li key={t}>{t}</li>)}</ul>;

function Rules() {
  return (<>
    <P>Чат Teamixy існує для того, щоб швидко знайти людей на гру. Ці правила діють у загальних каналах і приватних повідомленнях.</P>
    <H>Можна</H>
    <L items={['Шукати тіммейтів, писати про гру, рівень, режим і час.', 'Ділитися порадами, записами матчів і враженнями від гри.', 'Писати українською, англійською, польською чи німецькою.']} />
    <H>Не можна</H>
    <L items={['Образи, погрози, цькування, мова ненависті й дискримінація.', 'Спам, реклама, флуд однаковими повідомленнями.', 'Продаж акаунтів, бустинг, чіти й посилання на них.', 'Публікація чужих особистих даних.', 'Контент 18+ і шахрайські посилання.']} />
    <H>Що буде за порушення</H>
    <P>Будь-хто може поскаржитися на повідомлення чи профіль. Скарги переглядає модерація: за порушення можливе попередження, тимчасове обмеження чату або видалення акаунта.</P>
    <P>Якщо хтось вам неприємний, його можна приховати через меню біля повідомлення. Його повідомлення і профіль зникнуть для вас, а повернути можна будь-коли в чаті.</P>
  </>);
}

function Safety() {
  return (<>
    <P>Teamixy допомагає знайти людей до першої гри, тому ми показуємо репутацію, мову й рівень заздалегідь. Ось як залишатися в безпеці.</P>
    <H>Перед грою</H>
    <L items={['Дивіться на репутацію й теги відгуків: «Токсична поведінка» чи «Покинув гру» видно одразу.', 'Discord-тег стає видно лише після того, як обидва погодились на гру.', 'Не переходьте за підозрілими посиланнями й не передавайте нікому пароль від ігрових акаунтів.']} />
    <H>Якщо щось пішло не так</H>
    <L items={['Поскаржтеся: у профілі гравця меню «⋯» → «Поскаржитися», у чаті — меню біля повідомлення.', 'Заблокуйте гравця: він не зможе вас запросити чи написати, а ви не бачитимете його в пошуку.', 'Залиште чесний відгук після гри — він допоможе іншим.']} />
    <P>Якщо ситуація загрожує життю чи здоровʼю, звертайтеся до поліції за номером 102.</P>
  </>);
}

function Ratings() {
  return (<>
    <P>Репутація — це середня оцінка з відгуків, які гравці залишають одне одному після домовлених ігор.</P>
    <H>Як залишити відгук</H>
    <L items={[`Домовтеся про гру через запрошення. Запрошення чекає відповіді ${INVITE_TIMEOUT_MIN} хвилин.`, 'Коли настане час гри, вона зʼявиться в «Мої ігри» → «Завершені».', `Відгук можна залишити протягом ${REVIEW_WINDOW_H} годин після початку гри, один раз на гру.`, 'Якщо гра не відбулась, позначте це — така позначка не впливає на рейтинг.']} />
    <H>Чесність відгуків</H>
    <L items={['Відгук можна залишити лише тому, з ким справді домовлялись про гру.', 'Для оцінки 1–2 потрібно вказати причину: тег або коментар від 10 символів.', 'Коментар — про гру, а не про особу. Образливі відгуки модерація прибирає.']} />
    <H>Монети й рулетка</H>
    <P>За відгук ви отримуєте +{ECONOMY.review} монет, а раз на {ECONOMY.freeEveryH} години доступна безкоштовна спроба. Платна спроба коштує {ECONOMY.spinCost} монет, повтор предмета повертає +{ECONOMY.duplicate}. Шанси: {RARITY_ORDER.map((r) => `${RARITY[r].label.toLowerCase()} ${RARITY[r].weight}%`).join(', ')}. Монети внутрішні: їх не можна купити чи вивести.</P>
  </>);
}

function Help() {
  const faq = [
    ['Як знайти тіммейта?', 'Заповніть профіль (гра, рівень, мови, розклад), відкрийте «Пошук», оберіть гру й фільтри та надішліть запрошення гравцю, який підходить.'],
    ['Чому мене не знаходять у пошуку?', 'Перевірте, що в профілі додано хоча б одну гру, вказано мови й розклад. Пошук порівнює рівень, мову, мікрофон і час.'],
    ['Як побачити Discord гравця?', 'Discord відкривається обом після того, як запрошення прийнято.'],
    ['Що таке демо-профілі?', 'Це приклади гравців, щоб сайт не був порожнім на старті. Вони позначені як демо, автоматично приймають запрошення і коротко відповідають у приватних повідомленнях.'],
    ['Забув пароль. Що робити?', 'На сторінці входу натисніть «Забули пароль?» і вкажіть email акаунта. Ми надішлемо лист із посиланням, яке діє 60 хвилин. Листа немає — перевірте «Спам» і «Промоакції».'],
    ['Як видалити акаунт?', 'Профіль → «Акаунт» → «Видалити акаунт». Профіль, повідомлення, запрошення й відгуки буде видалено.'],
  ];
  return (<>
    {faq.map(([q, a]) => <details key={q} className="info-faq"><summary>{q}</summary><p className="t-body-s muted">{a}</p></details>)}
    <P>Не знайшли відповідь? <Link to="contact">Напишіть нам</Link>.</P>
  </>);
}

function Contact() {
  const { status, state, toast } = useStore();
  const authed = status === 'ready';
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Питання');
  const [text, setText] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErrors({});
    try {
      await apiRequest('POST', '/feedback', { email: authed ? state.me.email : email, topic, text });
      setSent(true); toast({ kind: 'success', title: 'Повідомлення надіслано', text: 'Дякуємо! Відповімо на email.' });
    } catch (ex) { setErrors(ex.fields && Object.keys(ex.fields).length ? ex.fields : { text: ex.message }); } finally { setBusy(false); }
  };
  if (sent) return <Alert tone="success">Повідомлення отримано. Ми відповімо на {authed ? state.me.email : email}.</Alert>;
  return (
    <form className="stack gap-4" onSubmit={submit} noValidate>
      <P>Питання, ідея чи проблема з акаунтом — напишіть, і ми відповімо на email.</P>
      {!authed && <TextInput id="c-email" label="Ваш email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} autoComplete="email" />}
      <Select label="Тема" value={topic} onChange={(e) => setTopic(e.target.value)} options={['Питання', 'Проблема з акаунтом', 'Скарга', 'Ідея', 'Інше'].map((x) => ({ value: x, label: x }))} />
      <TextArea id="c-text" label="Повідомлення" rows={5} value={text} counterMax={2000} onChange={(e) => setText(e.target.value.slice(0, 2000))} error={errors.text} />
      <div><Button type="submit" icon={Send} loading={busy}>Надіслати</Button></div>
    </form>
  );
}

function Privacy() {
  return (<>
    <P>Ми збираємо лише те, що потрібно для пошуку тіммейтів, і не продаємо дані третім особам.</P>
    <H>Які дані ми зберігаємо</H>
    <L items={['Email і хеш пароля (сам пароль ми не знаємо). На email надходять лише службові листи: відновлення й зміна пароля.', 'Дані профілю, які ви заповнюєте: нікнейм, імʼя, вік, ігри, рівні, мови, розклад, опис, Discord, фото, записи матчів.', 'Запрошення, ігри, відгуки, повідомлення в чаті й приватні повідомлення, скарги.', 'Час останнього візиту — щоб показувати статус «онлайн».']} />
    <H>Хто що бачить</H>
    <L items={['Профіль бачать усі зареєстровані гравці. Вік — лише якщо ввімкнено «Показувати вік».', 'Discord бачить лише той, з ким ви домовились про гру.', 'Email не бачить ніхто з гравців.']} />
    <H>Cookie</H>
    <P>Ми використовуємо одну технічну cookie для входу в акаунт. Налаштування інтерфейсу (тема, мова, фільтри) зберігаються у вашому браузері.</P>
    <H>Ваші права</H>
    <P>Ви можете змінити дані профілю будь-коли або видалити акаунт разом з усіма даними в розділі «Профіль → Акаунт». З питань щодо даних — <Link to="contact">напишіть нам</Link>.</P>
  </>);
}

function Terms() {
  return (<>
    <P>Користуючись Teamixy, ви погоджуєтесь із цими умовами.</P>
    <L items={['Сервісом можна користуватися з 13 років.', 'Один акаунт на людину. Не видавайте себе за інших.', 'Дотримуйтесь правил чату й поважайте інших гравців.', 'Монети й предмети внутрішні, не мають грошової вартості, їх не можна купити, продати чи вивести.', 'Teamixy не повʼязаний з розробниками ігор. Назви ігор належать їхнім власникам.', 'Ми можемо обмежити або видалити акаунт за порушення правил.', 'Сервіс надається «як є». Ми стараємося, щоб він працював стабільно, але не гарантуємо безперервної роботи.']} />
    <P>Teamixy — навчальний проєкт студентів Національного університету «Львівська політехніка».</P>
  </>);
}

const BODY = { rules: Rules, safety: Safety, ratings: Ratings, help: Help, contact: Contact, privacy: Privacy, terms: Terms };

export default function Info({ page }) {
  const meta = INFO_PAGES[page];
  const Body = BODY[page];
  return (
    <div className="info-page">
      <Button variant="ghost" size="xs" icon={ArrowLeft} className="back-btn" onClick={() => goBack('home')}>Назад</Button>
      <section className="card info-card" aria-labelledby="info-t">
        <span className="eyebrow">{meta.eyebrow}</span>
        <h1 id="info-t" className="t-h2">{meta.title}</h1>
        <div className="info-body"><Body /></div>
      </section>
    </div>
  );
}
