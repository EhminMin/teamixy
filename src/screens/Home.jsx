import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Star, Mail, CalendarClock, Asterisk, MessagesSquare, Send } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { navigate, Link } from '../lib/router.jsx';
import { GAMES, gameById, playerById } from '../data/demo.js';
import { search, sortResults, inviteState, reviewOpen, timeLabel, ago, reputation } from '../lib/logic.js';
import { Avatar, Button, GameBadge, Segmented, Stars, EmptyState, Status } from '../components/ui.jsx';
import { PlayerCard } from '../components/player.jsx';
import { HeroScene, ItemCard, PhotoBg } from '../components/cosmetics.jsx';
import { ECONOMY, lookOf } from '../data/cosmetics.js';
import { CHANNELS } from '../data/chat.js';

export default function Home() {
  const { state, dispatch, players } = useStore();
  const { me, filters } = state;
  const [game, setGame] = useState(filters.game);
  const [goal, setGoal] = useState(filters.goal);

  const { results } = useMemo(() => search(players, { ...filters, mode: 'quick', game, goal, when: 'evening' }, me, state.blocked), [players, filters, game, goal, me, state.blocked]);
  const recommended = sortResults(results, 'fit').slice(0, 3);

  const incoming = state.invites.filter((i) => i.dir === 'in' && inviteState(i) === 'pending');
  const scheduled = state.invites.filter((i) => i.status === 'accepted' && (i.time === 'now' ? Date.now() - i.scheduledAt < 60 * 60e3 : i.scheduledAt > Date.now()));
  const toReview = state.matches.filter(reviewOpen);
  const reliable = state.reliable.map((id) => players.find((p) => p.id === id)).filter(Boolean);

  // Статистика з демо-даних (без вигаданих маркетингових цифр)
  const online = players.filter((p) => p.status === 'online' || p.status === 'ingame').length + 1; // + ви
  const reps = players.map(reputation).filter((r) => !r.isNew);
  const avgRep = reps.length ? (reps.reduce((s, r) => s + r.avg, 0) / reps.length).toFixed(1) : '—';

  const freeReady = !state.lastFreeSpin || Date.now() >= state.lastFreeSpin + ECONOMY.freeEveryH * 3600e3;

  const playNow = () => {
    dispatch({ type: 'filters', patch: { mode: 'quick', game, goal, when: 'now', levelMin: null, levelMax: null, langs: [] } });
    navigate('results');
  };

  const tasks = [
    ...incoming.slice(0, 1).map((i) => ({ key: i.id, to: `invite-${i.id}`, icon: Mail, title: `${playerById(i.player)?.nick} кличе в ${gameById[i.game].short}`, meta: `${timeLabel(i.time)}` })),
    ...toReview.slice(0, 1).map((m) => ({ key: m.id, to: `review-${m.id}`, icon: Star, title: `Оцініть гру з ${playerById(m.player)?.nick}`, meta: `${gameById[m.game].short} · ${ago(m.playedAt)}` })),
    ...scheduled.slice(0, 1).map((i) => ({ key: i.id, to: `invite-${i.id}`, icon: CalendarClock, title: `Гра з ${playerById(i.player)?.nick}`, meta: `${timeLabel(i.time)}` })),
  ];

  return (
    <div className="home">
      {/* HERO */}
      <section className="home-hero" aria-labelledby="hero-title">
        <HeroScene />
        <div className="home-hero__grade" aria-hidden="true" />
        <div className="home-hero__fade" aria-hidden="true" />
        <div className="container home-hero__inner">
          <div className="hero__copy">
            <span className="hero__script">Ласкаво просимо в лобі</span>
            <h1 id="hero-title" className="t-display hero__title"><span>Грай з тими,</span><span className="hl">хто твого рівня</span></h1>
            <p className="t-body-l hero__lead">Рівень, мова, мікрофон і репутація — ще до першої гри.</p>
            <div className="hero__cta">
              <Button size="lg" arrow onClick={playNow}>Знайти гравців</Button>
              <Button size="lg" variant="secondary" icon={Send} as={Link} to="chat">Відкрити чат</Button>
            </div>
            <div className="hero__people">
              <span className="avatar-stack" aria-hidden="true">
                {[...players].sort((a, b) => (b.status === 'online') - (a.status === 'online')).slice(0, 4).map((p) => <Avatar key={p.id} nick={p.nick} hue={p.hue} size={40} frame={lookOf(p.id).frame} />)}
              </span>
              <span className="t-body-s hero__online">{online} гравців онлайн просто зараз</span>
            </div>
          </div>

          <form className="quick" onSubmit={(e) => { e.preventDefault(); playNow(); }} aria-labelledby="quick-title">
            <div className="quick__head">
              <h2 id="quick-title" className="quick__title">Грати зараз</h2>
              <span className="quick__level">рівень ±1</span>
            </div>
            <fieldset className="quick__games">
              <legend className="sr-only">Гра</legend>
              <div className="game-picker">
                {GAMES.slice(0, 6).map((g) => (
                  <button key={g.id} type="button" className="game-pick" aria-pressed={game === g.id} onClick={() => setGame(g.id)}>
                    <GameBadge id={g.id} /><span>{g.label}</span>
                  </button>
                ))}
              </div>
            </fieldset>
            <Segmented block label="Мета гри" value={goal} onChange={setGoal}
              options={[{ value: 'any', label: 'Будь-яка' }, { value: 'ranked', label: 'Рейтинг' }, { value: 'casual', label: 'Казуал' }]} />
            <Button type="submit" size="lg" block arrow>Знайти гравців</Button>
          </form>
        </div>

        <div className="container home-hero__stats">
          <div className="stats" role="list" aria-label="Teamixy у цифрах">
            {[[players.length + 1, 'гравців у базі'], [GAMES.length, 'ігор'], ['6', 'критеріїв збігу'], [avgRep, 'середня репутація']].map(([n, l]) => (
              <div key={l} role="listitem" className="stat"><span className="t-stat">{n}</span><span className="stat__label">{l}</span></div>
            ))}
          </div>
        </div>
      </section>

      {/* MARQUEE */}
      <div className="marquee-wrap"><div className="marquee" aria-hidden="true">
        <div className="marquee__track">
          {[0, 1].map((k) => (
            <span key={k} className="marquee__group">
              {GAMES.map((g) => <React.Fragment key={g.id + k}><span>{g.name}</span><Asterisk /></React.Fragment>)}
            </span>
          ))}
        </div>
      </div></div>

      <div className="container stack home__sections">
        {/* TASKS */}
        <section aria-labelledby="act-title" className="stack gap-6">
          <div className="section-head">
            <div className="stack gap-3"><span className="label-hud">Ігри</span><h2 id="act-title" className="t-h2">Потребує <span className="hl">уваги</span></h2></div>
            <Link to="games" className="link-arrow">Усі ігри <ArrowUpRight size={16} aria-hidden="true" /></Link>
          </div>
          {tasks.length ? (
            <div className="ncards">
              {tasks.map((t, i) => (
                <Link key={t.key} to={t.to} className="ncard">
                  <div className="ncard__top"><span className="ncard__num">0{i + 1}</span><span className="ncard__go"><ArrowUpRight aria-hidden="true" /></span></div>
                  <span className="ncard__icon"><t.icon aria-hidden="true" /></span>
                  <span className="ncard__title">{t.title}</span>
                  <span className="ncard__meta">{t.meta}</span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="card"><EmptyState compact art="inbox" title="Усе прочитано" /></div>
          )}
        </section>

        {/* SPIN + CHAT */}
        <section className="promo" aria-labelledby="lobby-title">
          <h2 id="lobby-title" className="sr-only">Сьогодні в лобі</h2>
          <div className="promo-card promo-spin">
            <PhotoBg name="banner-grid" />
            <div className="promo-card__body">
              <span className="eyebrow">Спроба дня</span>
              <h3 className="t-h2">{freeReady ? <>Безкоштовна <span className="hl">рулетка</span></> : <>Крути за <span className="hl">{ECONOMY.spinCost}</span></>}</h3>
              <p className="t-body-s promo__lead">Вибивай прикраси для профілю: банери, рамки, підписи й скіни</p>
              <div className="promo-spin__row">
                <div className="promo-spin__items">
                  {['b-palms', 's-gold', 'b-city'].map((id) => <ItemCard key={id} id={id} compact />)}
                </div>
                <Button className="promo__go" as={Link} to="spin" arrow>Крутити</Button>
              </div>
            </div>
          </div>
          <div className="promo-card promo-chat">
            <PhotoBg name="banner-palms" />
            <div className="promo-card__body">
              <span className="eyebrow">Чат · {CHANNELS.find((c) => c.id === state.chatChannel).label}</span>
              <h3 className="t-h2">Зараз <span className="hl">у лобі</span></h3>
              <div className="chat-peek">
                {(state.chat[state.chatChannel] || []).filter((m) => m.from !== 'me' && !state.blocked.includes(m.from)).slice(-3).map((m) => {
                  const p = players.find((x) => x.id === m.from);
                  return p && <div key={m.id} className="chat-peek__msg"><Avatar nick={p.nick} hue={p.hue} size={32} frame={lookOf(p.id).frame} /><span className="chat-peek__text"><b className="chat-peek__nick">{p.nick}</b><span className="chat-peek__line">{m.text}</span></span></div>;
                })}
              </div>
              <Button variant="secondary" as={Link} to="chat" arrow>До чату</Button>
            </div>
          </div>
        </section>

        {/* RECOMMENDED */}
        <section aria-labelledby="rec-title" className="stack gap-6">
          <div className="section-head">
            <div className="stack gap-3"><span className="label-hud">{gameById[game].name} · сьогодні ввечері</span><h2 id="rec-title" className="t-h2">Тобі <span className="hl">підходять</span></h2></div>
            <Button variant="secondary" arrow onClick={() => { dispatch({ type: 'filters', patch: { game, goal, when: 'evening' } }); navigate('results'); }}>Усі {results.length}</Button>
          </div>
          {recommended.length ? (
            <div className="cards-grid">{recommended.map((r) => <PlayerCard key={r.player.id} {...r} game={game} />)}</div>
          ) : (
            <div className="card"><EmptyState art="search" title="На вечір нікого">
              <Button variant="secondary" onClick={() => navigate('search')}>Детальний пошук</Button></EmptyState></div>
          )}
        </section>

        {/* RELIABLE */}
        {reliable.length > 0 && (
          <section aria-labelledby="rel-title" className="stack gap-6">
            <div className="stack gap-3"><span className="label-hud">Повернутись до своїх</span><h2 id="rel-title" className="t-h2">Надійні <span className="hl">тіммейти</span></h2></div>
            <div className="reliable">
              {reliable.map((p) => (
                <Link key={p.id} to={`player-${p.id}`} className="rel card card--interactive">
                  <Avatar nick={p.nick} hue={p.hue} size={44} frame={lookOf(p.id).frame} />
                  <span className="stack grow" style={{ minWidth: 0 }}>
                    <span className="t-h5 ellipsis">{p.nick}</span>
                    <Status status={p.status} lastSeen={p.lastSeen} />
                  </span>
                  <Stars value={reputation(p).avg} />
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
