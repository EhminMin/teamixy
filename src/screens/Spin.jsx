import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Send, Sparkles } from 'lucide-react';
import { useStore, apiRequest } from '../state/store.jsx';
import { navigate } from '../lib/router.jsx';
import { Button, Modal, Alert, Tabs } from '../components/ui.jsx';
import { ItemCard } from '../components/cosmetics.jsx';
import { ITEMS, RARITY, RARITY_ORDER, ECONOMY, TYPES, itemById, rollItem, itemChance } from '../data/cosmetics.js';

const CARD = 140;          // ширина картки 132 + відступ 8 (як у Figma)
const WIN_INDEX = 42;      // позиція виграшу у стрічці
const REEL_LEN = 50;
const DURATION = 5200;

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const fillReel = (winner) => Array.from({ length: REEL_LEN }, (_, i) => (i === WIN_INDEX ? winner : rollItem().id));

function timeLeft(ms) {
  const h = Math.floor(ms / 3600e3), m = Math.ceil((ms % 3600e3) / 60e3);
  return h > 0 ? `${h} год ${m} хв` : `${m} хв`;
}

export default function Spin() {
  const { state, dispatch, toast, applyState } = useStore();
  const [reel, setReel] = useState(() => fillReel(rollItem().id));
  const [offset, setOffset] = useState(0);
  const [animate, setAnimate] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState(null); // { id, dup }
  const [tab, setTab] = useState('all');
  const box = useRef(null);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  // Стартова позиція: стрілка по центру картки №4
  useLayoutEffect(() => { const w = box.current?.clientWidth || 600; setOffset(Math.max(0, 3 * CARD + 66 - w / 2)); }, []);

  const nextFree = state.lastFreeSpin ? state.lastFreeSpin + ECONOMY.freeEveryH * 3600e3 : 0;
  const freeReady = Date.now() >= nextFree;
  const canPay = state.coins >= ECONOMY.spinCost;

  const start = async (free) => {
    if (spinning) return;
    if (!free && !canPay) return;
    setSpinning(true); setResult(null);
    let r;
    try {
      r = await apiRequest('POST', '/spin', { free }); // предмет випадає на сервері
    } catch (e) {
      setSpinning(false);
      toast({ kind: 'error', title: 'Спроба не вдалася', text: e.message });
      return;
    }
    const items = fillReel(r.item);
    // 1) Без анімації повертаємо стрічку на початок
    setAnimate(false); setOffset(0); setReel(items);
    const w = box.current?.clientWidth || 600;
    const jitter = Math.round((Math.random() - 0.5) * 90);
    const target = WIN_INDEX * CARD + 66 - w / 2 + jitter;
    const ms = reduced() ? 0 : DURATION;
    // 2) На наступному кадрі — плавне прокручування до виграшу
    requestAnimationFrame(() => requestAnimationFrame(() => { setAnimate(!reduced()); setOffset(target); }));
    timer.current = setTimeout(() => {
      applyState(r.state);
      setSpinning(false);
      setResult({ id: r.item, dup: r.dup });
    }, ms + 150);
  };

  const equip = () => {
    dispatch({ type: 'equip', item: result.id });
    toast({ kind: 'success', title: 'Одягнено', text: `${itemById[result.id].name} — уже у вашому профілі.` });
    setResult(null);
  };

  const owned = useMemo(() => new Set(state.inventory), [state.inventory]);
  const shown = ITEMS.filter((i) => tab === 'all' || i.type === tab);
  const ownedCount = ITEMS.filter((i) => owned.has(i.id)).length;

  return (
    <div className="spin-page">
      <div className="me-head__titles spin-head">
        <span className="eyebrow">Рулетка</span>
        <h1 className="me-head__title">Вибий собі <span className="hl">стиль</span></h1>
      </div>

      <div className="spin-layout">
        <div className="spin-main">
          <section className="spin-reel-sec" aria-labelledby="reel-t">
            <h2 id="reel-t" className="sr-only">Рулетка предметів</h2>
            <div className="reel" ref={box} aria-hidden="true">
              <span className="reel__pin" />
              <div className="reel__track" style={{ transform: `translateX(${-offset}px)`, transition: animate ? `transform ${DURATION}ms cubic-bezier(.12,.72,.12,1)` : 'none' }}>
                {reel.map((id, i) => <ItemCard key={i} id={id} className={i === WIN_INDEX && result ? 'is-win' : ''} />)}
              </div>
            </div>
            <div className="spin-actions">
              <Button variant="gold" size="lg" icon={Sparkles} disabled={!freeReady || spinning} onClick={() => start(true)}>
                {freeReady ? 'Безкоштовна спроба' : `Наступна через ${timeLeft(nextFree - Date.now())}`}
              </Button>
              <Button size="lg" arrow disabled={!canPay || spinning} loading={false} onClick={() => start(false)}>
                {spinning ? 'Крутимо…' : `Крутити · ${ECONOMY.spinCost}`}
              </Button>
              <span className="sr-only" aria-live="polite">{spinning ? 'Рулетка крутиться' : result ? `Випало: ${itemById[result.id].name}` : ''}</span>
            </div>
            {!canPay && !freeReady && <Alert tone="info">Не вистачає монет. Залиште відгук після гри — це +{ECONOMY.review}.</Alert>}
          </section>

          <section className="spin-coll" aria-labelledby="inv-t">
            <div className="spin-coll__head">
              <h2 id="inv-t">Колекція <span className="hl">{ownedCount}/{ITEMS.length}</span></h2>
              <Button variant="secondary" size="sm" icon={Sparkles} onClick={() => navigate('me-look')}>Мої прикраси</Button>
            </div>
            <Tabs label="Тип предметів" value={tab} onChange={setTab}
              tabs={[{ value: 'all', label: 'Усе' }, ...Object.entries(TYPES).map(([v, t]) => ({ value: v, label: t.plural }))]} />
            <div className="spin-grid">
              {shown.map((i) => {
                const has = owned.has(i.id);
                const on = state.look[i.type] === i.id;
                return (
                  <ItemCard key={i.id} id={i.id} owned={has} equipped={on} as="button" type="button"
                    disabled={!has} aria-pressed={on}
                    aria-label={`${i.name}, ${TYPES[i.type].label}, ${RARITY[i.rarity].label}${has ? (on ? ', одягнено' : ', натисніть, щоб одягнути') : ', ще не вибито'}`}
                    onClick={has ? () => dispatch({ type: 'equip', item: on ? null : i.id, slot: i.type }) : undefined} />
                );
              })}
            </div>
          </section>
        </div>

        <aside className="spin-side">
          <section className="card spin-odds" aria-labelledby="odds-t">
            <h2 id="odds-t" className="spin-side__h">Шанси</h2>
            <ul className="odds">
              {RARITY_ORDER.map((r) => (
                <li key={r} className={`r-${r}`}>
                  <span className="odds__label">{RARITY[r].label}</span>
                  <span className="odds__bar"><i style={{ width: `${RARITY[r].weight}%` }} /></span>
                  <b className="t-num">{RARITY[r].weight}%</b>
                </li>
              ))}
            </ul>
            <p className="spin-side__note">Кожен предмет рідкості — рівний шанс. Повтор → +{ECONOMY.duplicate} монет.</p>
          </section>
          <section className="card spin-earn" aria-labelledby="earn-t">
            <h2 id="earn-t" className="spin-side__h">Як заробити</h2>
            <ul className="earn">
              <li>Щоденна спроба<b>FREE</b></li>
              <li>Відгук після гри<b>+{ECONOMY.review}</b></li>
              <li>Повтор предмета<b>+{ECONOMY.duplicate}</b></li>
            </ul>
            <p className="spin-side__note">Монети внутрішні: не купуються й не виводяться.</p>
          </section>
        </aside>
      </div>

      <Modal open={!!result} onClose={() => setResult(null)} title="Новий предмет"
        footer={<>
          <Button variant="ghost" icon={RotateCcw} disabled={!canPay} onClick={() => { setResult(null); start(false); }}>{canPay ? `Ще раз · ${ECONOMY.spinCost}` : 'Не вистачає монет'}</Button>
          {result && !result.dup && <Button onClick={equip} arrow>Одягнути</Button>}
          {result?.dup && <Button onClick={() => setResult(null)}>Ок</Button>}
        </>}>
        {result && (
          <div className={`win r-${itemById[result.id].rarity}`}>
            <span className="win__label">{result.dup ? 'Повтор!' : RARITY[itemById[result.id].rarity].label}</span>
            <ItemCard id={result.id} />
            <p className="t-body-s muted">{result.dup ? `Уже є в колекції — +${ECONOMY.duplicate} монет.` : `Шанс: ${itemChance(itemById[result.id]).toFixed(1)}%`}</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
