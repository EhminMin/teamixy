import React, { useEffect, useRef, useState } from 'react';
import { Bookmark, BookmarkCheck, Send, Clock, Globe2, Sparkles, WifiOff, RotateCcw, Info } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { navigate, Link } from '../lib/router.jsx';
import { gameById, GAMES, langShort, goalLabel } from '../data/demo.js';
import { scheduleSummary, inviteState, timeOptions } from '../lib/logic.js';
import { lookOf } from '../data/cosmetics.js';
import { Banner, TitleBadge } from './cosmetics.jsx';
import { Avatar, Button, GameBadge, IconButton, MatchMeter, MicIcon, Modal, RankBadge, Select, Stars, Status, Tag, TextArea, Alert, Segmented, Checkbox, cx } from './ui.jsx';

// Рядок тегів у один ряд з горизонтальною прокруткою (картки лишаються однакової висоти)
function TagScroller({ label, children }) {
  const ref = useRef(null);
  const [fade, setFade] = useState(false);
  const drag = useRef(null);
  const update = () => { const el = ref.current; if (el) setFade(el.scrollWidth - el.clientWidth - el.scrollLeft > 2); };
  useEffect(() => { update(); const ro = new ResizeObserver(update); ref.current && ro.observe(ref.current); return () => ro.disconnect(); }, []);
  const down = (e) => { if (e.pointerType !== 'mouse') return; drag.current = { x: e.clientX, left: ref.current.scrollLeft, moved: false }; };
  const move = (e) => { const d = drag.current; if (!d) return; const dx = e.clientX - d.x; if (Math.abs(dx) > 3) { d.moved = true; ref.current.scrollLeft = d.left - dx; } };
  const up = () => { drag.current = null; };
  // Колесо миші гортає ряд тегів лише вбік
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const wheel = (e) => { if (el.scrollWidth <= el.clientWidth) return; const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; const max = el.scrollWidth - el.clientWidth; if ((d < 0 && el.scrollLeft <= 0) || (d > 0 && el.scrollLeft >= max)) return; e.preventDefault(); el.scrollLeft += d; };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, []);
  return (
    <div ref={ref} className={'tagscroll' + (fade ? ' tagscroll--fade' : '')} role="group" aria-label={label} tabIndex={0}
      onScroll={update} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up}>
      {children}
    </div>
  );
}

export function PlayerCard({ player, fit, rep, game }) {
  const { state, dispatch, toast } = useStore();
  const g = player.games.find((x) => x.id === game) || player.games[0];
  const reliable = state.reliable.includes(player.id);
  const [inviteOpen, setInviteOpen] = useState(false);
  const toxicFlag = rep.tags.find(([t]) => t === 'Токсична поведінка');
  const look = lookOf(player.id);
  return (
    <article className="pcard card card--interactive" aria-labelledby={`pc-${player.id}`}>
      <Banner id={look.banner} height={64} rounded={false} className="pcard__banner" />
      <div className="pcard__top">
        <Avatar nick={player.nick} hue={player.hue} size={60} frame={look.frame} />
        <div className="grow stack gap-1">
          <div className="row gap-2 between">
            <h3 id={`pc-${player.id}`} className="t-h5 ellipsis">
              <Link to={`player-${player.id}`} className="pcard__link">{player.nick}</Link>
            </h3>
            <IconButton icon={reliable ? BookmarkCheck : Bookmark} label={reliable ? 'Прибрати з надійних' : 'Додати в надійні'} aria-pressed={reliable}
              onClick={() => { dispatch({ type: 'reliable', id: player.id }); toast({ kind: 'info', title: reliable ? 'Прибрано з надійних' : `${player.nick} — у надійних тіммейтах` }); }} />
          </div>
          <span className="row gap-2"><Status status={player.status} lastSeen={player.lastSeen} />{player.demo && <Tag outline>Демо</Tag>}</span>
        </div>
      </div>
      {look.title && <div className="pcard__title"><TitleBadge id={look.title} size="sm" /></div>}

      {g ? <div className="row gap-2"><GameBadge id={g.id} size="sm" /><RankBadge level={g.level} rank={g.rank} /></div> : <span className="t-caption muted">Ще не додав(ла) ігор</span>}

      <dl className="pcard__facts">
        <div><dt><Globe2 aria-hidden="true" /><span className="sr-only">Мови</span></dt><dd>{player.langs.map(langShort).join(' · ')}</dd></div>
        <div><dt><Clock aria-hidden="true" /><span className="sr-only">Коли грає</span></dt><dd className="pcard__sched" title={scheduleSummary(player.schedule)}>{scheduleSummary(player.schedule)}</dd></div>
      </dl>

      <TagScroller label={`Теги гравця ${player.nick}`}>
        <Tag tone={player.goal === 'ranked' ? 'accent' : player.goal === 'casual' ? 'info' : 'outline'}>{goalLabel(player.goal)}</Tag>
        <MicIcon on={player.mic} />
        {player.styles.map((s) => <Tag key={s}>{s}</Tag>)}
      </TagScroller>

      <div className="pcard__rep">
        <MatchMeter fit={fit} />
        <div className="row gap-2">
          <Stars value={rep.avg} count={rep.count} />
          {rep.isNew && <Tag tone="secondary" icon={Sparkles}>Новий</Tag>}
          {toxicFlag && <Tag tone="error">Токсичність</Tag>}
        </div>
      </div>

      <div className="pcard__actions">
        <Button variant="secondary" onClick={() => navigate(`player-${player.id}`)}>Профіль</Button>
        <Button icon={Send} onClick={() => setInviteOpen(true)}>Запросити</Button>
      </div>
      <InviteModal open={inviteOpen} onClose={() => setInviteOpen(false)} player={player} defaultGame={g.id} />
    </article>
  );
}

