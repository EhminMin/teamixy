import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, X as XIcon, Clock, Copy, ExternalLink, Star, Send, Hourglass, CalendarClock, Ban, MessageSquare, RotateCcw } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { navigate, goBack, Link } from '../lib/router.jsx';
import { gameById, playerById, REVIEW_WINDOW_H } from '../data/demo.js';
import { inviteState, inviteLeftMs, timeLabel, ago, reviewOpen, reviewExpired, reputation, fitFor, resolvedFilters, timeOptions } from '../lib/logic.js';
import { Avatar, Button, EmptyState, GameBadge, MatchMeter, Modal, Stars, Status, Tag, Tabs, Alert, Select, TextArea, RepBar, cx } from '../components/ui.jsx';
import { PageHeader } from '../components/layout.jsx';
import { lookOf } from '../data/cosmetics.js';

const STATE_TAG = {
  pending: { tone: 'warning', label: 'Очікує відповіді', icon: Hourglass },
  accepted: { tone: 'success', label: 'Гру домовлено', icon: Check },
  declined: { tone: 'error', label: 'Відхилено', icon: XIcon },
  cancelled: { tone: undefined, label: 'Скасовано', icon: Ban },
  expired: { tone: undefined, label: 'Час відповіді минув', icon: Clock },
};

function useTick(ms = 1000) {
  const [, set] = useState(0);
  useEffect(() => { const t = setInterval(() => set((x) => x + 1), ms); return () => clearInterval(t); }, [ms]);
}
const mmss = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export function InviteStateTag({ inv }) {
  const st = inviteState(inv);
  const t = STATE_TAG[st];
  return <Tag tone={t.tone} icon={t.icon}>{t.label}{st === 'pending' && inv.dir === 'out' ? ` · ${mmss(inviteLeftMs(inv))}` : ''}</Tag>;
}

function InviteRow({ inv }) {
  const p = playerById(inv.player);
  if (!p) return null;
  return (
    <Link to={`invite-${inv.id}`} className="inv-row card card--interactive">
      <Avatar nick={p.nick} hue={p.hue} size={44} status={p.status} />
      <span className="stack grow" style={{ minWidth: 0 }}>
        <span className="t-body-s"><b>{p.nick}</b> {inv.dir === 'in' ? 'запрошує вас' : '— ваше запрошення'}</span>
        <span className="row gap-2 t-caption muted"><GameBadge id={inv.game} size="sm" />{inv.mode} · {timeLabel(inv.time)}</span>
      </span>
      <span className="inv-row__state"><InviteStateTag inv={inv} /><span className="t-caption subtle">{ago(inv.createdAt)}</span></span>
    </Link>
  );
}

function MatchRow({ m }) {
  const p = playerById(m.player);
  if (!p) return null;
  return (
    <div className="inv-row card">
      <Avatar nick={p.nick} hue={p.hue} size={44} />
      <span className="stack grow" style={{ minWidth: 0 }}>
        <span className="t-body-s">Гра з <Link to={`player-${p.id}`}><b>{p.nick}</b></Link></span>
        <span className="row gap-2 t-caption muted"><GameBadge id={m.game} size="sm" />{m.mode} · {timeLabel(m.playedAt)}</span>
      </span>
      <span className="inv-row__state">
        {m.review ? <span className="row gap-2"><Tag tone="success" icon={Check}>Відгук залишено</Tag><RepBar value={m.review.rating} /></span>
          : m.notPlayed ? <Tag>Гра не відбулася</Tag>
          : reviewOpen(m) ? <Button size="sm" icon={Star} onClick={() => navigate(`review-${m.id}`)}>Залишити відгук</Button>
          : <Tag icon={Clock}>Відгук недоступний</Tag>}
      </span>
    </div>
  );
}

