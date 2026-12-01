import React from 'react';
import { Home, Search, Swords, UserRound, Sun, Moon, MessageSquare, Sparkles, ArrowUp, LogIn } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { Link } from '../lib/router.jsx';
import { Avatar, Button, cx } from './ui.jsx';
import { inviteState, reviewOpen } from '../lib/logic.js';
import { CoinHud, PhotoBg } from './cosmetics.jsx';
import { getLang, setLang, onLangChange } from '../i18n/index.js';

// Перемикач мови інтерфейсу (Figma: Lang pill «UA · EN»)
export function LangPill({ className }) {
  const [lang, set] = React.useState(getLang());
  React.useEffect(() => onLangChange(set), []);
  return (
    <span className={cx('lang-pill', className)} role="group" aria-label="Мова інтерфейсу">
      <button type="button" aria-pressed={lang === 'uk'} onClick={() => setLang('uk')} lang="uk">UA</button>
      <span aria-hidden="true">·</span>
      <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')} lang="en">EN</button>
    </span>
  );
}

// Фон-смуга під шапкою — як у макетах Figma (Backdrop → Banner Scene), однаковий для обох тем
const PAGE_BACKDROP = {
  search: 'banner-grid', results: 'banner-grid',       // пошук і результати — одна сцена
  player: 'banner-ocean', review: 'banner-ocean',
  games: 'banner-dusk', invite: 'banner-dusk',         // «Мої ігри» і запрошення
  me: 'banner-palms', spin: 'banner-gold',
  chat: 'banner-city', dm: 'banner-city', system: 'banner-grid',
};
function backdropFor(route) {
  return PAGE_BACKDROP[route.name] || 'banner-grid';
}

// Знак: геймпад із літерою «T» (compact-варіант з Figma: більші хрестовина й кнопки)
export function LogoMark({ size = 32, tile = true, title }) {
  const d = 'M511 252 L457 252 Q447 252 438.9 246.1 L415.4 228.7 Q409 224 401 224 L328 224 Q300 224 288.6 249.6 L212.5 419.4 Q206 434 215.8 446.6 L280.2 529.4 Q290 542 306 542 L383 542 Q397 542 397 556 L397 728 Q397 731 399.2 733 L467.6 796.9 Q472 801 472 795 L472 486 Q472 481 467 481 L347 481 Q343 481 340.3 478.1 L303 438.2 Q301 436 304 436 L718 436 Q721 436 719 438.2 L681.7 478.1 Q679 481 675 481 L555 481 Q550 481 550 486 L550 795 Q550 801 554.4 796.9 L622.8 733 Q625 731 625 728 L625 556 Q625 542 639 542 L716 542 Q732 542 741.8 529.4 L806.2 446.6 Q816 434 809.5 419.4 L733.4 249.6 Q722 224 694 224 L621 224 Q613 224 606.6 228.7 L583.1 246.1 Q575 252 565 252 Z '
    + 'M341 278 L373 278 Q379 278 379 284 L379 317 Q379 320 382 320 L415 320 Q421 320 421 326 L421 358 Q421 364 415 364 L382 364 Q379 364 379 367 L379 400 Q379 406 373 406 L341 406 Q335 406 335 400 L335 367 Q335 364 332 364 L299 364 Q293 364 293 358 L293 326 Q293 320 299 320 L332 320 Q335 320 335 317 L335 284 Q335 278 341 278 Z '
    + 'M640 298 a25 25 0 1 0 50 0 a25 25 0 1 0 -50 0 Z M598 342 a25 25 0 1 0 50 0 a25 25 0 1 0 -50 0 Z M682 342 a25 25 0 1 0 50 0 a25 25 0 1 0 -50 0 Z M640 386 a25 25 0 1 0 50 0 a25 25 0 1 0 -50 0 Z';
  return (
    <svg viewBox={tile ? '0 0 100 100' : '200 215 622 595'} width={size} height={size} role={title ? 'img' : undefined} aria-hidden={title ? undefined : 'true'} aria-label={title}>
      {tile && <rect width="100" height="100" rx="28" fill="var(--accent)" />}
      <path d={d} fill={tile ? 'var(--on-accent)' : 'var(--accent-text)'} fillRule="evenodd" transform={tile ? 'translate(-6.5 -5) scale(0.1105)' : undefined} />
    </svg>
  );
}

