import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SlidersHorizontal, ArrowLeft, X } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { navigate, goBack } from '../lib/router.jsx';
import { gameById, levelLabel, DAYS, SLOTS, langShort } from '../data/demo.js';
import { search, sortResults, DEFAULT_FILTERS } from '../lib/logic.js';
import { Button, EmptyState, GameBadge, Modal, Select, Skeleton, Segmented } from '../components/ui.jsx';
import { PlayerCard } from '../components/player.jsx';
import { FilterControls } from './Search.jsx';

const SUGGEST_LABEL = {
  level: 'Розширити рівень', goal: 'Будь-яка мета', langs: 'Будь-яка з мов', mic: 'Мікрофон не обовʼязково', when: 'Будь-який час сьогодні',
  styles: 'Без фільтра стилю', minRep: 'Будь-яка репутація', onlineOnly: 'Не лише онлайн', age: 'Без фільтра віку', gameMode: 'Будь-який режим',
};

export default function Results() {
  const { state, dispatch, players } = useStore();
  const f = state.filters;
  const [sort, setSort] = useState('fit');
  const [sheet, setSheet] = useState(false);
  const [loading, setLoading] = useState(true);
  const first = useRef(true);

  const { results, suggestions, rf } = useMemo(() => search(players, f, state.me, state.blocked), [players, f, state.me, state.blocked]);
  const list = sortResults(results, sort);

  // Імітація завантаження при зміні запиту (skeleton 600 мс)
  const sig = JSON.stringify(f);
  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), first.current ? 700 : 450);
    first.current = false;
    return () => clearTimeout(t);
  }, [sig]);

  const set = (patch) => dispatch({ type: 'filters', patch });
  const relax = (key, key2) => {
    if (key2) { relaxOne(key); setTimeout(() => relaxOne(key2)); return; }
    relaxOne(key);
  };
  const relaxOne = (key) => {
    const patch = {
      level: { levelMin: 1, levelMax: 5 }, goal: { goal: 'any' }, langs: { langs: ['uk', 'en', 'pl', 'de'] }, mic: { mic: 'any' },
      when: { when: 'pick', pickSlot: 'night' }, styles: { styles: [] }, minRep: { minRep: 0 }, onlineOnly: { onlineOnly: false }, age: { useAge: false }, gameMode: { gameMode: 'any' },
    }[key];
    if (key === 'when') { set({ when: f.when === 'now' ? 'evening' : 'now' }); return; }
    set(patch);
  };

  // Активні фільтри як знімні чіпи
  const chips = [];
  if (f.goal !== 'any') chips.push({ k: 'goal', label: f.goal === 'ranked' ? 'Рейтингова' : 'Казуальна', off: { goal: 'any' } });
  chips.push({ k: 'when', label: f.when === 'now' ? 'Зараз' : f.when === 'evening' ? 'Сьогодні ввечері' : `${DAYS[f.pickDay]}, ${SLOTS.find((s) => s.id === f.pickSlot).label.toLowerCase()}`, off: null });
  if (!(rf.levelMin === 1 && rf.levelMax === 5)) chips.push({ k: 'level', label: `Рівень: ${levelLabel(rf.levelMin)}–${levelLabel(rf.levelMax)}`, off: { levelMin: 1, levelMax: 5 } });
  if (rf.langs.length < 4) chips.push({ k: 'langs', label: `Мови: ${rf.langs.map(langShort).join(', ')}`, off: { langs: ['uk', 'en', 'pl', 'de'] } });
  if (f.mic === 'required') chips.push({ k: 'mic', label: 'З мікрофоном', off: { mic: 'any' } });
  if (f.mode === 'detailed') {
    if (f.gameMode !== 'any') chips.push({ k: 'gm', label: f.gameMode, off: { gameMode: 'any' } });
    f.styles.forEach((s) => chips.push({ k: 's' + s, label: s, off: { styles: f.styles.filter((x) => x !== s) } }));
    if (f.minRep) chips.push({ k: 'rep', label: `Репутація від ${f.minRep}★`, off: { minRep: 0 } });
    if (f.onlineOnly) chips.push({ k: 'on', label: 'Лише онлайн', off: { onlineOnly: false } });
    if (f.useAge) chips.push({ k: 'age', label: `Вік ${f.ageMin}–${f.ageMax === 99 ? '…' : f.ageMax}`, off: { useAge: false } });
  }

  return (
    <div className="page-wide results-page">
        <Button variant="ghost" size="xs" icon={ArrowLeft} className="back-btn" onClick={() => goBack('search')}>Змінити пошук</Button>
        <div className="results-title">
          <div className="row gap-3" style={{ minWidth: 0 }}>
            <GameBadge id={f.game} size="lg" />
            <div className="stack" style={{ minWidth: 0 }}>
              <h1 className="t-h2">{gameById[f.game].name}</h1>
              <p className="t-body-s muted" aria-live="polite">{loading ? 'Шукаємо гравців…' : `${list.length} ${list.length === 1 ? 'гравець' : list.length >= 2 && list.length <= 4 ? 'гравці' : 'гравців'} · ${f.mode === 'quick' ? 'швидкий пошук' : 'детальний пошук'}`}</p>
            </div>
          </div>
          <div className="row gap-3 results-tools">
            <Button variant="secondary" icon={SlidersHorizontal} className="only-mobile" onClick={() => setSheet(true)}>Фільтри</Button>
            <label className="sort">
              <span className="t-body-s muted hide-sm">Сортувати:</span>
              <select className="select" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Сортування результатів">
                <option value="fit">За збігом</option>
                <option value="rep">За репутацією</option>
                <option value="online">Спершу онлайн</option>
              </select>
            </label>
          </div>
        </div>
        <div className="active-filters" aria-label="Активні фільтри">
          {chips.map((c) => c.off ? (
            <span key={c.k} className="chip chip--removable">{c.label}<button type="button" className="chip__x" aria-label={`Прибрати фільтр: ${c.label}`} onClick={() => set(c.off)}><X size={14} aria-hidden="true" /></button></span>
          ) : <span key={c.k} className="chip chip--fixed" title="Змінюється в пошуку">{c.label}</span>)}
        </div>

      <div className="results-layout">
        <aside className="results-filters" aria-label="Уточнити фільтри">
          <div className="results-filters__head">
            <span className="t-h5">Уточнити</span>
            <Segmented block label="Режим" value={f.mode} onChange={(v) => set({ mode: v })} options={[{ value: 'quick', label: 'Швидкий' }, { value: 'detailed', label: 'Детальний' }]} />
          </div>
          <FilterControls compact />
        </aside>

        <section aria-label="Результати пошуку" aria-busy={loading}>
          {loading ? (
            <div className="cards-grid cards-grid--results">{[0, 1, 2, 3].map((i) => (
              <div key={i} className="card card--pad-sm stack gap-4">
                <div className="row gap-3"><Skeleton w={52} h={52} r={16} /><div className="stack gap-2 grow"><Skeleton w="60%" /><Skeleton w="35%" h={12} /></div></div>
                <Skeleton w="70%" h={24} /><Skeleton h={12} /><Skeleton w="80%" h={12} /><Skeleton h={40} r={10} />
              </div>))}
            </div>
          ) : list.length ? (
            <div className="cards-grid cards-grid--results">{list.map((r, i) => (
              <div key={r.player.id} className="stagger" style={{ animationDelay: `${Math.min(i, 6) * 40}ms` }}><PlayerCard {...r} game={f.game} /></div>
            ))}</div>
          ) : (
            <div className="empty-card">
              <EmptyState art="search" title="Нікого не знайдено" text="З такими фільтрами зараз немає гравців. Послабте одну умову — ми підказали, що дасть найбільше результатів.">
                {suggestions.slice(0, 1).map((s) => (
                  <Button key={s.key + (s.key2 || '')} variant="secondary" onClick={() => relax(s.key, s.key2)}>{SUGGEST_LABEL[s.key]}{s.key2 ? ` + ${SUGGEST_LABEL[s.key2].toLowerCase()}` : ''} <span className="btn__gain">+{s.gain}</span></Button>
                ))}
                <Button variant="ghost" onClick={() => dispatch({ type: 'filtersReset' })}>Скинути всі фільтри</Button>
              </EmptyState>
            </div>
          )}
          {!loading && list.length > 0 && list.length < 3 && suggestions.length > 0 && (
            <div className="row wrap gap-2 more-hint">
              <span className="t-body-s muted">Більше варіантів:</span>
              {suggestions.slice(0, 2).map((s) => <Button key={s.key + (s.key2 || '')} size="sm" variant="secondary" onClick={() => relax(s.key, s.key2)}>{SUGGEST_LABEL[s.key]}{s.key2 ? ` + ${SUGGEST_LABEL[s.key2].toLowerCase()}` : ''} (+{s.gain})</Button>)}
            </div>
          )}
        </section>
      </div>

      <Modal open={sheet} onClose={() => setSheet(false)} title="Фільтри" description={`${list.length} гравців підходять`}
        footer={<><Button variant="ghost" onClick={() => dispatch({ type: 'filtersReset' })}>Скинути</Button><Button onClick={() => setSheet(false)}>Показати {list.length}</Button></>}>
        <div className="stack gap-4">
          <Segmented block label="Режим" value={f.mode} onChange={(v) => set({ mode: v })} options={[{ value: 'quick', label: 'Швидкий' }, { value: 'detailed', label: 'Детальний' }]} />
          <FilterControls compact />
        </div>
      </Modal>
    </div>
  );
}