export default function Games() {
  const { state } = useStore();
  useTick(1000);
  const [tab, setTab] = useState('in');
  const inc = state.invites.filter((i) => i.dir === 'in');
  const out = state.invites.filter((i) => i.dir === 'out' && i.status !== 'accepted');
  const sched = state.invites.filter((i) => i.status === 'accepted' && (i.time === 'now' ? Date.now() - i.scheduledAt < 60 * 60e3 : i.scheduledAt > Date.now()));
  const done = state.matches;
  const counts = { in: inc.filter((i) => inviteState(i) === 'pending').length, out: out.filter((i) => inviteState(i) === 'pending').length, sched: sched.length, done: done.filter(reviewOpen).length };

  return (
    <div className="container stack gap-6">
      <PageHeader eyebrow="Домовленість про гру" title={<>Мої <span className="hl">ігри</span></>} />
      <Tabs label="Розділи" value={tab} onChange={setTab} tabs={[
        { value: 'in', label: 'Вхідні', count: counts.in },
        { value: 'out', label: 'Надіслані', count: counts.out },
        { value: 'sched', label: 'Заплановані', count: counts.sched },
        { value: 'done', label: 'Завершені', count: counts.done },
      ]} />
      <div role="tabpanel" aria-labelledby={`tab-${tab}`} className="stack gap-3">
        {tab === 'in' && (inc.length ? inc.map((i) => <InviteRow key={i.id} inv={i} />) : <div className="card"><EmptyState art="inbox" title="Вхідних запрошень немає" /></div>)}
        {tab === 'out' && (out.length ? out.map((i) => <InviteRow key={i.id} inv={i} />) : <div className="card"><EmptyState art="inbox" title="Ви ще нікого не запрошували"><Button onClick={() => navigate('search')}>До пошуку</Button></EmptyState></div>)}
        {tab === 'sched' && (sched.length ? sched.map((i) => <InviteRow key={i.id} inv={i} />) : <div className="card"><EmptyState art="inbox" title="Запланованих ігор немає" /></div>)}
        {tab === 'done' && (<>
          <p className="t-caption subtle">{`Відгук — до ${REVIEW_WINDOW_H} год після гри.`}</p>
          {done.length ? done.map((m) => <MatchRow key={m.id} m={m} />) : <div className="card"><EmptyState art="star" title="Зіграних ігор ще немає" text="Гра зʼявиться тут, коли настане домовлений час." /></div>}
        </>)}
      </div>
    </div>
  );
}

