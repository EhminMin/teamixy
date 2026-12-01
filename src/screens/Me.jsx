import React, { useEffect, useRef, useState } from 'react';
import { Plus, Trash2, Save, Sun, Moon, Eye, Bell, Swords, CalendarDays, Film, FileVideo, UserRound, Sparkles, Upload, ArrowLeft, Send, KeyRound, LogOut } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { navigate } from '../lib/router.jsx';
import { GAMES, gameById, LANGS, LEVELS, SLOTS, DAYS } from '../data/demo.js';
import { validateNick, validateDiscord, validateAge, validateUrl, scheduleSummary, daysAgo } from '../lib/logic.js';
import { Avatar, Button, ChipGroup, GameBadge, Segmented, Select, Switch, TextArea, TextInput, Alert, Tag, Modal, RankBadge, cx } from '../components/ui.jsx';
import { Banner, TitleBadge, ItemCard, HudDigits, SkinArt } from '../components/cosmetics.jsx';
import { ITEMS, TYPES, RARITY, itemById } from '../data/cosmetics.js';

const SECTIONS = [
  { id: 'look', label: 'Прикраси профілю', icon: Sparkles },
  { id: 'about', label: 'Про мене', icon: UserRound },
  { id: 'games', label: 'Ігри та рівень', icon: Swords },
  { id: 'schedule', label: 'Коли граю', icon: CalendarDays },
  { id: 'records', label: 'Записи матчів', icon: Film },
  { id: 'ui', label: 'Інтерфейс', icon: Sun },
  { id: 'notify', label: 'Сповіщення', icon: Bell },
  { id: 'account', label: 'Акаунт', icon: KeyRound },
];
const SWATCHES = ['#0a99b8', '#2666bf', '#6b33b8', '#b82680', '#b84d1a', '#1a9959'];
const SLOT_IDS = ['banner', 'frame', 'title', 'skin'];
const NOTIFY = [
  { k: 'invites', label: 'Запрошення', text: 'Коли хтось пропонує зіграти або відповідає на ваш запит' },
  { k: 'reminders', label: 'Нагадування про гру', text: 'За 30 хвилин до домовленого часу' },
  { k: 'reviews', label: 'Відгуки', text: 'Коли можна оцінити тіммейта після гри (48 годин)' },
  { k: 'news', label: 'Новини й ліміти', text: 'Нові предмети в рулетці і щоденна безкоштовна спроба' },
];

function MeHead({ action }) {
  return (
    <div className="me-head">
      <div className="me-head__titles">
        <span className="eyebrow">Мій профіль</span>
        <h1 className="me-head__title">Профіль і <span className="hl">налаштування</span></h1>
      </div>
      {action}
    </div>
  );
}

