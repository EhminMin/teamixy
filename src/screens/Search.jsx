import React, { useMemo } from 'react';
import { Zap, SlidersHorizontal, Search as SearchIcon, RotateCcw, UserRound, Info } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { navigate } from '../lib/router.jsx';
import { GAMES, gameById, LANGS, LEVELS, SLOTS, DAYS, STYLES, levelLabel } from '../data/demo.js';
import { search, resolvedFilters, todayIdx } from '../lib/logic.js';
import { Button, ChipGroup, GameBadge, Segmented, Select, Switch, Tag, Alert } from '../components/ui.jsx';
import { PageHeader } from '../components/layout.jsx';

export function FilterControls({ compact }) {
  const { state, dispatch } = useStore();
  const f = state.filters;
  const set = (patch) => dispatch({ type: 'filters', patch });
  const rf = resolvedFilters(f, state.me);
  const detailed = f.mode === 'detailed';

  return (
    <div className="filter-controls">
      <fieldset className="fs">
        <legend className="field__label">Гра</legend>
        <div className={compact ? 'game-picker game-picker--compact' : 'game-picker game-picker--wide'}>
          {(compact ? GAMES.slice(0, 6) : GAMES).map((g) => (
            <button key={g.id} type="button" className="game-pick" aria-pressed={f.game === g.id} onClick={() => set({ game: g.id, gameMode: 'any', levelMin: null, levelMax: null })}>
              <GameBadge id={g.id} /><span className="stack" style={{ alignItems: 'flex-start', minWidth: 0 }}><span className="ellipsis" style={{ maxWidth: '100%' }}>{g.label}</span>{!compact && <span className="t-caption muted">{g.genre}</span>}</span>
            </button>
          ))}
        </div>
      </fieldset>

      {compact ? (<>
        <div className="field">
          <span className="field__label">Мета гри</span>
          <Segmented block label="Мета гри" value={f.goal} onChange={(v) => set({ goal: v })}
            options={[{ value: 'any', label: 'Будь-яка' }, { value: 'ranked', label: 'Рейтинг' }, { value: 'casual', label: 'Казуал' }]} />
        </div>
        <div className="field">
          <span className="field__label">Коли</span>
          <Segmented block label="Коли граємо" value={f.when} onChange={(v) => set({ when: v })}
            options={[{ value: 'now', label: 'Зараз' }, { value: 'evening', label: 'Ввечері' }, { value: 'pick', label: 'Обрати' }]} />
        </div>
      </>) : (
        <div className="form-row">
          <div className="field">
            <span className="field__label">Мета гри</span>
            <Segmented block label="Мета гри" value={f.goal} onChange={(v) => set({ goal: v })}
              options={[{ value: 'any', label: 'Будь-яка' }, { value: 'ranked', label: 'Рейтингова' }, { value: 'casual', label: 'Казуальна' }]} />
          </div>
          <div className="field">
            <span className="field__label">Коли</span>
            <Segmented block label="Коли граємо" value={f.when} onChange={(v) => set({ when: v })}
              options={[{ value: 'now', label: 'Зараз' }, { value: 'evening', label: 'Сьогодні ввечері' }, { value: 'pick', label: 'Обрати' }]} />
          </div>
        </div>
      )}
      {f.when === 'pick' && (
        <div className="form-row">
          <Select label="День" value={f.pickDay} onChange={(e) => set({ pickDay: Number(e.target.value) })} options={DAYS.map((d, i) => ({ value: i, label: d + (i === todayIdx() ? ' (сьогодні)' : '') }))} />
          <Select label="Час" value={f.pickSlot} onChange={(e) => set({ pickSlot: e.target.value })} options={SLOTS.map((s) => ({ value: s.id, label: `${s.label}, ${s.range}` }))} />
        </div>
      )}

      {detailed && (<>
        <div className="form-row">
          <Select label="Рівень від" value={rf.levelMin} onChange={(e) => { const v = Number(e.target.value); set({ levelMin: v, levelMax: Math.max(v, rf.levelMax) }); }} options={LEVELS.map((l) => ({ value: l.v, label: l.label }))} />
          <Select label="Рівень до" value={rf.levelMax} onChange={(e) => { const v = Number(e.target.value); set({ levelMax: v, levelMin: Math.min(v, rf.levelMin) }); }} options={LEVELS.map((l) => ({ value: l.v, label: l.label }))} />
        </div>

        <div className="field">
          <span className="field__label">Мова спілкування</span>
          <ChipGroup label="Мова спілкування" value={rf.langs} onChange={(v) => set({ langs: v })} options={LANGS.map((l) => ({ value: l.id, label: l.label }))} />
        </div>

        <div className="field">
          <span className="field__label">Мікрофон</span>
          <div className="seg-fit"><Segmented label="Мікрофон" value={f.mic} onChange={(v) => set({ mic: v })} options={[{ value: 'any', label: 'Не важливо' }, { value: 'required', label: 'Обовʼязково' }]} /></div>
        </div>

        <div className="field">
          <span className="field__label">Стиль гри · хоча б один</span>
          <ChipGroup label="Стиль гри" value={f.styles} onChange={(v) => set({ styles: v })} options={STYLES.slice(0, 7).map((s) => ({ value: s, label: s }))} />
        </div>

        <div className="stack switches">
          <Switch checked={f.onlineOnly} onChange={(v) => set({ onlineOnly: v })} label="Лише онлайн зараз" />
          <Switch checked={f.useAge} onChange={(v) => set({ useAge: v })} label="Фільтр за віком" />
          {f.useAge && (
            <div className="form-row">
              <Select label="Від" value={f.ageMin} onChange={(e) => set({ ageMin: Number(e.target.value), ageMax: Math.max(Number(e.target.value), f.ageMax) })} options={[13, 16, 18, 21, 25].map((n) => ({ value: n, label: `${n}` }))} />
              <Select label="До" value={f.ageMax} onChange={(e) => set({ ageMax: Number(e.target.value), ageMin: Math.min(Number(e.target.value), f.ageMin) })} options={[17, 20, 25, 30, 40, 99].map((n) => ({ value: n, label: n === 99 ? 'без обмежень' : `${n}` }))} />
            </div>
          )}
        </div>
      </>)}
    </div>
  );
}

