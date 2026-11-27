import React, { useMemo, useState } from 'react';
import { ArrowLeft, Send, Bookmark, BookmarkCheck, MoreHorizontal, Flag, Ban, Check, X as XIcon, Link2, FileVideo, AlertTriangle, ExternalLink, Globe2, Clock, Mic, MicOff, CalendarCheck, MessageSquareQuote, MessageCircle } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { navigate, goBack, Link } from '../lib/router.jsx';
import { gameById, langLabel, goalLabel, DAYS, SLOTS, levelLabel, REVIEW_TAGS_NEG } from '../data/demo.js';
import { fitFor, resolvedFilters, reputation, ago, inviteState } from '../lib/logic.js';
import { Avatar, Button, EmptyState, GameBadge, IconButton, MatchMeter, Menu, Modal, RankBadge, RepBar, Stars, Status, Tag, Tabs, Alert, TextArea, ChipGroup, cx } from '../components/ui.jsx';
import { InviteModal } from '../components/player.jsx';
import { lookOf, itemById, RARITY } from '../data/cosmetics.js';
import { Banner, TitleBadge, SkinArt, RarityLabel } from '../components/cosmetics.jsx';

export default function Player({ id }) {
  const { state, dispatch, players, toast, api } = useStore();
  const [reportBusy, setReportBusy] = useState(false);
  const p = players.find((x) => x.id === id);
  const [invite, setInvite] = useState(false);
  const [report, setReport] = useState(null); // 'report' | 'block'
  const [revFilter] = useState('all');
  const [allRev, setAllRev] = useState(false);
  const [reportReasons, setReportReasons] = useState([]);
  const [reportText, setReportText] = useState('');
  const [reportErr, setReportErr] = useState(null);

  if (!p) return (
    <div className="container"><div className="card"><EmptyState art="users" title="Профіль не знайдено" text="Можливо, гравець приховав профіль або посилання застаріло.">
      <Button onClick={() => navigate('search')}>До пошуку</Button></EmptyState></div></div>
  );

  const blocked = state.blocked.includes(p.id);
  const rf = resolvedFilters({ ...state.filters, game: p.games.some((g) => g.id === state.filters.game) ? state.filters.game : (p.games[0]?.id || state.filters.game) }, state.me);
  const fit = fitFor(p, rf);
  const rep = reputation(p);
  const reliable = state.reliable.includes(p.id);
  const agreed = state.invites.find((i) => i.player === p.id && i.status === 'accepted');
  const pending = state.invites.find((i) => i.player === p.id && i.dir === 'out' && inviteState(i) === 'pending');
  const reviews = p.reviews.filter((r) => revFilter === 'all' || (revFilter === 'pos' ? r.rating >= 4 : r.rating <= 3));
  const look = lookOf(p.id);
  const skin = look.skin && itemById[look.skin];
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: p.reviews.filter((r) => r.rating === n).length }));

  const secondary = (
    <div className="row gap-2">
                <Button variant="secondary" block icon={reliable ? BookmarkCheck : Bookmark} onClick={() => { dispatch({ type: 'reliable', id: p.id }); toast({ kind: 'info', title: reliable ? 'Прибрано з надійних' : 'Додано в надійні тіммейти' }); }}>
                  {reliable ? 'У надійних' : 'У надійні'}
                </Button>
                <Menu trigger={(t) => <IconButton icon={MoreHorizontal} label="Більше дій" outlined {...t} />}
                  items={[{ label: 'Написати', icon: MessageCircle, onClick: () => navigate(`dm-${p.id}`) }, { label: 'Поскаржитися', icon: Flag, onClick: () => setReport('report') }, { label: blocked ? 'Розблокувати' : 'Заблокувати', icon: Ban, danger: !blocked, onClick: () => blocked ? dispatch({ type: 'unblock', id: p.id }) : setReport('block') }]} />
    </div>
  );

  const submitReport = async () => {
    if (report === 'report' && !reportReasons.length) { setReportErr('Оберіть хоча б одну причину'); return; }
    if (report === 'block') {
      dispatch({ type: 'block', id: p.id });
      toast({ kind: 'info', title: `${p.nick} заблоковано`, text: 'Гравець більше не зʼявлятиметься в пошуку.', action: { label: 'Скасувати', onClick: () => dispatch({ type: 'unblock', id: p.id }) } });
    } else {
      setReportBusy(true);
      try {
        await api('POST', '/reports', { target: p.id, reasons: reportReasons, text: reportText, context: 'profile' });
        toast({ kind: 'success', title: 'Скаргу надіслано', text: 'Дякуємо! Модерація перегляне її.' });
      } catch (e) { setReportErr(e.message); setReportBusy(false); return; }
      setReportBusy(false);
    }
    setReport(null); setReportReasons([]); setReportText(''); setReportErr(null);
  };

  return (
    <div className="page-wide profile-page">
      <Button variant="ghost" size="xs" icon={ArrowLeft} className="back-btn" onClick={() => goBack('results')}>Назад</Button>
      {blocked && <Alert tone="warning" action={<Button size="sm" variant="secondary" onClick={() => dispatch({ type: 'unblock', id: p.id })}>Розблокувати</Button>}>Ви заблокували цього гравця. Він не бачить ваш профіль і не зʼявляється в пошуку.</Alert>}

      <div className="profile-layout">
        <div className="stack gap-6" style={{ minWidth: 0 }}>
          {/* Шапка профілю */}
          <section className="card profile-hero" aria-labelledby="pl-name">
            <Banner id={look.banner} rounded={false} height={180} className="profile-hero__banner profile-hero__banner--art" />
            <div className="profile-hero__body">
              <Avatar nick={p.nick} hue={p.hue} size={96} frame={look.frame} />
              <div className="stack gap-2 grow" style={{ minWidth: 0 }}>
                <div className="row gap-3 wrap">
                  <h1 id="pl-name" className="t-h2 nick-title">{p.nick}</h1>
                  {reliable && <Tag tone="accent" icon={BookmarkCheck}>Надійний</Tag>}
                  {rep.isNew && <Tag tone="secondary">Новий гравець</Tag>}
                  {p.demo && <Tag outline>Демо-профіль</Tag>}
                </div>
                {look.title && <TitleBadge id={look.title} />}
                <div className="row gap-3 wrap t-body-s muted">
                  <Status status={p.status} lastSeen={p.lastSeen} />
                  <span>{p.name}{p.age ? `, ${p.age}` : ''}</span>
                  <span>Сервер: {p.region}</span>
                  {p.gamesTogether > 0 && <span>{`Ігор разом: ${p.gamesTogether}`}</span>}
                </div>
              </div>
            </div>
            <p className="profile-hero__bio t-body">{p.bio}</p>
            <div className="profile-facts">
              <div><Globe2 aria-hidden="true" /><span><span className="t-caption muted">Мови</span><b>{p.langs.map(langLabel).join(', ')}</b></span></div>
              <div>{p.mic ? <Mic aria-hidden="true" /> : <MicOff aria-hidden="true" />}<span><span className="t-caption muted">Мікрофон</span><b>{p.mic ? 'Є' : 'Немає, пінгує'}</b></span></div>
              <div><CalendarCheck aria-hidden="true" /><span><span className="t-caption muted">Мета</span><b>{goalLabel(p.goal)}</b></span></div>
            </div>
            <div className="profile-hero__tags">{p.styles.map((s) => <Tag key={s}>{s}</Tag>)}</div>
            <div className="profile-hero__mobile-actions">{secondary}</div>
          </section>

          {/* Вітрина: одягнений скін (косметика Teamixy) */}
          {skin && (
            <section className={cx('card card--pad stack gap-3', `r-${skin.rarity}`)} aria-labelledby="show-t">
              <h2 id="show-t" className="t-h3">Вітрина</h2>
              <div className="showcase">
                <SkinArt id={skin.id} className="showcase__art" />
                <div className="showcase__info"><span className="t-h4">{skin.name}</span><span className={cx('showcase__rarity', `r-${skin.rarity}`)}>Скін · {RARITY[skin.rarity].label}</span><span className="t-caption subtle">Косметика Teamixy · лише в профілі</span></div>
              </div>
            </section>
          )}

          {/* Чому підходить — момент істини */}
          <section className="card card--pad" aria-labelledby="fit-t">
            <div className="card__head">
              <h2 id="fit-t" className="t-h4">Наскільки <span className="hl">підходить</span></h2>
              <MatchMeter fit={fit} size="lg" />
            </div>
            <ul className="fit-list">
              {fit.items.map((i) => (
                <li key={i.key} className={cx(i.ok ? (i.soft ? 'soft' : 'ok') : 'no')}>
                  <span className="fit-ico" aria-hidden="true">{i.ok ? <Check /> : <XIcon />}</span>
                  <span className="stack"><b className="t-body-s">{i.label}</b><span className="t-caption muted">{i.detail}</span></span>
                  <span className="sr-only">{i.ok ? 'збігається' : 'не збігається'}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Ігри та розклад */}
          <section className="card card--pad stack gap-4" aria-labelledby="games-t">
            <h2 id="games-t" className="t-h4">Ігри</h2>
            <div className="stack gap-3">
              {p.games.map((g) => (
                <div key={g.id} className="game-row">
                  <GameBadge id={g.id} size="lg" />
                  <div className="stack grow" style={{ minWidth: 0 }}><span className="t-h5">{gameById[g.id].name}</span><span className="t-caption muted">Ролі: {g.roles.join(', ')}</span></div>
                  <RankBadge level={g.level} rank={g.rank} />
                </div>
              ))}
            </div>
            <hr className="divider" />
            <h3 className="t-h5 row gap-2"><Clock size={18} aria-hidden="true" />Коли зазвичай грає</h3>
            <div className="sched" role="table" aria-label="Розклад гравця">
              <div role="row" className="sched__row"><span role="columnheader" />{DAYS.map((d) => <span key={d} role="columnheader" className="t-caption muted">{d}</span>)}</div>
              {SLOTS.map((s) => (
                <div role="row" key={s.id} className="sched__row">
                  <span role="rowheader" className="t-caption muted">{s.label}</span>
                  {DAYS.map((d, i) => { const on = (p.schedule[i] || []).includes(s.id); return <span role="cell" key={d} className={cx('sched__cell', on && 'on')} aria-label={on ? 'грає' : 'не грає'} />; })}
                </div>
              ))}
            </div>
          </section>

          {/* Записи матчів */}
          <section className="card card--pad stack gap-4" aria-labelledby="rec-t">
            <h2 id="rec-t" className="t-h4">Записи матчів</h2>
            {p.records.length ? (
              <ul className="records">
                {p.records.map((r) => (
                  <li key={r.id} className={cx('record', r.unavailable && 'record--err')}>
                    <span className="record__thumb" style={{ '--h': gameById[r.game].hue }}>{r.kind === 'file' ? <FileVideo aria-hidden="true" /> : <Link2 aria-hidden="true" />}</span>
                    <span className="stack grow" style={{ minWidth: 0 }}>
                      <span className="t-body-s ellipsis" style={{ fontWeight: 600 }}>{r.title}</span>
                      {r.unavailable
                        ? <span className="t-caption row gap-1" style={{ color: 'var(--error)' }}><AlertTriangle size={12} aria-hidden="true" />Запис недоступний — посилання не відкривається</span>
                        : <span className="t-caption muted">{gameById[r.game].short} · {r.kind === 'file' ? `файл, ${r.size}` : 'посилання'} · {ago(r.date)}</span>}
                    </span>
                    {!r.unavailable && (r.kind === 'link'
                      ? <a className="btn btn--ghost btn--sm" href={r.url} target="_blank" rel="noreferrer noopener">Відкрити<ExternalLink aria-hidden="true" /></a>
                      : null)}
                  </li>
                ))}
              </ul>
            ) : <EmptyState compact art="film" title="Записів ще немає" />}
          </section>

          {/* Відгуки */}
          <section className="card card--pad stack gap-4" aria-labelledby="rev-t" id="reviews">
            <div className="row between wrap gap-3"><h2 id="rev-t" className="t-h4">Відгуки <span className="muted t-num">{p.reviews.length}</span></h2></div>
            {reviews.length ? (
              <ul className="reviews">
                {reviews.slice(0, allRev ? reviews.length : 3).map((r) => (
                  <li key={r.id} className={cx('review', r.mine && 'review--mine')}>
                    <div className="row between gap-3">
                      <span className="row gap-2"><b className="t-body-s">{r.author}</b>{r.mine && <Tag tone="accent">Ваш відгук</Tag>}</span>
                      <span className="row gap-2"><RepBar value={r.rating} /><span className="t-caption muted t-num">{r.rating}/5</span></span>
                    </div>
                    {r.tags.length > 0 && <div className="row wrap gap-1">{r.tags.map((t) => <Tag key={t} tone={REVIEW_TAGS_NEG.includes(t) ? 'error' : 'success'}>{t}</Tag>)}</div>}
                    {r.text && <p className="t-body-s">{r.text}</p>}
                    <span className="t-caption subtle">{r.game ? gameById[r.game].short + ' · ' : ''}{ago(r.date)}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            {reviews.length > 3 && !allRev && <Button variant="ghost" size="sm" className="reviews-more" onClick={() => setAllRev(true)}>Показати всі {reviews.length}</Button>}
            {!reviews.length && <EmptyState compact art="star" title={p.reviews.length ? 'Таких відгуків немає' : 'Відгуків ще немає'}  />}
          </section>
        </div>

        {/* Бічна панель: репутація + дії */}
        <aside className="profile-side">
          <div className="sticky stack gap-4">
            <section className="card card--pad stack gap-4" aria-labelledby="rep-t">
              <h2 id="rep-t" className="eyebrow">Репутація</h2>
              {rep.isNew ? (
                <p className="t-body-s muted">Ще без відгуків.</p>
              ) : (<>
                <div className="row gap-4">
                  <span className="rep-score t-num">{rep.avg.toFixed(1)}</span>
                  <div className="stack gap-2 grow">
                    <RepBar value={rep.avg} />
                    <span className="t-caption muted rep-caption">{rep.count} {rep.count % 10 === 1 && rep.count % 100 !== 11 ? 'відгук' : [2, 3, 4].includes(rep.count % 10) && ![12, 13, 14].includes(rep.count % 100) ? 'відгуки' : 'відгуків'} · {rep.positive}% позитивних</span>
                  </div>
                </div>
                <div className="dist">
                  {dist.map((d) => (
                    <div key={d.n} className="dist__row"><span className="t-caption muted t-num">{d.n}</span><span className="dist__bar"><i style={{ width: `${(d.c / rep.count) * 100}%` }} /></span><span className="t-caption muted t-num">{d.c}</span></div>
                  ))}
                </div>
                <div className="row wrap gap-1">
                  {rep.tags.slice(0, 4).map(([t, n]) => <Tag key={t} tone={REVIEW_TAGS_NEG.includes(t) ? 'error' : 'success'}>{t} ×{n}</Tag>)}
                </div>
              </>)}
            </section>

            <section className="card card--pad stack gap-3 profile-actions" aria-label="Дії">
              {agreed ? (
                <Alert tone="success">{`Гру домовлено: ${gameById[agreed.game].short}.`} <Link to={`invite-${agreed.id}`}>Деталі та Discord</Link></Alert>
              ) : pending ? (
                <Alert tone="info">Запрошення надіслано, очікуємо відповідь. <Link to={`invite-${pending.id}`}>Переглянути</Link></Alert>
              ) : null}
              <Button size="lg" block arrow disabled={blocked || !!pending} onClick={() => setInvite(true)}>{pending ? 'Запрошення надіслано' : 'Запросити грати'}</Button>
              {secondary}
              
            </section>
          </div>
        </aside>
      </div>

      <div className="mobile-cta">
        <Button size="lg" block arrow disabled={blocked || !!pending} onClick={() => setInvite(true)}>{pending ? 'Запрошення надіслано' : 'Запросити грати'}</Button>
      </div>

      <InviteModal open={invite} onClose={() => setInvite(false)} player={p} defaultGame={rf.game} />

      <Modal open={!!report} onClose={() => setReport(null)}
        title={report === 'block' ? `Заблокувати ${p.nick}?` : `Скарга на ${p.nick}`}
        
        footer={<><Button variant="ghost" onClick={() => setReport(null)}>Скасувати</Button><Button variant="danger" loading={reportBusy} onClick={submitReport}>{report === 'block' ? 'Заблокувати' : 'Надіслати скаргу'}</Button></>}>
        {report === 'report' && (
          <div className="stack gap-4">
            <ChipGroup label="Причина" value={reportReasons} onChange={(v) => { setReportReasons(v); setReportErr(null); }} options={['Токсична поведінка', 'Образи в чаті', 'Чіти / нечесна гра', 'Фейковий профіль', 'Інше'].map((x) => ({ value: x, label: x }))} />
            {reportErr && <div className="field__error" role="alert">{reportErr}</div>}
            <TextArea label="Деталі" optional value={reportText} counterMax={300} onChange={(e) => setReportText(e.target.value.slice(0, 300))} rows={3} />
          </div>
        )}
      </Modal>
    </div>
  );
}