/* ================= Екран 5: перегляд запрошення ================= */
export function InviteDetail({ id }) {
  const { state, api, toast, players } = useStore();
  useTick(1000);
  const inv = state.invites.find((i) => i.id === id);
  const [busy, setBusy] = useState(null);
  const [modal, setModal] = useState(null); // decline | cancel | counter
  const [reason, setReason] = useState('');
  const counterOpts = React.useMemo(() => timeOptions().filter((o) => o.value !== 'now'), [modal]); // eslint-disable-line react-hooks/exhaustive-deps
  const [counterTime, setCounterTime] = useState('');
  const [err, setErr] = useState(null);

  if (!inv) return <div className="container"><div className="card"><EmptyState art="inbox" title="Запрошення не знайдено" text="Можливо, його вже видалено."><Button onClick={() => navigate('games')}>До ігор</Button></EmptyState></div></div>;

  const p = players.find((x) => x.id === inv.player);
  if (!p) return <div className="container"><div className="card"><EmptyState art="users" title="Гравця більше немає" text="Акаунт цього гравця видалено."><Button onClick={() => navigate('games')}>До ігор</Button></EmptyState></div></div>;
  const st = inviteState(inv);
  const rep = reputation(p);
  const fit = fitFor(p, resolvedFilters({ ...state.filters, game: inv.game }, state.me));

  const act = async (kind) => {
    setBusy(kind); setErr(null);
    try {
      if (kind === 'counter') {
        const v = counterTime || counterOpts[0]?.value;
        await api('POST', `/invites/${inv.id}/counter`, { time: Number(v) });
        toast({ kind: 'success', title: 'Новий час запропоновано', text: `${timeLabel(Number(v))} — чекаємо відповідь ${p.nick}.` });
      } else {
        await api('POST', `/invites/${inv.id}/${kind}`, kind === 'decline' ? { reason } : {});
        if (kind === 'accept') toast({ kind: 'success', title: 'Гру домовлено!', text: `Discord ${p.nick} тепер доступний.` });
        if (kind === 'decline') toast({ kind: 'info', title: 'Запрошення відхилено', text: 'Гравець побачить вашу відповідь.' });
        if (kind === 'cancel') toast({ kind: 'info', title: st === 'accepted' ? 'Гру скасовано' : 'Запрошення скасовано' });
      }
      setModal(null);
    } catch (e) {
      setErr(e.message);
      setModal(null);
    } finally { setBusy(null); }
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(p.discord); toast({ kind: 'success', title: 'Discord-тег скопійовано', text: p.discord }); }
    catch { toast({ kind: 'warning', title: 'Не вдалося скопіювати', text: `Скопіюйте вручну: ${p.discord}` }); }
  };

  return (
    <div className="page-wide invite-page">
      <Button variant="ghost" size="xs" icon={ArrowLeft} className="back-btn" onClick={() => goBack('games')}>До ігор</Button>
      <div className="invite-layout">
        <section className="card invite-card" aria-labelledby="inv-t">
          <div className={cx('invite-card__band', `band--${st}`)}>
            <InviteStateTag inv={inv} />
            <span className="t-caption muted">{inv.dir === 'in' ? 'Вхідне запрошення' : 'Ваше запрошення'} · {ago(inv.createdAt)}</span>
          </div>
          <div className="invite-card__body">
            <div className="row gap-4">
              <Avatar nick={p.nick} hue={p.hue} size={64} frame={lookOf(p.id).frame} />
              <div className="stack gap-1 grow" style={{ minWidth: 0 }}>
                <h1 id="inv-t" className="t-h3">{inv.dir === 'in' ? <><span className="hl">{p.nick}</span> кличе грати</> : <>Запрошення для <span className="hl">{p.nick}</span></>}</h1>
                <Status status={p.status} lastSeen={p.lastSeen} />
              </div>
            </div>

            <dl className="inv-facts">
              <div><dt>Гра</dt><dd className="row gap-2"><GameBadge id={inv.game} size="sm" />{gameById[inv.game].name}</dd></div>
              <div><dt>Режим</dt><dd>{inv.mode}</dd></div>
              <div><dt>Коли</dt><dd>{timeLabel(inv.time)}{inv.countered && <Tag tone="info">новий час</Tag>}</dd></div>
            </dl>

            {inv.message && <blockquote className="inv-msg"><MessageSquare aria-hidden="true" /><p>{inv.message}</p></blockquote>}
            {err && <Alert tone="error" action={<Button size="sm" variant="secondary" icon={RotateCcw} onClick={() => setErr(null)}>Зрозуміло</Button>}>{err}</Alert>}

            {/* Дії залежно від стану */}
            {st === 'pending' && inv.dir === 'in' && (
              <div className="inv-actions">
                <Button size="lg" icon={Check} loading={busy === 'accept'} onClick={() => act('accept')}>Прийняти</Button>
                <Button size="lg" variant="secondary" icon={CalendarClock} onClick={() => setModal('counter')}>Інший час</Button>
                <Button size="lg" variant="ghost" icon={XIcon} onClick={() => setModal('decline')}>Відхилити</Button>
              </div>
            )}
            {st === 'pending' && inv.dir === 'out' && (
              <div className="stack gap-3">
                <Alert tone="info">{inv.countered ? 'Ви запропонували інший час. ' : ''}Чекаємо відповідь до 15 хв.</Alert>
                <div className="inv-actions">
                  <Button variant="secondary" icon={Ban} onClick={() => setModal('cancel')}>Скасувати запрошення</Button>
                </div>
              </div>
            )}
            {st === 'accepted' && (
              <div className="agreed">
                <div className="agreed__head"><span className="agreed__icon"><Check aria-hidden="true" /></span><div className="agreed__txt"><b>{`Гру домовлено — ${timeLabel(inv.time).toLowerCase()}`}</b><p className="t-body-s muted">Далі — у Discord.</p></div></div>
                {p.discord ? (
                  <div className="discord-tag">
                    <span className="stack"><span className="t-caption muted">Discord</span><b className="t-num">{p.discord}</b></span>
                    <Button size="xs" variant="secondary" icon={Copy} onClick={copy}>Копіювати</Button>
                  </div>
                ) : <Alert tone="info">{`${p.nick} не вказав Discord — домовтеся в приватних повідомленнях.`}</Alert>}
                <div className="inv-actions">
                  {p.discord && <Button as="a" href="https://discord.com/app" target="_blank" rel="noreferrer noopener" arrow>Відкрити Discord</Button>}
                  <Button variant="secondary" icon={MessageSquare} onClick={() => navigate(`dm-${p.id}`)}>Написати</Button>
                  <Button variant="ghost" icon={Ban} onClick={() => setModal('cancel')}>Скасувати гру</Button>
                </div>
              </div>
            )}
            {(st === 'declined' || st === 'cancelled' || st === 'expired') && (
              <div className="stack gap-3">
                <Alert tone={st === 'declined' ? 'warning' : 'info'}>
                  {st === 'declined' && (inv.dir === 'out' ? `${p.nick} не зможе зіграти цього разу.` : 'Ви відхилили це запрошення.')}
                  {st === 'cancelled' && 'Запрошення скасовано.'}
                  {st === 'expired' && (inv.dir === 'out' ? `${p.nick} не відповів протягом 15 хвилин.` : 'Час відповіді на це запрошення минув.')}
                  {inv.reason ? ` Причина: ${inv.reason}.` : ''}
                </Alert>
                <div className="inv-actions">
                  <Button icon={Send} onClick={() => navigate('results')}>Знайти інших гравців</Button>
                  <Button variant="secondary" onClick={() => navigate(`player-${p.id}`)}>Профіль {p.nick}</Button>
                </div>
              </div>
            )}
          </div>
        </section>

        <aside>
          <section className="card invite-side" aria-label="Перед тим як погодитись">
            <span className="eyebrow">Перед тим як погодитись</span>
            <MatchMeter fit={fit} />
            <div className="row between"><span className="t-body-s muted">Репутація</span>{rep.isNew ? <Tag tone="secondary">Новий</Tag> : <Stars value={rep.avg} count={rep.count} />}</div>
            {rep.tags.length > 0 && <div className="row gap-1 invite-side__tags">{rep.tags.slice(0, 2).map(([t, n]) => <Tag key={t} tone={t.includes('Токсич') || t.includes('Покинув') ? 'error' : 'success'}>{t} ×{n}</Tag>)}</div>}
            <Button variant="secondary" onClick={() => navigate(`player-${p.id}`)}>Відкрити профіль</Button>
          </section>
        </aside>
      </div>

      <Modal open={modal === 'decline'} onClose={() => setModal(null)} title="Відхилити запрошення?" 
        footer={<><Button variant="ghost" onClick={() => setModal(null)}>Назад</Button><Button variant="danger" loading={busy === 'decline'} onClick={() => act('decline')}>Відхилити</Button></>}>
        <Select label="Причина" optional value={reason} onChange={(e) => setReason(e.target.value)} options={[{ value: '', label: 'Без причини' }, { value: 'не встигаю в цей час', label: 'Не встигаю в цей час' }, { value: 'інша гра / режим', label: 'Хочу іншу гру / режим' }, { value: 'вже знайшов команду', label: 'Вже знайшов команду' }]} />
      </Modal>
      <Modal open={modal === 'cancel'} onClose={() => setModal(null)} title={st === 'accepted' ? 'Скасувати домовлену гру?' : 'Скасувати запрошення?'} 
        footer={<><Button variant="ghost" onClick={() => setModal(null)}>Ні, залишити</Button><Button variant="danger" loading={busy === 'cancel'} onClick={() => act('cancel')}>Так, скасувати</Button></>}>
        <p className="t-body-s muted">{`${p.nick} побачить це в «Мої ігри»${st === 'accepted' ? ' і в приватних повідомленнях' : ''}.`}</p>
      </Modal>
      <Modal open={modal === 'counter'} onClose={() => setModal(null)} title="Запропонувати інший час"
        footer={<><Button variant="ghost" onClick={() => setModal(null)}>Скасувати</Button><Button loading={busy === 'counter'} onClick={() => act('counter')}>Запропонувати</Button></>}>
        <Select label="Новий час" value={counterTime || counterOpts[0]?.value} onChange={(e) => setCounterTime(e.target.value)} options={counterOpts} />
        <p className="t-caption muted">Після пропозиції відповідати буде {p.nick}.</p>
      </Modal>
    </div>
  );
}