/* ---------- 07b/07c: редактор вигляду ---------- */
function LookEditor({ slot }) {
  const { state, dispatch, toast } = useStore();
  const owned = (id) => state.inventory.includes(id);
  const all = ITEMS.filter((i) => i.type === slot);
  const mine = all.filter((i) => owned(i.id));
  const setSlot = (v) => navigate(v === 'banner' ? 'me-look' : `me-look-${v}`);
  const none = { frame: 'Без рамки', title: 'Без підпису', skin: 'Без скіна' }[slot];

  return (
    <div className="me-look-page">
      <MeHead action={<Button variant="ghost" size="sm" icon={ArrowLeft} onClick={() => { navigate('me'); setTimeout(() => document.getElementById('sec-about')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300); }}>Фото, нікнейм і Discord</Button>} />
      <section className="card look-card" aria-label="Прикраси профілю">
        <Banner id={state.look.banner || 'b-dusk'} rounded={false} height={150} />
        <div className="look-card__identity">
          <Avatar nick={state.me.nick} size={96} frame={state.look.frame} photo={state.me.photo} color={state.me.color} />
          <div className="look-card__who">
            <span className="look-card__nick">{state.me.nick}</span>
            {state.look.title ? <TitleBadge id={state.look.title} /> : <span className="t-caption subtle">Без підпису</span>}
          </div>
          <Button variant="gold" icon={Sparkles} onClick={() => navigate('spin')}>Рулетка · {state.coins}</Button>
        </div>
        <div className="look-card__picker">
          <div className="look-seg">
            <Segmented label="Що змінити" value={slot} onChange={setSlot} options={SLOT_IDS.map((v) => ({ value: v, label: TYPES[v].label }))} />
          </div>
          <div className={cx('look-grid', `look-grid--${slot}`)} role="group" aria-label={`${TYPES[slot].plural} у колекції`}>
            {slot !== 'banner' && (
              <button type="button" className={cx('pick-card', !state.look[slot] && 'is-on')} aria-pressed={!state.look[slot]} onClick={() => dispatch({ type: 'equip', item: null, slot })}>
                <span className="pick-card__art"><span className="pick-card__dash">—</span></span>
                <span className="pick-card__name">{none}</span>
                <span className="pick-card__meta">Скинути</span>
                {!state.look[slot] && <span className="pick-card__eq">Одягнено</span>}
              </button>
            )}
            {slot === 'banner' && [...all].sort((a, b) => owned(b.id) - owned(a.id)).map((i) => {
              const on = state.look.banner === i.id; const has = owned(i.id);
              return <ItemCard key={i.id} id={i.id} as="button" type="button" owned={has} equipped={on} aria-pressed={on} aria-disabled={!has}
                aria-label={`${i.name}, ${RARITY[i.rarity].label}${on ? ', одягнено' : ''}${has ? '' : ', ще не вибито'}`}
                onClick={() => has ? dispatch({ type: 'equip', item: i.id }) : toast({ kind: 'info', title: `«${i.name}» ще не вибито`, text: 'Цей банер можна отримати в рулетці.' })} />;
            })}
            {(slot === 'frame' || slot === 'title') && mine.map((i) => {
              const on = state.look[slot] === i.id;
              return (
                <button key={i.id} type="button" className={cx('pick-card', on && 'is-on')} aria-pressed={on} onClick={() => dispatch({ type: 'equip', item: i.id })}>
                  <span className="pick-card__art">{slot === 'frame' ? <Avatar nick={state.me.nick} size={56} frame={i.id} photo={state.me.photo} color={state.me.color} /> : <TitleBadge id={i.id} size="sm" />}</span>
                  <span className="pick-card__name">{i.name}</span>
                  <span className="pick-card__meta">{TYPES[i.type].label} · {RARITY[i.rarity].label}</span>
                  {on && <span className="pick-card__eq">Одягнено</span>}
                </button>
              );
            })}
            {slot === 'skin' && mine.map((i) => {
              const on = state.look.skin === i.id;
              return <ItemCard key={i.id} id={i.id} as="button" type="button" equipped={on} aria-pressed={on} onClick={() => dispatch({ type: 'equip', item: i.id })} />;
            })}
          </div>
          <p className="look-card__count">У колекції {mine.length} з {all.length}{slot === 'banner' ? ' банерів' : ''}. Решту — у рулетці.</p>
          {slot === 'banner' && <Button size="sm" variant="secondary" icon={Sparkles} className="look-card__more" onClick={() => navigate('spin')}>Вибити ще в рулетці</Button>}
        </div>
      </section>
    </div>
  );
}

/* ---------- 07: профіль і налаштування ---------- */
export default function Me({ sub }) {
  if (sub && sub.startsWith('look')) {
    const slot = SLOT_IDS.includes(sub.slice(5)) ? sub.slice(5) : 'banner';
    return <LookEditor slot={slot} />;
  }
  return <Settings />;
}

