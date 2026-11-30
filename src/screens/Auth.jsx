import React, { useEffect, useRef, useState } from 'react';
import { LogIn, UserPlus, Mail, Lock, UserRound, ArrowLeft, MailCheck, KeyRound } from 'lucide-react';
import { useStore, apiRequest } from '../state/store.jsx';
import { navigate, Link } from '../lib/router.jsx';
import { validateNick } from '../lib/logic.js';
import { Button, TextInput, Segmented, Checkbox, Alert, EmptyState } from '../components/ui.jsx';
import { PhotoBg } from '../components/cosmetics.jsx';
import { LogoMark } from '../components/layout.jsx';

export default function Auth({ mode: initial = 'login' }) {
  if (initial === 'forgot') return <Forgot />;
  const { applyState, toast } = useStore();
  const [mode, setMode] = useState(initial);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nick, setNick] = useState('');
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState({});
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const [google, setGoogle] = useState(null); // { credential, email, suggestedNick } — новий гравець із Google
  const reg = mode === 'register';

  const switchMode = (m) => { setMode(m); setErrors({}); setErr(null); navigate(m === 'register' ? 'register' : 'login'); };

  const submit = async (e) => {
    e.preventDefault();
    setErr(null);
    const f = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) f.email = 'Вкажіть коректний email';
    if (reg && password.length < 8) f.password = 'Пароль — щонайменше 8 символів';
    if (!reg && !password) f.password = 'Введіть пароль';
    if (reg) { const n = validateNick(nick); if (n) f.nick = n; if (!agree) f.agree = 'Потрібно погодитись з умовами та правилами'; }
    setErrors(f);
    if (Object.keys(f).length) { document.getElementById(`a-${Object.keys(f)[0]}`)?.focus(); return; }
    setBusy(true);
    try {
      const s = await apiRequest('POST', reg ? '/auth/register' : '/auth/login', reg ? { email, password, nick, agree } : { email, password });
      applyState(s);
      if (reg) {
        toast({ kind: 'success', title: `Вітаємо в Teamixy, ${s.me.nick}!`, text: 'Додайте гру й Discord — і вас зможуть знайти.', action: { label: 'Налаштувати профіль', onClick: () => navigate('me') } });
        navigate('home');
      } else {
        toast({ kind: 'success', title: `З поверненням, ${s.me.nick}` });
        navigate('home');
      }
    } catch (ex) {
      if (ex.fields && Object.keys(ex.fields).length) setErrors(ex.fields);
      else setErr(ex.message);
    } finally { setBusy(false); }
  };

  if (google) return <GoogleNick data={google} onBack={() => setGoogle(null)} />;

  return (
    <div className="auth-page">
      <div className="auth-bg" aria-hidden="true"><PhotoBg name="banner-palms" /></div>
      <section className="card auth-card" aria-labelledby="auth-t">
        <div className="auth-card__brand"><LogoMark size={44} /><span className="logo__word">teamixy</span></div>
        <h1 id="auth-t" className="auth-card__title">{reg ? <>Створи <span className="hl">акаунт</span></> : <>Вхід у <span className="hl">лобі</span></>}</h1>
        <p className="t-body-s muted auth-card__lead">{reg ? 'Тіммейти твого рівня, мова, мікрофон і репутація — ще до першої гри.' : 'Увійди, щоб продовжити пошук тіммейтів.'}</p>
        <Segmented block label="Вхід або реєстрація" value={mode} onChange={switchMode}
          options={[{ value: 'login', label: 'Вхід', icon: LogIn }, { value: 'register', label: 'Реєстрація', icon: UserPlus }]} />
        <form className="auth-form" onSubmit={submit} noValidate>
          {err && <Alert tone="error">{err}</Alert>}
          <TextInput id="a-email" label="Email" type="email" icon={Mail} autoComplete="email" placeholder="name@gmail.com" value={email}
            onChange={(e) => { setEmail(e.target.value); setErrors((x) => ({ ...x, email: null })); }} error={errors.email} />
          {reg && (
            <TextInput id="a-nick" label="Нікнейм" icon={UserRound} autoComplete="nickname" placeholder="Напр. NightFox" value={nick} hint="3–20 символів, його бачать інші гравці"
              onChange={(e) => { setNick(e.target.value); setErrors((x) => ({ ...x, nick: null })); }} error={errors.nick} />
          )}
          <TextInput id="a-password" label="Пароль" type="password" icon={Lock} autoComplete={reg ? 'new-password' : 'current-password'} placeholder={reg ? 'Щонайменше 8 символів' : 'Ваш пароль'} value={password}
            hint={reg ? 'Щонайменше 8 символів' : undefined}
            onChange={(e) => { setPassword(e.target.value); setErrors((x) => ({ ...x, password: null })); }} error={errors.password} />
          {reg && (
            <div className="stack gap-1">
              <Checkbox checked={agree} onChange={(v) => { setAgree(v); setErrors((x) => ({ ...x, agree: null })); }}
                label={<span>Мені є 13 років, я погоджуюсь з <Link to="terms">умовами</Link>, <Link to="rules">правилами чату</Link> і <Link to="privacy">політикою приватності</Link></span>} />
              {errors.agree && <div className="field__error" role="alert">{errors.agree}</div>}
            </div>
          )}
          <Button type="submit" size="lg" block arrow loading={busy}>{reg ? 'Створити акаунт' : 'Увійти'}</Button>
        </form>
        <GoogleSignIn onNeedNick={setGoogle} />
        <p className="t-caption muted auth-card__foot">
          {reg ? <>Вже є акаунт? <button type="button" className="link-btn" onClick={() => switchMode('login')}>Увійти</button></>
            : <>Ще немає акаунта? <button type="button" className="link-btn" onClick={() => switchMode('register')}>Зареєструватися</button>
              <span className="auth-card__sep">·</span><Link to="forgot">Забули пароль?</Link></>}
        </p>
      </section>
    </div>
  );
}

