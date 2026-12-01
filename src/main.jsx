import React from 'react';
import { createRoot } from 'react-dom/client';
import { initI18n, getLang, onLangChange, translate } from './i18n/index.js';
import '@fontsource/montserrat/800-italic.css';
import '@fontsource/montserrat/900-italic.css';
import '@fontsource/roboto-condensed/600.css';
import '@fontsource/roboto-condensed/700.css';
import '@fontsource/roboto-condensed/700-italic.css';
import '@fontsource/pacifico/400.css';
import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/screens.css';
import './styles/theme.css';
import './styles/coast.css';
import './styles/figma.css';
import './styles/refine.css'; // v2: тихіша версія (прибрати рядок = повернення до v1)
import './styles/site.css';   // вхід, інформаційні сторінки, акаунт
import { StoreProvider } from './state/store.jsx';
import { useRoute } from './lib/router.jsx';
import { AppShell } from './components/layout.jsx';
import { Toasts } from './components/ui.jsx';
import Home from './screens/Home.jsx';
import Search from './screens/Search.jsx';
import Results from './screens/Results.jsx';
import Player from './screens/Player.jsx';
import Games, { InviteDetail } from './screens/Games.jsx';
import Review from './screens/Review.jsx';
import Me from './screens/Me.jsx';
import System from './screens/System.jsx';
import Chat from './screens/Chat.jsx';
import Dm from './screens/Dm.jsx';
import Spin from './screens/Spin.jsx';
import Auth, { ResetPassword } from './screens/Auth.jsx';
import Info, { INFO_PAGES } from './screens/Info.jsx';
import { useStore } from './state/store.jsx';
import { Button, EmptyState } from './components/ui.jsx';
import { Notifier } from './components/notifier.jsx';

const TITLES = { login: 'Вхід', register: 'Реєстрація', forgot: 'Відновлення пароля', reset: 'Новий пароль', ...Object.fromEntries(Object.entries(INFO_PAGES).map(([k, v]) => [k, v.title])), home: 'Головна', search: 'Пошук', results: 'Результати', player: 'Профіль гравця', games: 'Ігри', invite: 'Запрошення', review: 'Відгук', me: 'Мій профіль', system: 'Дизайн-система', chat: 'Чат', dm: 'Приватні', spin: 'Рулетка' };

function Splash({ offline, onRetry }) {
  return (
    <div className="splash" role="status">
      {offline ? (
        <EmptyState art="inbox" title="Сервер не відповідає" text="Можливо, він прокидається після простою — це займає до хвилини.">
          <Button onClick={onRetry}>Спробувати ще раз</Button>
        </EmptyState>
      ) : <span className="splash__dot" aria-label="Завантаження" />}
    </div>
  );
}

function App() {
  const route = useRoute();
  const { status, refresh } = useStore();
  React.useEffect(() => {
    const set = () => { const t = TITLES[route.name] || 'Teamixy'; document.title = `${getLang() === 'en' ? translate(t) : t} · Teamixy`; };
    set(); return onLangChange(set);
  }, [route.name]);
  if (status === 'loading' || status === 'offline') return <Splash offline={status === 'offline'} onRetry={refresh} />;

  const info = INFO_PAGES[route.name];
  if (route.name === 'reset') return (<><AppShell route={route} anon><ResetPassword token={route.id} /></AppShell><Toasts /></>);
  if (status === 'anon') {
    const screen = info ? <Info page={route.name} /> : <Auth key={route.name === 'forgot' ? 'f' : 'a'} mode={['register', 'forgot'].includes(route.name) ? route.name : 'login'} />;
    return (<><AppShell route={route} anon>{screen}</AppShell><Toasts /></>);
  }

  let screen;
  switch (route.name) {
    case 'search': screen = <Search />; break;
    case 'results': screen = <Results />; break;
    case 'player': screen = <Player id={route.id} />; break;
    case 'games': screen = <Games />; break;
    case 'invite': screen = <InviteDetail id={route.id} />; break;
    case 'review': screen = <Review id={route.id} />; break;
    case 'me': screen = <Me sub={route.id} />; break;
    case 'system': screen = <System />; break;
    case 'chat': screen = <Chat />; break;
    case 'dm': screen = <Dm id={route.id} />; break;
    case 'spin': screen = <Spin />; break;
    default: screen = info ? <Info page={route.name} /> : <Home />;
  }
  return (
    <>
      <AppShell route={route}>{screen}</AppShell>
      <Notifier route={route} />
      <Toasts />
    </>
  );
}

initI18n();
createRoot(document.getElementById('root')).render(<StoreProvider><App /></StoreProvider>);