function Settings() {
  const { state, api, theme, setTheme, toast } = useStore();
  const [draft, setDraft] = useState(state.me);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [recUrl, setRecUrl] = useState('');
  const [recTitle, setRecTitle] = useState('');
  const [recErr, setRecErr] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [addGame, setAddGame] = useState('');
  const [preview, setPreview] = useState(false);
  const [active, setActive] = useState('look');
  const [drag, setDrag] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => setDraft(state.me), [state.me]);
  const dirty = JSON.stringify(draft) !== JSON.stringify(state.me);
  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));

  // Підсвітка поточного розділу в меню під час прокрутки
  useEffect(() => {
    const els = SECTIONS.map((s) => document.getElementById(`sec-${s.id}`)).filter(Boolean);
    const onScroll = () => {
      let cur = els[0]?.id;
      for (const el of els) if (el.getBoundingClientRect().top < 160) cur = el.id;
      if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) cur = els[els.length - 1].id;
      setActive(cur.replace('sec-', ''));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const validate = (d = draft) => {
    const e = {};
    const n = validateNick(d.nick); if (n) e.nick = n;
    const dc = validateDiscord(d.discord); if (dc) e.discord = dc;
    const a = validateAge(d.age ?? ''); if (a) e.age = a;
    if (!d.langs.length) e.langs = 'Оберіть хоча б одну мову спілкування';
    if (!d.games.length) e.games = 'Додайте хоча б одну гру — без неї вас не знайдуть у пошуку';
    if ((d.bio || '').length > 240) e.bio = 'Максимум 240 символів';
    return e;
  };

  const save = async () => {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      toast({ kind: 'error', title: 'Перевірте поля з помилками', text: `Знайдено помилок: ${Object.keys(e).length}` });
      const first = { nick: 'f-nick', discord: 'f-discord', age: 'f-age', bio: 'f-bio', langs: 'sec-about', games: 'sec-games' }[Object.keys(e)[0]];
      document.getElementById(first)?.focus();
      document.getElementById(first)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    setSaving(true);
    try {
      await api('PUT', '/me', { ...draft, nick: draft.nick.trim(), discord: draft.discord.trim() });
      toast({ kind: 'success', title: 'Профіль збережено', text: 'Зміни вже враховуються в пошуку.' });
    } catch (ex) {
      if (ex.fields && Object.keys(ex.fields).length) setErrors((x) => ({ ...x, ...ex.fields }));
      toast({ kind: 'error', title: 'Не вдалося зберегти', text: ex.message + ' Чернетка залишилась на сторінці.', action: ex.status === 0 ? { label: 'Повторити', onClick: save } : undefined });
    } finally { setSaving(false); }
  };

  const blur = (k) => () => { const e = validate(); setErrors((x) => ({ ...x, [k]: e[k] })); };

  const readPhoto = (file) => {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { toast({ kind: 'error', title: 'Непідтримуваний формат', text: 'Підходять JPG, PNG або WebP.' }); return; }
    if (file.size > 2 * 1024 * 1024) { toast({ kind: 'error', title: 'Файл завеликий', text: 'Максимум 2 МБ.' }); return; }
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => {
        if (img.width < 256 || img.height < 256) { toast({ kind: 'error', title: 'Фото замале', text: 'Мінімум 256×256 пікселів.' }); return; }
        // Обрізаємо до квадрата й стискаємо до 256×256, щоб фото швидко вантажилось
        const side = Math.min(img.width, img.height);
        const c = document.createElement('canvas'); c.width = 256; c.height = 256;
        c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 256, 256);
        set({ photo: c.toDataURL('image/jpeg', 0.86) });
      };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  };

  const toggleSlot = (day, slot) => {
    const cur = draft.schedule[day] || [];
    const next = cur.includes(slot) ? cur.filter((s) => s !== slot) : [...cur, slot];
    const sch = { ...draft.schedule, [day]: next };
    if (!next.length) delete sch[day];
    set({ schedule: sch });
  };

  const addRecord = () => {
    const e = validateUrl(recUrl);
    if (e) { setRecErr(e); return; }
    set({ records: [{ id: 'm' + Date.now(), title: recTitle.trim() || 'Запис матчу', kind: 'link', url: recUrl.trim(), game: draft.games[0]?.id || 'cs2', date: Date.now() }, ...draft.records] });
    setRecUrl(''); setRecTitle(''); setRecErr(null);
  };

  const available = GAMES.filter((g) => !draft.games.some((x) => x.id === g.id));
  const go = (id) => { const el = document.getElementById(`sec-${id}`); el?.scrollIntoView({ behavior: 'smooth', block: 'start' }); el?.focus({ preventScroll: true }); };
  const av = { nick: draft.nick || '?', photo: draft.photo, color: draft.color };

  return (
    <div className="me-page">
      <MeHead action={<Button variant="secondary" icon={Eye} onClick={() => setPreview(true)}>Як мене бачать</Button>} />

      <div className="settings-layout">
        <nav className="settings-nav" aria-label="Розділи налаштувань">
          {SECTIONS.map((s) => (
            <a key={s.id} href="#me" className={cx(active === s.id && 'is-active')} aria-current={active === s.id ? 'true' : undefined} onClick={(e) => { e.preventDefault(); go(s.id); }}>
              <s.icon aria-hidden="true" />{s.label}
            </a>
          ))}
        </nav>

        <div className="settings-col">
          {(!state.me.games.length || !state.me.discord) && (
            <Alert tone="info">Щоб вас знаходили в пошуку, додайте хоча б одну гру, мови й Discord, а потім натисніть «Зберегти».</Alert>
          )}
          <section id="sec-look" tabIndex={-1} className="card look-summary" aria-labelledby="h-look">
            <Banner id={state.look.banner || 'b-dusk'} rounded={false} height={120} />
            <div className="look-summary__row">
              <Avatar nick={state.me.nick} size={72} frame={state.look.frame} photo={state.me.photo} color={state.me.color} />
              <div className="look-summary__text">
                <h2 id="h-look">Прикраси профілю</h2>
                <p>Банер, рамка, підпис і скін — те, що бачать інші гравці</p>
              </div>
              <div className="look-summary__actions">
                <Button icon={UserRound} onClick={() => go('about')}>Редагувати профіль</Button>
                <Button variant="secondary" icon={Sparkles} onClick={() => navigate('me-look')}>Прикраси профілю</Button>
              </div>
            </div>
            {state.look.skin && itemById[state.look.skin] && (
              <div className={cx('look-summary__showcase', `r-${itemById[state.look.skin].rarity}`)}>
                <SkinArt id={state.look.skin} className="look-summary__skin" />
                <div className="look-summary__skin-info">
                  <b>{itemById[state.look.skin].name}</b>
                  <span className={cx('showcase__rarity', `r-${itemById[state.look.skin].rarity}`)}>Скін · {RARITY[itemById[state.look.skin].rarity].label}</span>
                  <span className="t-caption muted">Вітрина · бачать інші гравці</span>
                </div>
              </div>
            )}
            <div className="look-summary__chips">
              {SLOT_IDS.map((v) => <button key={v} type="button" className="slot-chip" onClick={() => navigate(v === 'banner' ? 'me-look' : `me-look-${v}`)}>{TYPES[v].label}</button>)}
            </div>
          </section>

          <section id="sec-about" tabIndex={-1} className="card set-card" aria-labelledby="h-about">
            <h2 id="h-about" className="set-card__title">Про мене</h2>
            <div className="photo-row">
              <Avatar {...av} size={72} frame={state.look.frame} />
              <div className="photo-row__main">
                <span className="field__label">Фото профілю</span>
                <div className={cx('dropzone', drag && 'is-drag')} role="button" tabIndex={0}
                  onClick={() => fileRef.current?.click()} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileRef.current?.click(); } }}
                  onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
                  onDrop={(e) => { e.preventDefault(); setDrag(false); readPhoto(e.dataTransfer.files?.[0]); }}>
                  <Upload aria-hidden="true" />
                  <span className="dropzone__label"><b>Перетягніть фото сюди або оберіть файл</b><span>JPG, PNG або WebP · до 2 МБ · мінімум 256×256</span></span>
                </div>
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { readPhoto(e.target.files?.[0]); e.target.value = ''; }} />
                <div className="photo-row__actions">
                  <Button size="sm" icon={Upload} onClick={() => fileRef.current?.click()}>Завантажити фото</Button>
                  <Button size="sm" variant="secondary" onClick={() => set({ photo: null })}>Видалити</Button>
                </div>
                <div className="photo-row__colors">
                  <span id="clr-l">Або колір аватара, якщо фото немає</span>
                  <div className="swatches" role="radiogroup" aria-labelledby="clr-l">
                    {SWATCHES.map((c) => <button key={c} type="button" role="radio" aria-checked={draft.color === c} aria-label={`Колір ${c}`} className={cx('swatch', draft.color === c && 'on')} style={{ background: c }} onClick={() => set({ color: c })} />)}
                  </div>
                </div>
              </div>
            </div>
            <div className="form-2col">
              <TextInput id="f-nick" label="Нікнейм" value={draft.nick} onChange={(e) => set({ nick: e.target.value })} onBlur={blur('nick')} error={errors.nick} hint="3–20 символів. Латиниця або кирилиця (ґ, є, і, ї)" autoComplete="nickname" />
              <TextInput id="f-discord" label="Discord" value={draft.discord} onChange={(e) => set({ discord: e.target.value })} onBlur={blur('discord')} error={errors.discord} hint="Видно після домовленості" />
            </div>
            <div className="form-2col">
              <TextInput id="f-name" label="Імʼя" value={draft.name} onChange={(e) => set({ name: e.target.value })} hint="необовʼязково" />
              <TextInput id="f-age" label="Вік" type="number" inputMode="numeric" value={draft.age ?? ''} onChange={(e) => set({ age: e.target.value === '' ? null : Number(e.target.value) })} onBlur={blur('age')} error={errors.age} />
            </div>
            <div className="bio-field">
              <TextArea id="f-bio" label="Про себе" value={draft.bio} rows={3} onChange={(e) => set({ bio: e.target.value })} error={errors.bio} hint={`Видно іншим гравцям · ${(draft.bio || '').length}/240`} />
            </div>
            <Switch checked={draft.showAge} onChange={(v) => set({ showAge: v })} label="Показувати вік" />
            <div className="field">
              <span className="field__label">Мови спілкування</span>
              <ChipGroup label="Мови спілкування" value={draft.langs} onChange={(v) => { set({ langs: v }); setErrors((x) => ({ ...x, langs: v.length ? null : x.langs })); }} options={LANGS.map((l) => ({ value: l.id, label: l.label }))} />
              {errors.langs && <div className="field__error" role="alert">{errors.langs}</div>}
            </div>
            <div className="form-2col">
              <div className="field"><span className="field__label">Мікрофон</span><Segmented block label="Мікрофон" value={draft.mic ? 'yes' : 'no'} onChange={(v) => set({ mic: v === 'yes' })} options={[{ value: 'yes', label: 'Є' }, { value: 'no', label: 'Немає' }]} /></div>
              <div className="field"><span className="field__label">Мета гри</span><Segmented block label="Мета гри" value={draft.goal} onChange={(v) => set({ goal: v })} options={[{ value: 'ranked', label: 'Рейтинг' }, { value: 'casual', label: 'Казуал' }, { value: 'both', label: 'Обидва' }]} /></div>
            </div>
          </section>

          <section id="sec-games" tabIndex={-1} className="card set-card" aria-labelledby="h-games">
            <div className="set-card__head">
              <h2 id="h-games" className="set-card__title">Ігри та рівень</h2>
              {available.length > 0 && <Button size="xs" variant="ghost" icon={Plus} onClick={() => setAddOpen(true)}>Додати гру</Button>}
            </div>
            {errors.games && <Alert tone="error">{errors.games}</Alert>}
            {draft.games.map((g, idx) => (
              <div key={g.id} className="my-game">
                <GameBadge id={g.id} size="lg" />
                <div className="my-game__fields">
                  <span className="my-game__name">{gameById[g.id].name}</span>
                  <div className="form-2col">
                    <Select label="Рівень" value={g.level} onChange={(e) => set({ games: draft.games.map((x, i) => i === idx ? { ...x, level: Number(e.target.value) } : x) })} options={LEVELS.map((l) => ({ value: l.v, label: l.label }))} />
                    <TextInput label="Ранг у грі" value={g.rank} onChange={(e) => set({ games: draft.games.map((x, i) => i === idx ? { ...x, rank: e.target.value } : x) })} placeholder="напр. Premier 13 000" />
                  </div>
                </div>
                <button type="button" className="trash-btn" aria-label={`Прибрати ${gameById[g.id].name}`} title="Прибрати" onClick={() => set({ games: draft.games.filter((_, i) => i !== idx) })}><Trash2 aria-hidden="true" /></button>
              </div>
            ))}
          </section>

          <section id="sec-schedule" tabIndex={-1} className="card set-card" aria-labelledby="h-sch">
            <div className="set-card__head"><h2 id="h-sch" className="set-card__title">Коли граю</h2><Tag tone="accent">{scheduleSummary(draft.schedule) || 'Не вказано'}</Tag></div>
            <div className="sched-edit" role="grid" aria-label="Мій розклад">
              <div role="row" className="sched-edit__row sched-edit__row--head"><span />{DAYS.map((d) => <span key={d} role="columnheader">{d}</span>)}</div>
              {SLOTS.map((s) => (
                <div role="row" key={s.id} className="sched-edit__row">
                  <span role="rowheader">{s.label} {s.range}</span>
                  {DAYS.map((d, i) => {
                    const on = (draft.schedule[i] || []).includes(s.id);
                    return <button key={d} type="button" role="gridcell" aria-pressed={on} aria-label={`${d}, ${s.label}`} className={cx('sched-edit__cell', on && 'on')} onClick={() => toggleSlot(i, s.id)} />;
                  })}
                </div>
              ))}
            </div>
          </section>

          <section id="sec-records" tabIndex={-1} className="card set-card" aria-labelledby="h-rec">
            <h2 id="h-rec" className="set-card__title">Записи матчів</h2>
            {draft.records.length > 0 ? (
              <ul className="rec-list">
                {draft.records.map((r) => (
                  <li key={r.id} className="rec">
                    <span className="rec__thumb"><FileVideo aria-hidden="true" /></span>
                    <span className="rec__text"><b>{r.title}</b><span>{gameById[r.game]?.short} · {daysAgo(r.date)} · {r.kind === 'file' ? `файл ${r.size}` : 'посилання'}</span></span>
                    <button type="button" className="trash-btn trash-btn--sm" aria-label={`Видалити ${r.title}`} title="Видалити" onClick={() => set({ records: draft.records.filter((x) => x.id !== r.id) })}><Trash2 aria-hidden="true" /></button>
                  </li>
                ))}
              </ul>
            ) : <p className="t-body-s muted">Записів ще немає.</p>}
            <div className="rec-add">
              <TextInput label="Назва запису" value={recTitle} onChange={(e) => setRecTitle(e.target.value)} placeholder="Напр.: Clutch на Inferno" />
              <TextInput label="Посилання (YouTube, Twitch, Google Drive)" value={recUrl} onChange={(e) => { setRecUrl(e.target.value); setRecErr(null); }} error={recErr} placeholder="https://" inputMode="url" />
              <Button icon={Send} onClick={addRecord}>Додати</Button>
            </div>
          </section>

          <section id="sec-ui" tabIndex={-1} className="card set-card" aria-labelledby="h-ui">
            <h2 id="h-ui" className="set-card__title">Інтерфейс</h2>
            <div className="theme-cards" role="radiogroup" aria-label="Тема оформлення">
              {[{ v: 'light', label: 'Світла', icon: Sun }, { v: 'dark', label: 'Темна', icon: Moon }].map((t) => (
                <button key={t.v} type="button" role="radio" aria-checked={theme === t.v} className={cx('theme-card', `theme-card--${t.v}`)} onClick={() => setTheme(t.v)}>
                  <span className="theme-card__preview" aria-hidden="true"><i /><i /><i /></span>
                  <span className="theme-card__label"><t.icon aria-hidden="true" />{t.label}</span>
                </button>
              ))}
            </div>
          </section>

          <section id="sec-notify" tabIndex={-1} className="card set-card" aria-labelledby="h-n">
            <h2 id="h-n" className="set-card__title">Сповіщення</h2>
            <div className="notify-list">
              {NOTIFY.map((n) => (
                <label key={n.k} className="notify-row">
                  <span className="notify-row__text"><b>{n.label}</b><span>{n.text}</span></span>
                  <Switch checked={!!draft.notifications[n.k]} onChange={(v) => set({ notifications: { ...draft.notifications, [n.k]: v } })} label={<span className="sr-only">{n.label}</span>} />
                </label>
              ))}
            </div>
          </section>
          <AccountSection />
        </div>
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Додати гру"
        footer={<><Button variant="ghost" onClick={() => setAddOpen(false)}>Скасувати</Button><Button icon={Plus} disabled={!addGame} onClick={() => { set({ games: [...draft.games, { id: addGame, level: 2, rank: '', roles: [] }] }); setAddGame(''); setAddOpen(false); setErrors((x) => ({ ...x, games: null })); }}>Додати</Button></>}>
        <Select label="Гра" value={addGame} onChange={(e) => setAddGame(e.target.value)} options={[{ value: '', label: 'Оберіть гру…' }, ...available.map((g) => ({ value: g.id, label: g.name }))]} />
      </Modal>

      <Modal open={preview} onClose={() => setPreview(false)} title="Як вас бачать інші">
        <div className="preview-card">
          <Avatar nick={state.me.nick} size={52} frame={state.look.frame} photo={state.me.photo} color={state.me.color} />
          <div className="stack gap-2 grow" style={{ minWidth: 0 }}>
            <span className="t-h5">{state.me.nick}{state.me.showAge && state.me.age ? `, ${state.me.age}` : ''}</span>
            {state.look.title && <TitleBadge id={state.look.title} size="sm" />}
            <div className="row wrap gap-2">{state.me.games.map((g) => <span key={g.id} className="row gap-1"><GameBadge id={g.id} size="sm" /><RankBadge level={g.level} rank={g.rank} /></span>)}</div>
            <span className="t-caption muted">{state.me.langs.map((l) => l.toUpperCase()).join(' · ')} · {state.me.mic ? 'з мікрофоном' : 'без мікрофона'} · {scheduleSummary(state.me.schedule)}</span>
          </div>
        </div>
      </Modal>

      <div className={cx('savebar', dirty && 'savebar--on')} role="region" aria-label="Незбережені зміни" aria-hidden={!dirty}>
        <div className="savebar__inner">
          <span className="t-body-s"><span className="savebar__dot" aria-hidden="true" />Є незбережені зміни</span>
          <div className="row gap-2">
            <Button variant="ghost" tabIndex={dirty ? 0 : -1} onClick={() => { setDraft(state.me); setErrors({}); }}>Скасувати</Button>
            <Button icon={Save} tabIndex={dirty ? 0 : -1} loading={saving} onClick={save}>Зберегти</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Акаунт: email, пароль, вихід, видалення ---------- */
