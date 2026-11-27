import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Send, CalendarDays, CalendarX, UserRound, MessagesSquare } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { navigate, goBack } from '../lib/router.jsx';
import { Avatar, Button, EmptyState, IconButton, Status, cx } from '../components/ui.jsx';
import { Banner, TitleBadge } from '../components/cosmetics.jsx';
import { InviteModal } from '../components/player.jsx';
import { DmList, useAuthor, hhmm } from './Chat.jsx';
import { QUICK_REPLIES } from '../data/chat.js';
import { playerById } from '../data/demo.js';

const dayLabel = (t) => {
  const d = new Date(t), n = new Date();
  if (d.toDateString() === n.toDateString()) return 'Сьогодні';
  const y = new Date(n); y.setDate(n.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return 'Вчора';
  return d.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });
};

export default function Dm({ id }) {
  const { state } = useStore();
  const threads = Object.entries(state.dms).filter(([k]) => !state.blocked.includes(k))
    .sort((a, b) => (b[1].messages.at(-1)?.at || 0) - (a[1].messages.at(-1)?.at || 0));
  const valid = id && playerById(id);
  return (
    <div className="dm-page">
      <div className="dm-head">
        <button type="button" className="dm-back" onClick={() => goBack('chat')}><ArrowLeft aria-hidden="true" />Назад</button>
        <span className="eyebrow">Приватні</span>
        <h1 className="me-head__title">Особисті <span className="hl">повідомлення</span></h1>
      </div>
      <div className={cx('dm-layout', valid ? 'dm-layout--thread' : 'dm-layout--list')}>
        <section className="card dm-side" aria-label="Діалоги">
          {threads.length ? <DmList threads={threads} activeId={id} /> : <EmptyState compact art="inbox" title="Діалогів немає" />}
        </section>
        {valid ? <Thread key={id} id={id} /> : (
          <section className="card dm-thread-empty"><EmptyState art="inbox" title="Оберіть діалог" text="Або напишіть комусь із загального чату." >
            <Button variant="secondary" icon={MessagesSquare} onClick={() => navigate('chat')}>До чату</Button></EmptyState></section>
        )}
      </div>
    </div>
  );
}

function Thread({ id }) {
  const { state, dispatch, toast } = useStore();
  const author = useAuthor();
  const a = author(id);
  const p = playerById(id);
  const t = state.dms[id] || { unread: 0, messages: [] };
  const [text, setText] = useState('');
  const [invite, setInvite] = useState(false);
  const list = useRef(null);
  const blocked = state.blocked.includes(id);

  useEffect(() => { if (t.unread) dispatch({ type: 'dmRead', id }); }, [t.unread, id, dispatch]);
  useEffect(() => { const el = list.current; if (el) el.scrollTop = el.scrollHeight; }, [t.messages.length]);

  const send = (value) => {
    const v = (value ?? text).trim();
    if (!v || blocked) return;
    dispatch({ type: 'dmAdd', id, message: { from: 'me', text: v.slice(0, 500), at: Date.now() } });
    setText('');
  };

  let lastDay = null;
  return (
    <section className="card thread" aria-labelledby="th-t">
      <header className="thread__head">
        <Banner id={a.look.banner} rounded={false} />
        <Button variant="ghost" size="sm" icon={ArrowLeft} className="only-mobile" onClick={() => navigate('dm')} aria-label="До списку діалогів" />
        <Avatar nick={a.nick} hue={a.hue} size={48} frame={a.look.frame} />
        <div className="thread__who">
          <h2 id="th-t" className="thread__nick">{a.nick}</h2>
          <div className="thread__meta">{a.look.title && <TitleBadge id={a.look.title} size="sm" />}<Status status={p.status} lastSeen={p.lastSeen} /></div>
        </div>
        <IconButton icon={UserRound} label="Профіль" outlined className="thread__profile" onClick={() => navigate(`player-${id}`)} />
        <Button size="sm" icon={Send} disabled={blocked} onClick={() => setInvite(true)} aria-label={`Запросити ${a.nick} грати`}><span className="hide-sm">Запросити</span></Button>
      </header>

      <div className="thread__list" ref={list} role="log" aria-live="polite" aria-label={`Діалог з ${a.nick}`}>
        {!t.messages.length && <EmptyState compact art="inbox" title="Почніть розмову" text="Домовтеся про гру — голос потім у Discord." />}
        {t.messages.map((m) => {
          const day = dayLabel(m.at);
          const sep = day !== lastDay ? <span className="day-sep">{day}</span> : null;
          lastDay = day;
          if (m.from === 'system') return (
            <React.Fragment key={m.id}>{sep}
              <div className="sys-card" role="status">{m.kind === 'cancel' ? <CalendarX aria-hidden="true" /> : <CalendarDays aria-hidden="true" />}<b>{m.text}</b>
                {m.kind !== 'cancel' && <Button size="sm" variant="secondary" onClick={() => navigate('games')}>Мої ігри</Button>}</div>
            </React.Fragment>
          );
          return (
            <React.Fragment key={m.id}>{sep}
              <p className={cx('bubble', m.from === 'me' && 'bubble--me')}>
                <span className="sr-only">{m.from === 'me' ? 'Ви' : a.nick}: </span>{m.text}
                <time className="bubble__time" dateTime={new Date(m.at).toISOString()}>{hhmm(m.at)}</time>
              </p>
            </React.Fragment>
          );
        })}
      </div>

      {blocked ? (
        <p className="composer t-body-s muted">Гравця заблоковано — писати не можна.</p>
      ) : (<>
        <div className="quick-replies" role="group" aria-label="Швидкі відповіді">
          {QUICK_REPLIES.map((q) => <button key={q} type="button" className="chip" onClick={() => send(q)}>{q}</button>)}
        </div>
        <form className="composer" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <label htmlFor="dm-input" className="sr-only">Повідомлення для {a.nick}</label>
          <input id="dm-input" className="input" value={text} maxLength={500} autoComplete="off" placeholder="Повідомлення…" onChange={(e) => setText(e.target.value)} />
          <Button type="submit" icon={Send}>Надіслати</Button>
        </form>
      </>)}
      <InviteModal open={invite} onClose={() => setInvite(false)} player={p} defaultGame={p.games[0]?.id} />
    </section>
  );
}