export function Logo({ compact }) {
  return (
    <Link to="home" className="logo" aria-label="Teamixy — на головну">
      <LogoMark size={32} />
      {!compact && <span className="logo__word">teamixy</span>}
    </Link>
  );
}

export function ThemeToggle({ withLabel }) {
  const { theme, setTheme } = useStore();
  const next = theme === 'dark' ? 'light' : 'dark';
  const label = theme === 'dark' ? 'Увімкнути світлу тему' : 'Увімкнути темну тему';
  return (
    <button type="button" className={cx('theme-toggle', withLabel && 'theme-toggle--label')} onClick={() => setTheme(next)} aria-label={label} title={label}>
      <span className="theme-toggle__track" aria-hidden="true">
        <Sun className="theme-toggle__sun" />
        <Moon className="theme-toggle__moon" />
        <span className="theme-toggle__thumb" />
      </span>
      {withLabel && <span>{theme === 'dark' ? 'Темна' : 'Світла'}</span>}
    </button>
  );
}

const NAV = [
  { to: 'home', label: 'Головна', icon: Home, match: ['home'] },
  { to: 'search', label: 'Пошук', icon: Search, match: ['search', 'results', 'player'] },
  { to: 'chat', label: 'Чат', icon: MessageSquare, match: ['chat', 'dm'] },
  { to: 'spin', label: 'Рулетка', icon: Sparkles, match: ['spin'], desktopOnly: true },
  { to: 'games', label: 'Ігри', icon: Swords, match: ['games', 'invite', 'review'] },
  { to: 'me', label: 'Профіль', icon: UserRound, match: ['me'] },
];
const DESKTOP_NAV = NAV.filter((n) => n.to !== 'me');
const MOBILE_NAV = NAV.filter((n) => !n.desktopOnly);