function AuthFrame({ children, title, lead }) {
  return (
    <div className="auth-page">
      <div className="auth-bg" aria-hidden="true"><PhotoBg name="banner-palms" /></div>
      <section className="card auth-card" aria-labelledby="auth-t">
        <div className="auth-card__brand"><LogoMark size={44} /><span className="logo__word">teamixy</span></div>
        <h1 id="auth-t" className="auth-card__title">{title}</h1>
        {lead && <p className="t-body-s muted auth-card__lead">{lead}</p>}
        {children}
      </section>
    </div>
  );
}


/* ---------- Вхід через Google ---------- */
let gsiPromise = null;
const loadGsi = () => (gsiPromise ||= new Promise((resolve, reject) => {
  if (window.google?.accounts?.id) return resolve(window.google);
  const el = document.createElement('script');
  el.src = 'https://accounts.google.com/gsi/client'; el.async = true; el.defer = true;
  el.onload = () => resolve(window.google);
  el.onerror = () => { gsiPromise = null; reject(new Error('gsi')); };
  document.head.appendChild(el);
}));

function GoogleSignIn({ onNeedNick }) {
  const { applyState, toast } = useStore();
  const box = useRef(null);
  const [clientId, setClientId] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => { apiRequest('GET', '/config').then((c) => setClientId(c.googleClientId || null)).catch(() => {}); }, []);

  useEffect(() => {
    if (!clientId || !box.current) return undefined;
    let dead = false;
    loadGsi().then((google) => {
      if (dead || !box.current) return;
      google.accounts.id.initialize({
        client_id: clientId,
        callback: async ({ credential }) => {
          setErr(null);
          try {
            const r = await apiRequest('POST', '/auth/google', { credential });
            if (r.needNick) { onNeedNick({ credential, email: r.email, suggestedNick: r.suggestedNick }); return; }
            applyState(r);
            toast({ kind: 'success', title: `З поверненням, ${r.me.nick}` });
            navigate('home');
          } catch (ex) { setErr(ex.message); }
        },
      });
      box.current.innerHTML = '';
      google.accounts.id.renderButton(box.current, { theme: 'filled_black', size: 'large', shape: 'pill', text: 'continue_with', width: Math.min(box.current.clientWidth || 320, 400), locale: 'uk' });
    }).catch(() => setErr('Не вдалося завантажити вхід через Google. Перевірте з’єднання'));
    return () => { dead = true; };
  }, [clientId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!clientId) return null;
  return (
    <div className="stack gap-2">
      <div className="auth-or" aria-hidden="true">або</div>
      <div className="auth-google" ref={box} />
      {err && <Alert tone="error">{err}</Alert>}
    </div>
  );
}

