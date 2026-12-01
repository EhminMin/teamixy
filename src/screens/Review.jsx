import React, { useState } from 'react';
import { ArrowLeft, Star, Check, BookmarkCheck, Clock, RotateCcw, ThumbsUp, ThumbsDown } from 'lucide-react';
import { ECONOMY, lookOf } from '../data/cosmetics.js';
import { CoinHud } from '../components/cosmetics.jsx';

const reviewsWord = (n) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'відгук' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'відгуки' : 'відгуків'; };
import { useStore } from '../state/store.jsx';
import { navigate, goBack } from '../lib/router.jsx';
import { gameById, REVIEW_TAGS_POS, REVIEW_TAGS_NEG, REVIEW_WINDOW_H } from '../data/demo.js';
import { reputation, ago, reviewExpired } from '../lib/logic.js';
import { Avatar, Button, ChipGroup, EmptyState, GameBadge, Segmented, Stars, Switch, TextArea, Alert, Tag, cx } from '../components/ui.jsx';

const RATING_TEXT = ['', 'Дуже погано', 'Погано', 'Нормально', 'Добре', 'Чудово'];

export default function Review({ id }) {
  const { state, api, toast, players } = useStore();
  const match = state.matches.find((m) => m.id === id);
  const [played, setPlayed] = useState('yes');
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [pop, setPop] = useState(0);
  const [tags, setTags] = useState([]);
  const [text, setText] = useState('');
  const [addReliable, setAddReliable] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});
  const [netErr, setNetErr] = useState(null);
  const [done, setDone] = useState(null);
  const [notPlayedReason, setNotPlayedReason] = useState('Гравець не прийшов');

  const p = match && players.find((x) => x.id === match.player);
  if (!match || !p) return <div className="container"><div className="card"><EmptyState art="star" title="Гру не знайдено" text="Відгук можна залишити, коли настане час домовленої гри."><Button onClick={() => navigate('games')}>До ігор</Button></EmptyState></div></div>;
  const repBefore = done?.before;
  const repNow = reputation(p);
  const reliable = state.reliable.includes(p.id);

  if (done) {
    return (
      <div className="review-page review-page--done">
        <section className="card success-card" aria-labelledby="ok-t">
          {done.kind === 'review' ? (
            <div className="mission">
              <h1 id="ok-t" className="mission__title">Місію пройдено!</h1>
              <p className="mission__sub">Повага +</p>
            </div>
          ) : (<>
            <div className="success-card__icon" aria-hidden="true"><Check /></div>
            <h1 id="ok-t" className="t-h2">Дякуємо!</h1>
          </>)}
          <p className="success-card__lead">{done.kind === 'review' ? `Репутацію ${p.nick} оновлено.` : 'Гру позначено як таку, що не відбулася.'}</p>
          {done.kind === 'review' && (
            <div className="rep-change" aria-label="Зміна репутації">
              <div className="stack"><span className="t-caption muted">Було</span><span className="rep-change__v t-num">{repBefore.isNew ? '—' : repBefore.avg.toFixed(1)}</span><span className="t-caption muted">{repBefore.count} {reviewsWord(repBefore.count)}</span></div>
              <span className="rep-change__arrow" aria-hidden="true">→</span>
              <div className="stack"><span className="t-caption muted">Стало</span><span className="rep-change__v accent t-num">{repNow.avg.toFixed(1)}</span><span className="t-caption muted">{repNow.count} {reviewsWord(repNow.count)}</span></div>
            </div>
          )}
          {done.kind === 'review' && <div className="success-card__coins"><CoinHud /><b>+{ECONOMY.review} монет на рулетку</b></div>}
          {done.reliable && <Tag tone="accent" icon={BookmarkCheck}>{p.nick} у ваших надійних тіммейтах</Tag>}
          <div className="success-card__actions">
            <Button arrow onClick={() => navigate(`player-${p.id}`)}>Профіль {p.nick}</Button>
            <Button variant="secondary" onClick={() => navigate('games')}>До ігор</Button>
          </div>
        </section>
      </div>
    );
  }

  const expired = reviewExpired(match);
  const already = !!match.review || !!match.notPlayed;

  const submit = async (e) => {
    e.preventDefault();
    setNetErr(null);
    if (played === 'no') {
      setBusy(true);
      try { await api('POST', `/matches/${match.id}/review`, { notPlayed: notPlayedReason }); setDone({ kind: 'np' }); }
      catch (ex) { setNetErr(ex.message); }
      finally { setBusy(false); }
      return;
    }
    const errs = {};
    if (!rating) errs.rating = 'Поставте оцінку від 1 до 5 зірок';
    if (rating && rating <= 2 && !tags.some((t) => REVIEW_TAGS_NEG.includes(t)) && text.trim().length < 10) errs.text = 'Для низької оцінки оберіть причину або опишіть, що сталося (від 10 символів)';
    if (text.length > 300) errs.text = 'Максимум 300 символів';
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.getElementById(errs.rating ? 'rating-group' : 'review-text')?.focus();
      return;
    }
    setBusy(true);
    try {
      const before = reputation(p);
      await api('POST', `/matches/${match.id}/review`, { rating, tags, text: text.trim(), addReliable: addReliable && !reliable });
      setDone({ kind: 'review', before, reliable: addReliable && !reliable });
      toast({ kind: 'success', title: 'Місію пройдено!', text: `+${ECONOMY.review} монет · репутацію ${p.nick} оновлено.` });
      window.scrollTo({ top: 0 });
    } catch (ex) {
      setNetErr(ex.message);
    } finally { setBusy(false); }
  };

  const shown = hover || rating;
  const onStarKey = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); setRating((r) => Math.min(5, r + 1)); setErrors((x) => ({ ...x, rating: null })); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); setRating((r) => Math.max(1, r - 1)); }
  };

  return (
    <div className="review-page">
      <Button variant="ghost" size="xs" icon={ArrowLeft} className="back-btn" onClick={() => goBack('games')}>Назад</Button>

      <section className="card review-card" aria-labelledby="rv-t">
        <header className="review-card__head">
          <Avatar nick={p.nick} hue={p.hue} size={56} frame={lookOf(p.id).frame} />
          <div className="review-card__titles">
            <span className="eyebrow">Відгук після гри</span>
            <h1 id="rv-t" className="t-h3">Як пройшла гра з <span className="hl">{p.nick}</span>?</h1>
            <span className="review-card__meta"><GameBadge id={match.game} size="sm" />{gameById[match.game].short} · {match.mode} · {ago(match.playedAt)}</span>
          </div>
        </header>

        {expired ? (
          <div className="card--pad"><EmptyState compact art="star" title="Час для відгуку минув" text={`Відгук — до ${REVIEW_WINDOW_H} год після гри.`}><Button variant="secondary" onClick={() => navigate(`player-${p.id}`)}>Профіль {p.nick}</Button></EmptyState></div>
        ) : already ? (
          <div className="card--pad"><Alert tone="success">{match.review ? `Ви вже залишили відгук на цю гру (${match.review.rating}/5).` : `Ви позначили, що гра не відбулася: ${match.notPlayed.toLowerCase()}.`}</Alert></div>
        ) : (
          <form className="review-form" onSubmit={submit} noValidate>
            <div className="field">
              <span className="field__label" id="played-l">Ви зіграли разом?</span>
              <Segmented block label="Ви зіграли разом?" value={played} onChange={setPlayed} options={[{ value: 'yes', label: <><span aria-hidden="true" className="seg-emoji">👍</span>Так, грали</> }, { value: 'no', label: <><span aria-hidden="true" className="seg-emoji">👎</span>Гра не відбулася</> }]} />
            </div>

            {played === 'no' ? (
              <ChipGroup multiple={false} label="Що сталося" value={notPlayedReason} onChange={setNotPlayedReason} options={['Гравець не прийшов', 'Я не зміг', 'Перенесли на інший час'].map((x) => ({ value: x, label: x }))} />
            ) : (<>
              <div className="field">
                <span className="field__label" id="rating-l">Оцінка <span className="field__opt">обовʼязково</span></span>
                <div className="rating-row">
                  <div id="rating-group" className="star-input" role="radiogroup" aria-labelledby="rating-l" aria-invalid={!!errors.rating} tabIndex={-1} onKeyDown={onStarKey} onMouseLeave={() => setHover(0)}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} з 5 — ${RATING_TEXT[n]}`} tabIndex={(rating || 1) === n ? 0 : -1}
                        className={cx(n <= shown && 'on', pop === n && 'pop')} onMouseEnter={() => setHover(n)}
                        onClick={() => { setRating(n); setPop(n); setTimeout(() => setPop(0), 300); setErrors((x) => ({ ...x, rating: null })); }}>
                        <Star aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                  <span className={cx('rating-text', shown && 'on')} aria-live="polite">{shown ? RATING_TEXT[shown] : 'Оберіть від 1 до 5'}</span>
                </div>
                {errors.rating && <div className="field__error" role="alert">{errors.rating}</div>}
              </div>

              <div className="field">
                <span className="field__label">Що сподобалось</span>
                <ChipGroup label="Позитивні теги" value={tags} onChange={setTags} options={REVIEW_TAGS_POS.map((t) => ({ value: t, label: t }))} />
              </div>
              <div className="field">
                <span className="field__label">Що пішло не так <span className="field__opt">якщо було</span></span>
                <ChipGroup label="Негативні теги" value={tags} onChange={(v) => { setTags(v); setErrors((x) => ({ ...x, text: null })); }} options={REVIEW_TAGS_NEG.map((t) => ({ value: t, label: t }))} />
              </div>

              <TextArea id="review-text" label="Коментар" optional value={text} counterMax={300} rows={3}
                onChange={(e) => { setText(e.target.value); if (errors.text) setErrors((x) => ({ ...x, text: null })); }}
                error={errors.text} hint="Про гру, а не про особу." placeholder="Чітко коллив, без тільту" />

              <Switch checked={addReliable || reliable} disabled={reliable} onChange={setAddReliable} label={reliable ? `${p.nick} вже у надійних` : 'Додати в надійні'} />
            </>)}

            {netErr && <Alert tone="error">{netErr}</Alert>}

            <div className="review-actions">
              <Button type="button" variant="ghost" onClick={() => goBack('games')}>Пропустити</Button>
              <Button type="submit" size="lg" arrow loading={busy}>{played === 'no' ? 'Повідомити' : netErr ? 'Ще раз' : 'Надіслати'}</Button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
