import React, { useState } from 'react';
import { LogIn, UserPlus, Mail, Lock, UserRound } from 'lucide-react';
import { useStore, apiRequest } from '../state/store.jsx';
import { navigate, Link } from '../lib/router.jsx';
import { validateNick } from '../lib/logic.js';
import { Button, TextInput, Segmented, Checkbox, Alert } from '../components/ui.jsx';
import { PhotoBg } from '../components/cosmetics.jsx';
import { LogoMark } from '../components/layout.jsx';

export default function Auth({ mode: initial = 'login' }) {
  const { applyState, toast } = useStore();
  const [mode, setMode] = useState(initial);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nick, setNick] = useState('');
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState({});
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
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
        toast({ kind: 'success', title: `Вітаємо в Teamixy, ${s.me.nick}!`, text: 'Додайте гру й Discord — і вас зможуть знайти.' });
        navigate('me');
      } else {
        toast({ kind: 'success', title: `З поверненням, ${s.me.nick}` });
        navigate('home');
      }
    } catch (ex) {
      if (ex.fields && Object.keys(ex.fields).length) setErrors(ex.fields);
      else setErr(ex.message);
    } finally { setBusy(false); }
  };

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
          <TextInput id="a-email" label="Email" type="email" icon={Mail} autoComplete="email" value={email}
            onChange={(e) => { setEmail(e.target.value); setErrors((x) => ({ ...x, email: null })); }} error={errors.email} />
          {reg && (
            <TextInput id="a-nick" label="Нікнейм" icon={UserRound} autoComplete="nickname" value={nick} hint="3–20 символів, його бачать інші гравці"
              onChange={(e) => { setNick(e.target.value); setErrors((x) => ({ ...x, nick: null })); }} error={errors.nick} />
          )}
          <TextInput id="a-password" label="Пароль" type="password" icon={Lock} autoComplete={reg ? 'new-password' : 'current-password'} value={password}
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
        <p className="t-caption muted auth-card__foot">
          {reg ? <>Вже є акаунт? <button type="button" className="link-btn" onClick={() => switchMode('login')}>Увійти</button></>
            : <>Ще немає акаунта? <button type="button" className="link-btn" onClick={() => switchMode('register')}>Зареєструватися</button>
              <span className="auth-card__sep">·</span><Link to="help">Забули пароль?</Link></>}
        </p>
      </section>
    </div>
  );
}