function AccountSection() {
  const { state, api, logout, toast } = useStore();
  const hasPw = state.me.hasPassword !== false;
  const [pw, setPw] = useState({ current: '', next: '' });
  const [pwErr, setPwErr] = useState({});
  const [pwBusy, setPwBusy] = useState(false);
  const [del, setDel] = useState(false);
  const [delPw, setDelPw] = useState('');
  const [delErr, setDelErr] = useState(null);
  const [delBusy, setDelBusy] = useState(false);

  const changePw = async () => {
    const e = {};
    if (hasPw && !pw.current) e.current = 'Введіть поточний пароль';
    if (pw.next.length < 8) e.next = 'Новий пароль — щонайменше 8 символів';
    setPwErr(e);
    if (Object.keys(e).length) return;
    setPwBusy(true);
    try {
      await api('PUT', '/account/password', pw);
      setPw({ current: '', next: '' });
      toast({ kind: 'success', title: 'Пароль змінено', text: 'На інших пристроях потрібно буде увійти знову.' });
    } catch (ex) { setPwErr(ex.fields && Object.keys(ex.fields).length ? ex.fields : { next: ex.message }); } finally { setPwBusy(false); }
  };
  const remove = async () => {
    setDelBusy(true); setDelErr(null);
    try {
      await api('DELETE', '/account', { password: delPw });
      toast({ kind: 'info', title: 'Акаунт видалено', text: 'Дякуємо, що грали з Teamixy.' });
      logout();
    } catch (ex) { setDelErr(ex.message); } finally { setDelBusy(false); }
  };

  return (
    <section id="sec-account" tabIndex={-1} className="card set-card" aria-labelledby="h-acc">
      <div className="set-card__head">
        <h2 id="h-acc" className="set-card__title">Акаунт</h2>
        <Button size="sm" variant="secondary" icon={LogOut} onClick={logout}>Вийти</Button>
      </div>
      <p className="t-body-s muted">Email для входу: <b>{state.me.email}</b>. Його не бачать інші гравці.</p>
      {!hasPw && <p className="t-body-s muted">Ви входите через Google, пароля в акаунта поки немає. Задайте його, якщо хочете входити ще й за email.</p>}
      <div className="form-2col">
        {hasPw && <TextInput id="f-pw-cur" label="Поточний пароль" type="password" autoComplete="current-password" value={pw.current} error={pwErr.current}
          onChange={(e) => { setPw((x) => ({ ...x, current: e.target.value })); setPwErr((x) => ({ ...x, current: null })); }} />}
        <TextInput id="f-pw-new" label="Новий пароль" type="password" autoComplete="new-password" value={pw.next} error={pwErr.next} hint="Щонайменше 8 символів"
          onChange={(e) => { setPw((x) => ({ ...x, next: e.target.value })); setPwErr((x) => ({ ...x, next: null })); }} />
      </div>
      <div className="row gap-3 wrap between">
        <Button variant="secondary" icon={KeyRound} loading={pwBusy} onClick={changePw}>{hasPw ? 'Змінити пароль' : 'Задати пароль'}</Button>
        <Button variant="ghost" icon={Trash2} onClick={() => setDel(true)}>Видалити акаунт</Button>
      </div>
      <Modal open={del} onClose={() => !delBusy && setDel(false)} title="Видалити акаунт назавжди?"
        footer={<><Button variant="ghost" onClick={() => setDel(false)} disabled={delBusy}>Скасувати</Button><Button variant="danger" loading={delBusy} disabled={hasPw && !delPw} onClick={remove}>Видалити</Button></>}>
        <div className="stack gap-3">
          <p className="t-body-s muted">Профіль, запрошення, повідомлення й відгуки буде видалено. Скасувати це неможливо.</p>
          {hasPw
            ? <TextInput id="f-del-pw" label="Пароль для підтвердження" type="password" autoComplete="current-password" value={delPw} error={delErr} onChange={(e) => { setDelPw(e.target.value); setDelErr(null); }} />
            : delErr && <Alert tone="error">{delErr}</Alert>}
        </div>
      </Modal>
    </section>
  );
}