function GoogleNick({ data, onBack }) {
  const { applyState, toast } = useStore();
  const [nick, setNick] = useState(data.suggestedNick || '');
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState({});
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setErr(null);
    const f = {};
    const n = validateNick(nick); if (n) f.nick = n;
    if (!agree) f.agree = 'Потрібно погодитись з умовами та правилами';
    setErrors(f);
    if (Object.keys(f).length) return;
    setBusy(true);
    try {
      const s = await apiRequest('POST', '/auth/google', { credential: data.credential, nick, agree });
      applyState(s);
      toast({ kind: 'success', title: `Вітаємо в Teamixy, ${s.me.nick}!`, text: 'Додайте гру й Discord — і вас зможуть знайти.', action: { label: 'Налаштувати профіль', onClick: () => navigate('me') } });
      navigate('home');
    } catch (ex) {
      if (ex.fields && Object.keys(ex.fields).length) setErrors(ex.fields); else setErr(ex.message);
    } finally { setBusy(false); }
  };
  return (
    <AuthFrame title={<>Майже <span className="hl">готово</span></>} lead={`Акаунт Google ${data.email}. Оберіть нікнейм — його бачитимуть інші гравці.`}>
      <form className="auth-form" onSubmit={submit} noValidate>
        {err && <Alert tone="error">{err}</Alert>}
        <TextInput id="g-nick" label="Нікнейм" icon={UserRound} autoComplete="nickname" placeholder="Напр. NightFox" value={nick} hint="3–20 символів, його бачать інші гравці"
          onChange={(e) => { setNick(e.target.value); setErrors((x) => ({ ...x, nick: null })); }} error={errors.nick} />
        <div className="stack gap-1">
          <Checkbox checked={agree} onChange={(v) => { setAgree(v); setErrors((x) => ({ ...x, agree: null })); }}
            label={<span>Мені є 13 років, я погоджуюсь з <Link to="terms">умовами</Link>, <Link to="rules">правилами чату</Link> і <Link to="privacy">політикою приватності</Link></span>} />
          {errors.agree && <div className="field__error" role="alert">{errors.agree}</div>}
        </div>
        <Button type="submit" size="lg" block arrow loading={busy}>Створити акаунт</Button>
      </form>
      <p className="t-caption muted auth-card__foot"><button type="button" className="link-btn" onClick={onBack}>Скасувати</button></p>
    </AuthFrame>
  );
}