export default function Search() {
  const { state, dispatch, players } = useStore();
  const f = state.filters;
  const { results, rf } = useMemo(() => search(players, f, state.me, state.blocked), [players, f, state.me, state.blocked]);
  const myGame = state.me.games.find((g) => g.id === f.game);

  return (
    <div className="page-wide search-page">
      <PageHeader eyebrow="Пошук команди" title={<>Кого <span className="hl">шукаємо?</span></>} />

      <div className="search-layout">
        <section className="search-form" aria-label="Параметри пошуку">
          <div className="search-form__top">
            <Segmented label="Режим пошуку" value={f.mode} onChange={(v) => dispatch({ type: 'filters', patch: { mode: v } })}
              options={[{ value: 'quick', label: 'Швидкий', icon: Zap }, { value: 'detailed', label: 'Детальний', icon: SlidersHorizontal }]} />
            <Button variant="ghost" icon={RotateCcw} onClick={() => dispatch({ type: 'filtersReset' })}>Скинути</Button>
          </div>
          <FilterControls />
        </section>

        <aside className="search-summary" aria-label="Підсумок запиту">
          <div className="search-summary__card sticky">
            <span className="eyebrow">Ваш запит</span>
            <div className="row gap-3"><GameBadge id={f.game} size="lg" /><div className="stack"><span className="t-h5">{gameById[f.game].name}</span><span className="t-caption muted">{f.gameMode === 'any' ? 'Будь-який режим' : f.gameMode}</span></div></div>
            <ul className="summary-list">
              <li><span>Рівень</span><b>{levelLabel(rf.levelMin)} – {levelLabel(rf.levelMax)}</b></li>
              <li><span>Мета</span><b>{f.goal === 'any' ? 'Будь-яка' : f.goal === 'ranked' ? 'Рейтингова' : 'Казуальна'}</b></li>
              <li><span>Коли</span><b>{f.when === 'now' ? 'Зараз' : f.when === 'evening' ? 'Сьогодні ввечері' : `${DAYS[f.pickDay]}, ${SLOTS.find((s) => s.id === f.pickSlot).label.toLowerCase()}`}</b></li>
              <li><span>Мови</span><b>{rf.langs.map((l) => l.toUpperCase()).join(', ')}</b></li>
              <li><span>Мікрофон</span><b>{f.mic === 'required' ? 'Обовʼязково' : 'Не важливо'}</b></li>
              <li><span>Стиль</span><b>{f.styles.length ? f.styles.join(', ') : 'Будь-який'}</b></li>
            </ul>
            {!myGame && <p className="t-caption muted">Гри немає у профілі — беремо середній рівень.</p>}
            <div className="summary-count" aria-live="polite">
              <span className="summary-count__n">{results.length}</span>
              <span className="t-body-s muted">{results.length === 1 ? 'гравець підходить' : results.length >= 2 && results.length <= 4 ? 'гравці підходять' : 'гравців підходить'}</span>
            </div>
            <Button size="lg" block arrow onClick={() => navigate('results')}>Показати</Button>
          </div>
        </aside>
      </div>
      <div className="mobile-cta">
        <Button size="lg" block icon={SearchIcon} onClick={() => navigate('results')}>{`Показати ${results.length} ${results.length === 1 ? 'гравця' : 'гравців'}`}</Button>
      </div>
    </div>
  );
}
