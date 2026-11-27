import { useEffect, useState } from 'react';

// Хеш-маршрутизація: #chat, #dm, #dm-nova, #spin, #home, #search, #results, #player-nova, #games, #invite-i1, #review-g1, #me, #system
// Напрямок переходу визначається стеком: вперед — зсув ліворуч, назад — праворуч.
const stack = [];

function parse(hash) {
  const h = (hash || '').replace(/^#/, '') || 'home';
  const m = h.match(/^(player|invite|review|dm|me|reset)-(.+)$/);
  if (m) return { name: m[1], id: m[2], key: h };
  return { name: h, id: null, key: h };
}

export function navigate(to) {
  if (('#' + to) === window.location.hash) return;
  window.location.hash = to;
}
export function goBack(fallback = 'home') {
  if (stack.length > 1) window.history.back();
  else navigate(fallback);
}

export function useRoute() {
  const [route, setRoute] = useState(() => {
    const r = parse(window.location.hash);
    stack.push(r.key);
    return { ...r, dir: 'none' };
  });
  useEffect(() => {
    const on = () => {
      const r = parse(window.location.hash);
      let dir = 'forward';
      if (stack.length > 1 && stack[stack.length - 2] === r.key) { stack.pop(); dir = 'back'; }
      else stack.push(r.key);
      setRoute({ ...r, dir });
      window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export function Link({ to, children, className, ...rest }) {
  return <a href={'#' + to} className={className} {...rest}>{children}</a>;
}