export function AppShell({ route, children, anon }) {
  const { state } = useStore();
  if (anon) return <AnonShell route={route}>{children}</AnonShell>;
  const pendingIn = state.invites.filter((i) => i.dir === 'in' && inviteState(i) === 'pending').length;
  const toReview = state.matches.filter(reviewOpen).length;
  const badge = pendingIn + toReview;
  const dmUnread = Object.values(state.dms).reduce((s, d) => s + d.unread, 0);
  const active = (n) => n.match.includes(route.name);
  const badgeFor = (to) => (to === 'games' ? badge : to === 'chat' ? dmUnread : 0);

  return (
    <>
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Перейти до змісту</a>
      <header className="header">
        <div className="container header__inner">
          <Logo />
          <nav className="header__nav" aria-label="Основна навігація">
            {DESKTOP_NAV.map((n) => (
              <Link key={n.to} to={n.to} className={cx('nav-link', active(n) && 'is-active')} aria-current={active(n) ? 'page' : undefined}>
                <n.icon aria-hidden="true" /><span className="nav-link__label">{n.label}</span>
              </Link>
            ))}
          </nav>
          <div className="header__right">
            <CoinHud />
            <ThemeToggle />
            <Link to="me" className="header__me" aria-label={`Мій профіль: ${state.me.nick}`}>
              <Avatar nick={state.me.nick} hue={state.me.hue} size={36} frame={state.look.frame} photo={state.me.photo} color={state.me.color} />
            </Link>
          </div>
        </div>
      </header>

      {route.name !== 'home' && <div className="page-band" aria-hidden="true"><PhotoBg name={backdropFor(route)} /></div>}
      <main id="main" tabIndex={-1} className="main">
        <div key={route.key} className={cx('page', route.dir === 'forward' && 'page--fwd', route.dir === 'back' && 'page--back')}>
          {children}
        </div>
      </main>

      <SiteFooter />
      <BackToTop />

      <nav className="tabbar" aria-label="Основна навігація (мобільна)">
        {MOBILE_NAV.map((n) => (
          <Link key={n.to} to={n.to} className={cx('tabbar__item', active(n) && 'is-active')} aria-current={active(n) ? 'page' : undefined}>
            <span className="tabbar__icon"><n.icon aria-hidden="true" />{badgeFor(n.to) > 0 && <span className="count-badge">{badgeFor(n.to)}</span>}</span>
            <span>{n.label}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}

// Оболонка для гостя: лише логотип, мова, тема і кнопка входу
function AnonShell({ route, children }) {
  const onAuth = ['login', 'register', 'forgot', 'reset'].includes(route.name) || !['rules', 'safety', 'ratings', 'help', 'contact', 'privacy', 'terms'].includes(route.name);
  return (
    <>
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Перейти до змісту</a>
      <header className="header">
        <div className="container header__inner">
          <Logo />
          <div className="header__right">
            <LangPill className="hide-m" />
            <ThemeToggle />
            {!onAuth && <Button size="sm" icon={LogIn} as={Link} to="login">Увійти</Button>}
          </div>
        </div>
      </header>
      {!onAuth && <div className="page-band" aria-hidden="true"><PhotoBg name="banner-grid" /></div>}
      <main id="main" tabIndex={-1} className={cx('main', onAuth && 'main--auth')}>
        <div key={route.key} className="page">{children}</div>
      </main>
      <SiteFooter anon />
    </>
  );
}

export function PageHeader({ eyebrow, title, actions, back }) {
  return (
    <div className="page-head">
      {back}
      <div className="page-head__row">
        <div className="stack gap-3" style={{ minWidth: 0 }}>
          {eyebrow && <span className="eyebrow">{eyebrow}</span>}
          <h1 className="t-h1">{title}</h1>
        </div>
        {actions && <div className="row gap-3 wrap">{actions}</div>}
      </div>
    </div>
  );
}

/* ---------- Футер (Figma: Footer / Desktop) ---------- */
export function SiteFooter({ anon }) {
  const cols = [
    ['Платформа', anon ? [['Увійти', 'login'], ['Реєстрація', 'register']] : [['Пошук гравців', 'search'], ['Чат', 'chat'], ['Рулетка', 'spin'], ['Мої ігри', 'games'], ['Профіль', 'me']]],
    ['Спільнота', [['Правила чату', 'rules'], ['Безпека й скарги', 'safety'], ['Рейтинг і відгуки', 'ratings']]],
    ['Підтримка', [['Допомога', 'help'], ['Написати нам', 'contact'], ['Політика приватності', 'privacy'], ['Умови користування', 'terms']]],
  ];
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__main">
          <div className="site-footer__brand">
            <Logo />
            <p className="site-footer__tagline">Знаходь тіммейтів свого рівня — без токсичності.</p>
          </div>
          {cols.map(([title, links]) => (
            <nav key={title} className="footer-col" aria-label={title}>
              <span className="footer-col__title">{title}</span>
              {links.map(([label, to]) => <Link key={label} to={to} className="footer-link">{label}</Link>)}
            </nav>
          ))}
        </div>
        <div className="site-footer__mcols">
          <nav className="footer-col" aria-label="Спільнота (мобільна)">
            <span className="footer-col__title">Спільнота</span>
            {[['Правила', 'rules'], ['Безпека', 'safety'], ['Відгуки', 'ratings']].map(([l, to]) => <Link key={l} to={to} className="footer-link">{l}</Link>)}
          </nav>
          <nav className="footer-col" aria-label="Підтримка (мобільна)">
            <span className="footer-col__title">Підтримка</span>
            {[['Допомога', 'help'], ['Написати нам', 'contact'], ['Приватність', 'privacy'], ['Умови', 'terms']].map(([l, to]) => <Link key={l} to={to} className="footer-link">{l}</Link>)}
          </nav>
        </div>
        <div className="site-footer__divider" />
        <div className="site-footer__bottom">
          <span>© 2026 Teamixy<span className="only-m"> · голос — у Discord</span></span>
          <span className="hide-m">монети внутрішні, без реальних грошей · голос — у Discord</span>
          <LangPill className="hide-m" />
          <LangPill className="footer-lang-m" />
        </div>
      </div>
    </footer>
  );
}

/* ---------- Кнопка «Нагору»: лише на довгих екранах ---------- */
export function BackToTop() {
  const [show, setShow] = React.useState(false);
  React.useEffect(() => {
    const on = () => {
      const long = document.documentElement.scrollHeight > window.innerHeight * 2.2;
      setShow(long && window.scrollY > window.innerHeight * 0.8);
    };
    on();
    window.addEventListener('scroll', on, { passive: true }); window.addEventListener('resize', on);
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); };
  });
  return (
    <button type="button" className={cx('to-top', show && 'is-visible')} aria-label="Нагору" tabIndex={show ? 0 : -1}
      onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}>
      <ArrowUp aria-hidden="true" />
    </button>
  );
}
