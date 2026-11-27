import React, { useEffect, useRef, useState } from 'react';
import { Globe2, MapPin, Flag, Send, MoreHorizontal, MessageCircle, UserRound, EyeOff, Users, Mail, UsersRound } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { navigate, Link } from '../lib/router.jsx';
import { Avatar, Button, GameBadge, IconButton, Menu, Modal, Segmented, Select, Tag, TextInput, cx } from '../components/ui.jsx';
import { TitleBadge } from '../components/cosmetics.jsx';
import { CHANNELS } from '../data/chat.js';
import { GAMES, gameById, playerById } from '../data/demo.js';
import { lookOf } from '../data/cosmetics.js';

export const hhmm = (t) => new Date(t).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
const ICONS = { world: Globe2, region: MapPin, country: Flag };

// Людина в чаті: демо-гравець або я
export function useAuthor() {
  const { state } = useStore();
  return (id) => (id === 'me'
    ? { id: 'me', nick: state.me.nick, hue: state.me.hue, look: state.look, photo: state.me.photo, color: state.me.color, me: true }
    : (() => { const p = playerById(id); return p ? { id, nick: p.nick, hue: p.hue, look: lookOf(id), status: p.status } : null; })());
}

export default function Chat() {
  const { state, dispatch, toast, api } = useStore();
  const ch = state.chatChannel;
  const [lfgOpen, setLfgOpen] = useState(false);
  const channel = CHANNELS.find((c) => c.id === ch);
  const author = useAuthor();
  const [text, setText] = useState('');
  const list = useRef(null);
  const stick = useRef(true);
  const messages = (state.chat[ch] || []).filter((m) => !state.blocked.includes(m.from));

  useEffect(() => {
    const el = list.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [messages.length, ch]);
  useEffect(() => { stick.current = true; }, [ch]);

  const send = (e) => {
    e?.preventDefault();
    const t = text.trim();
    if (!t) return;
    stick.current = true;
    dispatch({ type: 'chatAdd', channel: ch, message: { from: 'me', text: t.slice(0, 300), at: Date.now() } });
    setText('');
  };

  const respond = (m) => {
    const p = playerById(m.from);
    dispatch({ type: 'dmAdd', id: m.from, message: { from: 'me', text: `Привіт! Я щодо ${gameById[m.lfg.game].short} ${m.lfg.mode} — ще актуально?`, at: Date.now() } });
    toast({ kind: 'info', title: `Написали ${p.nick}`, text: 'Відкриваємо приватний чат.' });
    navigate(`dm-${m.from}`);
  };

  const report = (a, m) => {
    api('POST', '/reports', { target: a.id, reasons: ['Образи в чаті'], context: `chat:${ch}: ${m.text}`.slice(0, 300) })
      .then(() => toast({ kind: 'success', title: 'Скаргу надіслано', text: 'Модерація перегляне повідомлення.' }))
      .catch((e) => toast({ kind: 'error', title: 'Не вдалося надіслати скаргу', text: e.message }));
  };
  const online = state.online?.[ch] ?? 0;

  const dmThreads = Object.entries(state.dms).filter(([id]) => !state.blocked.includes(id));
  const dmUnread = dmThreads.reduce((s, [, d]) => s + d.unread, 0);

  return (
    <div className="chat-page">
      <div className="me-head chat-head-row">
        <div className="me-head__titles"><span className="eyebrow">Чат</span><h1 className="me-head__title">Говори з <span className="hl">лобі</span></h1></div>
        <Button variant="secondary" icon={Mail} onClick={() => navigate('dm')} aria-label={`Приватні: ${dmThreads.length} діалоги, ${dmUnread} непрочитаних`}>Приватні · {dmThreads.length}</Button>
      </div>

      <div className="channel-tabs">
        <Segmented block label="Канал" value={ch} onChange={(v) => dispatch({ type: 'chatChannel', channel: v })}
          options={CHANNELS.map((c) => ({ value: c.id, label: c.label, icon: ICONS[c.id] }))} />
      </div>

      <div className="chat-layout">
        <section className="card chat" aria-labelledby="chat-t">
          <div className="chat__head">
            <div className="row gap-3" style={{ minWidth: 0 }}>
              <span className="channel__icon">{React.createElement(ICONS[ch], { 'aria-hidden': true })}</span>
              <div className="stack" style={{ minWidth: 0 }}>
                <h2 id="chat-t" className="channel__title">{channel.label} · {channel.sub}</h2>
                <span className="chat__live">{online.toLocaleString('uk-UA')} онлайн · {channel.lang}</span>
              </div>
            </div>
            <Button size="sm" variant="secondary" icon={UsersRound} onClick={() => setLfgOpen(true)} aria-label="Шукаю гравців: оголошення в канал">Шукаю гравців</Button>
          </div>

          <div className="chat__list" ref={list} role="log" aria-live="polite" aria-label={`Повідомлення каналу ${channel.label}`}
            onScroll={(e) => { const el = e.currentTarget; stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; }}>
            {messages.map((m) => {
              const a = author(m.from);
              if (!a) return null;
              return (
                <article key={m.id} className={cx('msg', a.me && 'msg--mine')}>
                  <Avatar nick={a.nick} hue={a.hue} size={40} frame={a.look.frame} photo={a.me ? a.photo : undefined} color={a.me ? a.color : undefined} />
                  <div className="msg__body">
                    <div className="msg__meta">
                      {a.me ? <span className="msg__nick">{a.nick} (ви)</span> : <Link to={`player-${a.id}`} className="msg__nick">{a.nick}</Link>}
                      {a.look.title && <TitleBadge id={a.look.title} size="sm" />}
                      <time className="msg__time" dateTime={new Date(m.at).toISOString()}>{hhmm(m.at)}</time>
                      {!a.me && (
                        <span className="msg__menu">
                          <Menu trigger={(t) => <IconButton icon={MoreHorizontal} label={`Дії з повідомленням ${a.nick}`} {...t} />}
                            items={[
                              { label: 'Написати в приват', icon: MessageCircle, onClick: () => navigate(`dm-${a.id}`) },
                              { label: 'Профіль', icon: UserRound, onClick: () => navigate(`player-${a.id}`) },
                              { label: 'Поскаржитися', icon: Flag, onClick: () => report(a, m) },
                              { label: 'Приховати гравця', icon: EyeOff, danger: true, onClick: () => { dispatch({ type: 'block', id: a.id }); toast({ kind: 'info', title: `${a.nick} приховано`, action: { label: 'Скасувати', onClick: () => dispatch({ type: 'unblock', id: a.id }) } }); } },
                            ]} />
                        </span>
                      )}
                    </div>
                    <p className="msg__text">{m.text}</p>
                    {m.lfg && (
                      <div className="lfg">
                        <GameBadge id={m.lfg.game} />
                        <div className="lfg__info">
                          <span className="lfg__title">Шукаю +{m.lfg.need} · {gameById[m.lfg.game].short} {m.lfg.mode}</span>
                          {m.lfg.level && <span className="t-caption muted">Рівень {m.lfg.level}</span>}
                        </div>
                        {!a.me && <Button size="sm" variant="primary" onClick={() => respond(m)}>Відгукнутись</Button>}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          <form className="composer" onSubmit={send}>
            <label htmlFor="chat-input" className="sr-only">Повідомлення в канал {channel.label}</label>
            <input id="chat-input" className="input" value={text} maxLength={300} autoComplete="off"
              placeholder={`Написати в «${channel.label}»…`} onChange={(e) => setText(e.target.value)} />
            <Button type="submit" icon={Send}>Надіслати</Button>
          </form>
        </section>

        <LfgModal open={lfgOpen} onClose={() => setLfgOpen(false)} channel={channel} onSend={(message) => { stick.current = true; dispatch({ type: 'chatAdd', channel: ch, message }); setLfgOpen(false); }} />
        <aside className="chat-side">
          <section className="card chat-channels" aria-labelledby="ch-t">
            <h2 id="ch-t" className="chat-side__h">Канали</h2>
            <div className="channel-list">
              {CHANNELS.map((c) => {
                const I = ICONS[c.id];
                return (
                  <button key={c.id} type="button" className="channel" aria-pressed={c.id === ch} onClick={() => dispatch({ type: 'chatChannel', channel: c.id })}>
                    <span className="channel__icon"><I aria-hidden="true" /></span>
                    <span className="channel__text"><span className="channel__title">{c.label}</span><span className="t-caption muted">{c.sub}</span></span>
                    <span className="t-caption muted t-num">{(state.online?.[c.id] ?? 0).toLocaleString('uk-UA')}</span>
                  </button>
                );
              })}
            </div>
          </section>
          <section className="card chat-dms" aria-labelledby="dm-t">
            <div className="chat-dms__head">
              <h2 id="dm-t" className="chat-side__h">Приватні</h2>
              <Link to="dm" className="chat-dms__all">Усі</Link>
            </div>
            <DmList threads={dmThreads.slice(0, 4)} />
          </section>
          {state.blocked.length > 0 && (
            <section className="card chat-hidden" aria-labelledby="hid-t">
              <h2 id="hid-t" className="chat-side__h">Приховані · {state.blocked.length}</h2>
              <p className="chat-hidden__note">Їхніх повідомлень не видно в чаті й пошуку. Повернути можна будь-коли.</p>
              <ul className="chat-hidden__list">
                {state.blocked.map((id) => { const a = author(id); return a && (
                  <li key={id}>
                    <Avatar nick={a.nick} hue={a.hue} size={32} frame={a.look.frame} />
                    <b>{a.nick}</b>
                    <Button size="xs" variant="secondary" onClick={() => { dispatch({ type: 'unblock', id }); toast({ kind: 'success', title: `${a.nick} знову видно` }); }}>Повернути</Button>
                  </li>); })}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

export function DmList({ threads, activeId }) {
  const author = useAuthor();
  return (
    <nav className="dm-list" aria-label="Приватні діалоги">
      {threads.map(([id, d]) => {
        const a = author(id);
        if (!a) return null;
        const last = d.messages[d.messages.length - 1];
        return (
          <Link key={id} to={`dm-${id}`} className={cx('dm-item', id === activeId && 'is-active')} aria-current={id === activeId ? 'page' : undefined}>
            <Avatar nick={a.nick} hue={a.hue} size={44} frame={a.look.frame} />
            <span className="dm-item__text">
              <span className="dm-item__row"><b className="dm-item__nick">{a.nick}</b>{last && <span className="dm-item__time">{hhmm(last.at)}</span>}</span>
              <span className="dm-item__row"><span className="dm-item__last">{last ? <>{last.from === 'me' && <span>Ви: </span>}{last.text}</> : 'Немає повідомлень'}</span>
                {d.unread > 0 && <span className="dm-item__unread" aria-label={`${d.unread} непрочитаних`}>{d.unread}</span>}</span>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

// Оголошення «Шукаю гравців»: картка з грою, режимом і кількістю місць
function LfgModal({ open, onClose, onSend, channel }) {
  const { state } = useStore();
  const first = state.me.games[0]?.id || 'cs2';
  const [game, setGame] = useState(first);
  const [mode, setMode] = useState(gameById[first].modes[0]);
  const [need, setNeed] = useState('1');
  const [level, setLevel] = useState(state.me.games[0]?.rank || '');
  const [text, setText] = useState('');
  const send = () => onSend({ from: 'me', at: Date.now(), text: text.trim() || `Шукаю +${need} у ${gameById[game].short} ${mode}`, lfg: { game, mode, need: Number(need), level: level.trim() } });
  return (
    <Modal open={open} onClose={onClose} title="Шукаю гравців" description={`Оголошення зʼявиться в каналі «${channel.label}». Хто відгукнеться — напише вам у приватні.`}
      footer={<><Button variant="ghost" onClick={onClose}>Скасувати</Button><Button icon={Send} onClick={send}>Опублікувати</Button></>}>
      <div className="stack gap-4">
        <div className="form-2col">
          <Select label="Гра" value={game} onChange={(e) => { setGame(e.target.value); setMode(gameById[e.target.value].modes[0]); }} options={GAMES.map((g) => ({ value: g.id, label: g.name }))} />
          <Select label="Режим" value={mode} onChange={(e) => setMode(e.target.value)} options={gameById[game].modes.map((m) => ({ value: m, label: m }))} />
        </div>
        <div className="form-2col">
          <Select label="Скільки гравців" value={need} onChange={(e) => setNeed(e.target.value)} options={['1', '2', '3', '4'].map((n) => ({ value: n, label: `+${n}` }))} />
          <TextInput label="Рівень" optional value={level} maxLength={20} onChange={(e) => setLevel(e.target.value)} placeholder="напр. 12–14k" />
        </div>
        <TextInput label="Повідомлення" optional value={text} maxLength={300} onChange={(e) => setText(e.target.value)} placeholder="Граємо спокійно, мікрофон обовʼязково" />
      </div>
    </Modal>
  );
}