/* ---------- Забули пароль: запит листа ---------- */
function Forgot() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) { setError('Вкажіть коректний email'); document.getElementById('f-email')?.focus(); return; }
    setBusy(true); setError(null);
    try { await apiRequest('POST', '/auth/forgot', { email }); setSent(true); }
    catch (ex) { setError(ex.fields?.email || ex.message); } finally { setBusy(false); }
  };
  if (sent) return (
    <AuthFrame title={<>Перевірте <span className="hl">пошту</span></>}>
      <div className="auth-sent"><MailCheck aria-hidden="true" /><p className="t-body-s">Якщо акаунт з адресою <b>{email.trim()}</b> існує, ми надіслали на неї лист із посиланням для нового пароля. Посилання діє 60 хвилин.</p></div>
      <p className="t-caption muted">Листа немає? Перевірте папку «Спам» або «Промоакції» і зачекайте кілька хвилин.</p>
      <Button variant="secondary" block icon={ArrowLeft} onClick={() => navigate('login')}>До входу</Button>
    </AuthFrame>
  );
  return (
    <AuthFrame title={<>Забули <span className="hl">пароль?</span></>} lead="Вкажіть email акаунта — надішлемо посилання, щоб задати новий пароль.">
      <form className="auth-form" onSubmit={submit} noValidate>
        <TextInput id="f-email" label="Email" type="email" icon={Mail} autoComplete="email" placeholder="name@gmail.com" value={email}
          onChange={(e) => { setEmail(e.target.value); setError(null); }} error={error} />
        <Button type="submit" size="lg" block arrow loading={busy}>Надіслати посилання</Button>
      </form>
      <p className="t-caption muted auth-card__foot"><button type="button" className="link-btn" onClick={() => navigate('login')}>Повернутися до входу</button></p>
    </AuthFrame>
  );
}

/* ---------- Новий пароль за посиланням з листа ---------- */
export function ResetPassword({ token }) {
  const { applyState, toast, status } = useStore();
  const [check, setCheck] = useState({ state: 'loading' });
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  React.useEffect(() => {
    apiRequest('GET', `/auth/reset/${encodeURIComponent(token)}`)
      .then((r) => setCheck({ state: 'ok', nick: r.nick }))
      .catch((e) => setCheck({ state: 'bad', message: e.message }));
  }, [token]);
  const submit = async (e) => {
    e.preventDefault();
    const f = {};
    if (password.length < 8) f.password = 'Пароль — щонайменше 8 символів';
    else if (password !== repeat) f.repeat = 'Паролі не збігаються';
    setErrors(f);
    if (Object.keys(f).length) return;
    setBusy(true);
    try {
      const s = await apiRequest('POST', '/auth/reset', { token, password });
      applyState(s);
      toast({ kind: 'success', title: 'Пароль змінено', text: 'Ви увійшли з новим паролем. Інші пристрої вийшли з акаунта.' });
      navigate('home');
    } catch (ex) {
      if (ex.status === 410) setCheck({ state: 'bad', message: ex.message });
      else setErrors(ex.fields && Object.keys(ex.fields).length ? ex.fields : { password: ex.message });
    } finally { setBusy(false); }
  };
  if (check.state === 'loading') return <AuthFrame title={<>Новий <span className="hl">пароль</span></>}><span className="splash__dot" aria-label="Перевіряємо посилання" style={{ margin: '8px auto' }} /></AuthFrame>;
  if (check.state === 'bad') return (
    <AuthFrame title={<>Посилання <span className="hl">недійсне</span></>}>
      <EmptyState compact art="inbox" title="Посилання застаріло або вже використане" text="Посилання з листа діє 60 хвилин і лише один раз. Попросіть нове.">
        <Button onClick={() => navigate(status === 'ready' ? 'me' : 'forgot')}>{status === 'ready' ? 'До профілю' : 'Надіслати нове посилання'}</Button>
      </EmptyState>
    </AuthFrame>
  );
  return (
    <AuthFrame title={<>Новий <span className="hl">пароль</span></>} lead={`Акаунт ${check.nick}. Придумайте новий пароль — після збереження ви одразу увійдете.`}>
      <form className="auth-form" onSubmit={submit} noValidate>
        <TextInput id="r-password" label="Новий пароль" type="password" icon={Lock} autoComplete="new-password" hint="Щонайменше 8 символів" value={password}
          onChange={(e) => { setPassword(e.target.value); setErrors({}); }} error={errors.password} />
        <TextInput id="r-repeat" label="Повторіть пароль" type="password" icon={KeyRound} autoComplete="new-password" value={repeat}
          onChange={(e) => { setRepeat(e.target.value); setErrors({}); }} error={errors.repeat} />
        <Button type="submit" size="lg" block arrow loading={busy}>Зберегти пароль</Button>
      </form>
    </AuthFrame>
  );
}