// Модуль 4 «Домовленість про гру»: запит «Пограємо?»
export function InviteModal({ open, onClose, player, defaultGame }) {
  const { state, api, toast } = useStore();
  // Гравець міг ще не заповнити профіль (games порожній) — тоді пропонуємо всі ігри
  const gameIds = player.games.map((g) => g.id).filter((id) => gameById[id]);
  const choices = gameIds.length ? gameIds : GAMES.map((g) => g.id);
  const [game, setGame] = useState(defaultGame && gameById[defaultGame] ? defaultGame : choices[0]);
  const [mode, setMode] = useState(gameById[defaultGame && gameById[defaultGame] ? defaultGame : choices[0]]?.modes[0]);
  const opts = React.useMemo(() => timeOptions(), [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const [time, setTime] = useState(() => opts.find((o) => o.label.includes('20:00'))?.value || opts[1]?.value || 'now');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [msgErr, setMsgErr] = useState(null);
  const [shareDiscord, setShareDiscord] = useState(true);

  const existing = state.invites.find((i) => i.dir === 'out' && i.player === player.id && inviteState(i) === 'pending');

  const submit = async (e) => {
    e?.preventDefault();
    if (msg.length > 200) { setMsgErr('Максимум 200 символів'); return; }
    setBusy(true); setErr(null);
    try {
      const { id } = await api('POST', '/invites', { to: player.id, game, mode, time: time === 'now' ? 'now' : Number(time), message: msg.trim(), shareDiscord });
      onClose();
      toast({ kind: 'success', title: `Запрошення надіслано ${player.nick}`, text: 'Відповідь — до 15 хв.', action: { label: 'Переглянути', onClick: () => navigate(`invite-${id}`) } });
    } catch (e) {
      setErr(e.message);
    } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={() => !busy && onClose()} title={<>Пограємо з <span className="hl">{player.nick}</span>?</>} description="Discord відкриється після прийняття."
      footer={<>
        <Button variant="ghost" onClick={onClose} disabled={busy}>Скасувати</Button>
        <Button icon={err ? RotateCcw : Send} onClick={submit} loading={busy} disabled={!!existing}>{err ? 'Ще раз' : 'Надіслати'}</Button>
      </>}>
      <form className="stack gap-4" onSubmit={submit} noValidate>
        {existing && <Alert tone="info">Ви вже надіслали запрошення цьому гравцю — <Link to={`invite-${existing.id}`} onClick={onClose}>переглянути статус</Link>.</Alert>}
        {err && <Alert tone="error">{err}</Alert>}
        <div className="row gap-3">
          <Avatar nick={player.nick} hue={player.hue} size={40} frame={lookOf(player.id).frame} />
          <div className="stack"><span className="t-h5">{player.nick}</span><Status status={player.status} lastSeen={player.lastSeen} /></div>
        </div>
        <div className="form-2col">
          <Select label="Гра" value={game} onChange={(e) => { setGame(e.target.value); setMode(gameById[e.target.value].modes[0]); }}
            options={choices.map((id) => ({ value: id, label: gameById[id].name }))} />
          <Select label="Режим" value={mode} onChange={(e) => setMode(e.target.value)} options={gameById[game].modes.map((m) => ({ value: m, label: m }))} />
        </div>
        <Select label="Коли граємо" value={time} onChange={(e) => setTime(e.target.value)} options={opts} hint={`Зазвичай: ${scheduleSummary(player.schedule)}`} />
        <TextArea label="Повідомлення" optional value={msg} counterMax={200} onChange={(e) => { setMsg(e.target.value); setMsgErr(e.target.value.length > 200 ? 'Максимум 200 символів' : null); }}
          error={msgErr} placeholder="Го дуо на Premier?" rows={3} />
        <Checkbox checked={shareDiscord} onChange={setShareDiscord} label="Показати Discord після прийняття" />
      </form>
    </Modal>
  );
}
