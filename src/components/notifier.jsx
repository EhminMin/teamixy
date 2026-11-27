import { useEffect, useRef, useState } from 'react';
import { useStore } from '../state/store.jsx';
import { navigate } from '../lib/router.jsx';
import { playerById, gameById } from '../data/demo.js';
import { inviteState, reviewOpen, timeLabel } from '../lib/logic.js';
import { ECONOMY } from '../data/cosmetics.js';

// Сповіщення всередині сайту. Враховують перемикачі в «Профіль → Сповіщення».
export function Notifier({ route }) {
  const { status, state, toast } = useStore();
  const [tick, setTick] = useState(0); // щохвилини перевіряємо нагадування, навіть якщо дані не змінились
  useEffect(() => { const t = setInterval(() => setTick((x) => x + 1), 60e3); return () => clearInterval(t); }, []);
  const seen = useRef(null);
  const routeRef = useRef(route);
  routeRef.current = route;

  useEffect(() => {
    if (status !== 'ready' || !state.me) return;
    const n = state.me.notifications || {};
    const keys = new Set();
    const events = [];
    const nick = (id) => playerById(id)?.nick || 'Гравець';

    for (const i of state.invites) {
      if (i.dir === 'in' && inviteState(i) === 'pending') { keys.add('in:' + i.id + ':' + i.createdAt); if (n.invites) events.push(['in:' + i.id + ':' + i.createdAt, { kind: 'info', title: `${nick(i.player)} кличе грати`, duration: 9000, text: `${gameById[i.game].short} ${i.mode} · ${timeLabel(i.time)}`, action: { label: 'Переглянути', onClick: () => navigate(`invite-${i.id}`) } }]); }
      if (i.dir === 'out' && i.status !== 'pending') { keys.add('out:' + i.id + ':' + i.status); if (n.invites && (i.status === 'accepted' || i.status === 'declined')) events.push(['out:' + i.id + ':' + i.status, { kind: i.status === 'accepted' ? 'success' : 'info', duration: 8000, title: i.status === 'accepted' ? `${nick(i.player)} прийняв запрошення` : `${nick(i.player)} відхилив запрошення`, text: i.status === 'accepted' ? 'Discord тепер доступний.' : 'Спробуйте інших гравців.', action: { label: 'Деталі', onClick: () => navigate(`invite-${i.id}`) } }]); }
      if (i.status === 'accepted' && i.time !== 'now') {
        const left = i.scheduledAt - Date.now();
        if (left > 0 && left <= 30 * 60e3) { keys.add('rem:' + i.id); if (n.reminders) events.push(['rem:' + i.id, { kind: 'info', title: `Скоро гра з ${nick(i.player)}`, text: `${gameById[i.game].short} ${i.mode} · ${timeLabel(i.time)}`, duration: 8000 }]); }
      }
    }
    for (const m of state.matches) {
      if (reviewOpen(m)) { keys.add('rev:' + m.id); if (n.reviews) events.push(['rev:' + m.id, { kind: 'info', title: `Оцініть гру з ${nick(m.player)}`, text: `+${ECONOMY.review} монет за відгук`, action: { label: 'Оцінити', onClick: () => navigate(`review-${m.id}`) } }]); }
    }
    const freeReady = !state.lastFreeSpin || Date.now() >= state.lastFreeSpin + ECONOMY.freeEveryH * 3600e3;
    if (freeReady) { keys.add('spin:' + state.lastFreeSpin); if (n.news) events.push(['spin:' + state.lastFreeSpin, { kind: 'info', title: 'Безкоштовна крутка доступна', action: { label: 'Крутити', onClick: () => navigate('spin') } }]); }
    for (const [id, t] of Object.entries(state.dms)) {
      const last = t.messages[t.messages.length - 1];
      if (!last || last.from === 'me') continue;
      const k = 'dm:' + last.id;
      keys.add(k);
      const open = routeRef.current.name === 'dm' && routeRef.current.id === id;
      if (t.unread && !open && !state.blocked.includes(id)) events.push([k, { kind: 'info', title: last.from === 'system' ? last.text : `Повідомлення від ${nick(id)}`, text: last.from === 'system' ? undefined : last.text.slice(0, 80), action: { label: 'Відкрити', onClick: () => navigate(`dm-${id}`) } }]);
    }

    if (seen.current === null) { seen.current = keys; return; } // перше завантаження — без сповіщень про старе
    for (const [k, t] of events) if (!seen.current.has(k)) toast(t);
    for (const k of keys) seen.current.add(k);
  }, [status, state, toast, tick]);

  return null;
}
