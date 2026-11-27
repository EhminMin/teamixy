import React, { useEffect, useRef, useState } from 'react';
import { Send, Search, Bookmark, Check, X as XIcon, ArrowRight, Zap } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { PLAYERS } from '../data/demo.js';
import { fitFor, resolvedFilters, reputation, DEFAULT_FILTERS } from '../lib/logic.js';
import { Avatar, Button, ChipGroup, EmptyState, GameBadge, IconButton, MatchMeter, RankBadge, Segmented, Skeleton, Stars, Status, Switch, Tag, TextInput, Alert, Tabs, Checkbox, RepBar, MicIcon, Modal } from '../components/ui.jsx';
import { PageHeader } from '../components/layout.jsx';
import { ME_DEFAULT } from '../data/demo.js';

/* ---------- WCAG ---------- */
function hexToRgb(h) {
  const m = h.trim().replace('#', '');
  const v = m.length === 3 ? m.split('').map((c) => c + c).join('') : m;
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16));
}
function lum([r, g, b]) {
  const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
export function contrast(a, b) {
  const [x, y] = [lum(hexToRgb(a)), lum(hexToRgb(b))].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

const PAIRS = [
  ['--text', '--bg', 'Основний текст / фон сторінки', 'text'],
  ['--text', '--surface', 'Основний текст / картка', 'text'],
  ['--text-2', '--surface', 'Другорядний текст / картка', 'text'],
  ['--text-3', '--surface-2', 'Плейсхолдер / поле вводу', 'text'],
  ['--text-3', '--bg', 'Підписи (caption) / фон', 'text'],
  ['--accent-text', '--surface', 'Посилання / картка', 'text'],
  ['--accent-text', '--bg', 'Посилання / фон', 'text'],
  ['--on-accent', '--accent', 'Текст основної кнопки', 'text'],
  ['--on-accent', '--accent-hover', 'Кнопка: hover', 'text'],
  ['--on-accent', '--accent-pressed', 'Кнопка: pressed', 'text'],
  ['--on-danger', '--danger-fill', 'Кнопка «небезпечна дія»', 'text'],
  ['--success', '--surface', 'Текст успіху', 'text'],
  ['--warning', '--surface', 'Текст попередження', 'text'],
  ['--error', '--surface', 'Текст помилки', 'text'],
  ['--info', '--surface', 'Інформаційний текст', 'text'],
  ['--success', '--success-soft', 'Тег успіху на тонованому фоні', 'text'],
  ['--error', '--error-soft', 'Тег помилки на тонованому фоні', 'text'],
  ['--warning', '--warning-soft', 'Тег попередження на тонованому фоні', 'text'],
  ['--accent-text', '--accent-soft', 'Тег «Рейтингова» / активний чіп', 'text'],
  ['--secondary', '--surface', 'Вторинний акцент (ранг)', 'text'],
  ['--border-strong', '--surface-2', 'Межа поля вводу', 'ui'],
  ['--focus', '--bg', 'Кільце фокусу', 'ui'],
  ['--star', '--surface', 'Зірка рейтингу (іконка)', 'ui'],
  ['--accent-ui', '--surface', 'Сегмент «збігу», розклад, перемикач, підкреслення вкладки', 'ui'],
];

const FIXES = [
  ['Light', 'Тег успіху (12 px)', '#15803D / #E6F6EC', '4.48', '#15803D / #F0FAF3', '4.70', 'Світліший фон success-soft'],
  ['Light', 'Тег помилки (12 px)', '#DC2626 / #FDECEC', '4.23', '#C81E1E / #FDECEC', '5.02', 'Глибший червоний для токена error'],
  ['Light', 'Сегменти шкали збігу, клітинки розкладу, перемикач', '#06B6D4 / #FFFFFF', '2.43', '#0891B2 / #FFFFFF', '3.68', 'Новий токен accent-ui для нетекстових індикаторів'],
  ['Light', 'Посилання', '#06B6D4 / #FFFFFF', '2.43', '#0E7490 / #FFFFFF', '5.36', 'cyan-500 залишено для заливок; для тексту — cyan-700'],
  ['Light', 'Текст на основній кнопці', '#FFFFFF / #06B6D4', '2.43', '#04222B / #06B6D4', '6.82', 'Білий текст замінено на темний «ink»'],
  ['Light', 'Підписи (caption)', '#94A3B8 / #FFFFFF', '2.56', '#5F7383 / #FFFFFF', '4.92', 'Затемнено нейтральний відтінок'],
  ['Light', 'Текст успіху', '#22C55E / #FFFFFF', '2.28', '#15803D / #FFFFFF', '5.02', 'Взято глибший зелений'],
  ['Light', 'Межа поля вводу', '#DDE3E5 / #F6F8F8', '1.23', '#7A8A93 / #F6F8F8', '3.35', 'Окремий токен border-strong для інтерактивних меж'],
  ['Dark', 'Межа поля вводу', '#56636C / #181C1F', '2.77', '#62707A / #181C1F', '3.36', 'Світліший border-strong у новій палітрі'],
  ['Light', 'Межа основної кнопки на білому', 'cyan-400 без рамки', '1.81', 'рамка #0891B2', '3.68', 'Додано 1px рамку accent-border'],
  ['Обидві', 'Кнопка: pressed', '#04181D / #0891B2', '4.94', '#04181D / #06B6D4', '7.50', 'Pressed — cyan-500 замість cyan-600'],
];

function ThemePanel({ theme, children }) {
  return <div data-theme={theme} className="theme-panel">{children}</div>;
}

function useTokenValues(ref, names, dep) {
  const [vals, setVals] = useState({});
  useEffect(() => {
    if (!ref.current) return;
    const cs = getComputedStyle(ref.current);
    setVals(Object.fromEntries(names.map((n) => [n, cs.getPropertyValue(n).trim()])));
  }, [dep]);
  return vals;
}

const SWATCHES = [
  ['Фон', ['--bg', '--surface', '--surface-2', '--surface-3']],
  ['Текст', ['--text', '--text-2', '--text-3']],
  ['Межі', ['--border', '--border-strong']],
  ['Primary (cyan)', ['--accent', '--accent-hover', '--accent-pressed', '--accent-text', '--accent-ui', '--on-accent', '--focus']],
  ['Secondary та рейтинг', ['--secondary', '--star']],
  ['Семантичні', ['--success', '--warning', '--error', '--info']],
];
const ALL_TOKENS = [...new Set([...SWATCHES.flatMap(([, t]) => t), ...PAIRS.flatMap(([a, b]) => [a, b]), '--danger-fill', '--on-danger', '--surface'])];

function Palette({ theme }) {
  const ref = useRef(null);
  const vals = useTokenValues(ref, ALL_TOKENS, theme);
  return (
    <ThemePanel theme={theme}>
      <div ref={ref} className="ds-palette">
        <div className="row between"><span className="t-h5">{theme === 'dark' ? 'Dark' : 'Light'}</span><Tag tone="accent">data-theme="{theme}"</Tag></div>
        {SWATCHES.map(([group, toks]) => (
          <div key={group} className="stack gap-2">
            <span className="t-h6">{group}</span>
            <div className="ds-swatches">
              {toks.map((t) => (
                <div key={t} className="ds-swatch">
                  <span className="ds-swatch__chip" style={{ background: `var(${t})` }} />
                  <span className="t-caption" style={{ fontWeight: 600 }}>{t.replace('--', '')}</span>
                  <span className="t-caption muted t-num">{(vals[t] || '').toUpperCase()}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </ThemePanel>
  );
}

function ContrastTable() {
  const lref = useRef(null), dref = useRef(null);
  const l = useTokenValues(lref, ALL_TOKENS, 'l');
  const d = useTokenValues(dref, ALL_TOKENS, 'd');
  const toHex = (v, base) => {
    if (v.startsWith('#')) return v;
    const m = v.match(/[\d.]+/g); if (!m || !base) return null;
    const [r, g, bl, al] = m.map(Number); const bb = hexToRgb(base);
    return '#' + [r, g, bl].map((c, i) => Math.round(al * c + (1 - al) * bb[i]).toString(16).padStart(2, '0')).join('');
  };
  const cell = (vals, a, rawB, type) => {
    if (!vals[a] || !vals[rawB] || !vals[a].startsWith('#')) return <td>—</td>;
    const b2 = toHex(vals[rawB], vals['--surface']); if (!b2) return <td>—</td>;
    const valsB = { ...vals, [rawB]: b2 }; const b = rawB; vals = valsB;
    const c = contrast(vals[a], vals[b]);
    const need = type === 'ui' ? 3 : 4.5;
    return <td><span className="row gap-2"><span className="ds-pair" style={{ background: vals[b], color: vals[a] }}>Aa</span><b className="t-num">{c.toFixed(2)}</b>{c >= need ? <Tag tone="success" icon={Check}>AA</Tag> : <Tag tone="error" icon={XIcon}>&lt; {need}</Tag>}</span></td>;
  };
  return (
    <>
      <div data-theme="light" ref={lref} hidden /><div data-theme="dark" ref={dref} hidden />
      <div className="table-wrap">
        <table className="ds-table">
          <thead><tr><th>Пара (токени)</th><th>Де використовується</th><th>Норма</th><th>Light</th><th>Dark</th></tr></thead>
          <tbody>
            {PAIRS.map(([a, b, where, type]) => (
              <tr key={a + b}><td><code>{a.slice(2)}</code> / <code>{b.slice(2)}</code></td><td>{where}</td><td className="t-num">{type === 'ui' ? '3:1 (UI)' : '4.5:1'}</td>{cell(l, a, b, type)}{cell(d, a, b, type)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

const TYPE = [
  ['Display', 't-display', 'Rubik Black + контур', '64 / 38', '68 / 42', 900, 'Hero-заголовок («титри» з чорним контуром і тінню)'],
  ['Stat', 't-stat', 'Rubik Black', '64 / 40', '64 / 42', 900, 'Великі цифри, HUD-лічильник монет'],
  ['H1', 't-h1', 'Rubik Black + контур', '52 / 36', '56 / 40', 900, 'Заголовок сторінки'],
  ['H2', 't-h2', 'Rubik Black + контур', '38 / 30', '42 / 34', 900, 'Заголовки секцій, «Місію пройдено!»'],
  ['H3', 't-h3', 'Rubik Black', '24 / 21', '28 / 26', 900, 'Підзаголовки, нік у профілі'],
  ['H4', 't-h4', 'Onest', '18', '24', 700, 'Заголовки карток'],
  ['H5', 't-h5', 'Onest', '16', '22', 700, 'Нікнейм у картці, назва гри'],
  ['Eyebrow', 'eyebrow', 'Oswald Bold', '13', '16', 700, 'Скошений cyan-стікер (uppercase, +10%)'],
  ['HUD / меню', 'label-hud', 'Oswald Bold', '13–15', '16–20', 700, 'Навігація, кнопки, вкладки, підписи (titles)'],
  ['Body L', 't-body-l', 'Onest', '18', '28', 400, 'Лід-абзаци'],
  ['Body', 't-body', 'Onest', '16', '24', 400, 'Основний текст, чат, поля вводу'],
  ['Body S', 't-body-s', 'Onest', '14', '20', 400, 'Вторинний текст, повідомлення'],
  ['Caption', 't-caption', 'Onest', '12', '16', 500, 'Метадані, час повідомлень, бейджі'],
];

export default function System() {
  const { toast } = useStore();
  const [chips, setChips] = useState(['Командний']);
  const [seg, setSeg] = useState('quick');
  const [sw, setSw] = useState(true);
  const [cb, setCb] = useState(true);
  const [tab, setTab] = useState('a');
  const [modal, setModal] = useState(false);
  const p = PLAYERS[0];
  const fit = fitFor(p, resolvedFilters(DEFAULT_FILTERS, ME_DEFAULT));

  return (
    <div className="container stack gap-8 ds">
      <PageHeader eyebrow="Teamixy Design System" title="Дизайн-система"  />

      <nav className="ds-toc card card--pad-sm" aria-label="Зміст дизайн-системи">
        {[['concept', 'Концепція'], ['color', 'Колір'], ['contrast', 'Контраст'], ['type', 'Типографіка'], ['space', 'Сітка й відступи'], ['comp', 'Компоненти'], ['patterns', 'UI-патерни'], ['motion', 'Мікровзаємодії']].map(([id, l]) => (
          <a key={id} href="#system" onClick={(e) => { e.preventDefault(); document.getElementById('ds-' + id)?.scrollIntoView({ behavior: 'smooth' }); }}>{l}</a>
        ))}
      </nav>

      {/* Концепція */}
      <section id="ds-concept" className="stack gap-4">
        <h2 className="t-h2">01 · Візуальна концепція «Los Santos Nights»</h2>
        <p className="t-body-l muted ds-lead">Настрій GTA San Andreas без логотипів і шрифтів гри: вечірнє місто з пагорбами, пальмами й смогом, важкі заголовки-«титри» з чорним контуром, HUD-лічильник монет, зірки репутації як рівень розшуку, «Місію пройдено!» після відгуку. <b>Cyan — головний колір</b>: стікери, кнопки, підкреслення, тіні, біжуча стрічка. Сигнатура — <b>сегментна шкала збігу</b>.</p>
        <div className="ds-keywords">
          {[
            ['Швидкий', 'Головна дія «Знайти гравців» завжди одна й cyan; швидкий режим за замовчуванням; skeleton замість порожнього екрана.'],
            ['Надійний', 'Репутація й теги відгуків видно в картці; спокійні графітові нейтралі; чіткі стани помилок і підтверджень.'],
            ['Командний', 'Круглі аватари з рамками, підписи й банери, чат Світ/Регіон/Країна і приватні повідомлення.'],
            ['Точний', 'Сітка 12/8/4, крок відступів 4 px, табличні цифри, сегментні шкали замість розмитих відсотків.'],
          ].map(([k, v]) => <div key={k} className="card card--pad-sm stack gap-2"><span className="t-h4 accent">{k}</span><p className="t-body-s muted">{v}</p></div>)}
        </div>
      </section>

      {/* Колір */}
      <section id="ds-color" className="stack gap-4">
        <h2 className="t-h2">02 · Колір і теми</h2>
        <p className="t-body muted">Два рівні токенів: примітиви (<code>cyan-500</code>, <code>graphite-850</code>) → семантичні (<code>accent</code>, <code>surface</code>, <code>text-2</code>). Компоненти використовують лише семантичні токени, тому тема перемикається зміною атрибута <code>data-theme</code> на <code>&lt;html&gt;</code>.</p>
        <div className="ds-two"><Palette theme="light" /><Palette theme="dark" /></div>
      </section>

      {/* Контраст */}
      <section id="ds-contrast" className="stack gap-4">
        <h2 className="t-h2">03 · Перевірка контрасту (WCAG 2.1 AA)</h2>
        <p className="t-body muted">Значення обчислюються наживо з поточних токенів за формулою відносної яскравості WCAG.</p>
        <ContrastTable />
        <h3 className="t-h4">Виправлення «було / стало»</h3>
        <div className="table-wrap">
          <table className="ds-table">
            <thead><tr><th>Тема</th><th>Пара</th><th>Було</th><th>Контраст</th><th>Стало</th><th>Контраст</th><th>Рішення</th></tr></thead>
            <tbody>{FIXES.map((r) => <tr key={r[1] + r[0]}>{r.map((c, i) => <td key={i} className={i === 3 ? 'bad t-num' : i === 5 ? 'good t-num' : undefined}>{c}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </section>

      {/* Типографіка */}
      <section id="ds-type" className="stack gap-4">
        <h2 className="t-h2">04 · Типографіка</h2>
        <p className="t-body muted">Одна гарнітура — <b>Onest</b> (повна підтримка української). Заголовки — ExtraBold 800 зі щільним трекінгом (−3.5%), текст — Regular. Основний текст на мобільному — 16 px.</p>
        <div className="table-wrap">
          <table className="ds-table ds-type">
            <thead><tr><th>Стиль</th><th>Шрифт</th><th>Розмір, px (desktop / mobile)</th><th>Line height, px</th><th>Жирність</th><th>Де використовується</th></tr></thead>
            <tbody>{TYPE.map(([n, cls, f, s, lh, w, use]) => (
              <tr key={n}><td><span className={cls} style={{ fontSize: Math.min(parseInt(s), 28) }}>{n}</span></td><td>{f}</td><td className="t-num">{s}</td><td className="t-num">{lh}</td><td className="t-num">{w}</td><td>{use}</td></tr>
            ))}</tbody>
          </table>
        </div>
      </section>

      {/* Сітка й відступи */}
      <section id="ds-space" className="stack gap-4">
        <h2 className="t-h2">05 · Сітка, відступи, форма</h2>
        <div className="ds-grid-specs">
          {[['Desktop ≥ 1024', '12 колонок', 'gutter 24', 'margin 32', 'max 1240'], ['Tablet 600–1023', '8 колонок', 'gutter 16', 'margin 24', ''], ['Mobile < 600', '4 колонки', 'gutter 16', 'margin 16', '+ таб-бар 64']].map(([n, c, g, m, x]) => (
            <div key={n} className="card card--pad-sm stack gap-3">
              <span className="t-h5">{n}</span>
              <div className="ds-cols" style={{ '--n': parseInt(c) }}>{Array.from({ length: parseInt(c) }).map((_, i) => <i key={i} />)}</div>
              <span className="t-caption muted">{c} · {g} · {m}{x ? ' · ' + x : ''}</span>
            </div>
          ))}
        </div>
        <div className="card card--pad stack gap-3">
          <span className="t-h6">Шкала відступів (крок 4 px)</span>
          <div className="ds-space">{[4, 8, 12, 16, 24, 32, 48, 64].map((s, i) => <div key={s} className="stack gap-1"><i style={{ width: s, height: s }} /><span className="t-caption t-num">{s}</span><span className="t-caption muted">space-{[1, 2, 3, 4, 6, 8, 12, 16][i]}</span></div>)}</div>
        </div>
        <div className="ds-shapes">
          {[['radius-xs', 6, 'Теги, бейджі'], ['radius-sm', 10, 'Кнопки, поля'], ['radius-md', 16, 'Картки'], ['radius-lg', 24, 'Модальні, hero']].map(([n, r, u]) => (
            <div key={n} className="card card--pad-sm stack gap-2"><span className="ds-radius" style={{ borderRadius: r }} /><b className="t-body-s">{n} · {r}px</b><span className="t-caption muted">{u}</span></div>
          ))}
          {[['shadow-1', 'Картки в спокої'], ['shadow-2', 'Hover карток'], ['shadow-3', 'Модальні, меню, тости']].map(([n, u]) => (
            <div key={n} className="card card--pad-sm stack gap-2"><span className="ds-radius" style={{ boxShadow: `var(--${n})`, background: 'var(--surface)' }} /><b className="t-body-s">{n}</b><span className="t-caption muted">{u}</span></div>
          ))}
        </div>
      </section>

      {/* Компоненти */}
      <section id="ds-comp" className="stack gap-6">
        <h2 className="t-h2">06 · Компоненти та стани</h2>

        <div className="card card--pad stack gap-4">
          <div className="row between wrap gap-2"><h3 className="t-h4">Button</h3><span className="t-caption muted">primary · secondary · ghost · text · danger · sm / md / lg</span></div>
          <div className="table-wrap">
            <table className="ds-states">
              <thead><tr><th /><th>default</th><th>hover</th><th>pressed</th><th>focus</th><th>disabled</th><th>loading</th></tr></thead>
              <tbody>
                {['primary', 'secondary', 'ghost', 'danger'].map((v) => (
                  <tr key={v}><th>{v}</th>
                    <td><Button variant={v}>Запросити</Button></td>
                    <td><Button variant={v} className="is-hover">Запросити</Button></td>
                    <td><Button variant={v} className="is-pressed">Запросити</Button></td>
                    <td><Button variant={v} className="is-focus">Запросити</Button></td>
                    <td><Button variant={v} disabled>Запросити</Button></td>
                    <td><Button variant={v} loading>Запросити</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="row wrap gap-3"><Button size="sm" icon={Send}>Small</Button><Button icon={Send}>Medium</Button><Button size="lg" icon={Search}>Large</Button><Button variant="text" iconRight={ArrowRight}>Text</Button><IconButton icon={Bookmark} label="Icon button" outlined /></div>
          <DoDont dos={['Одна primary-кнопка на екран або картку — головна дія', 'Дієслово в підписі: «Запросити», «Надіслати відгук»', 'Під час запиту — стан loading, повторне натискання заблоковане']}
            donts={['Дві cyan-кнопки поруч з однаковою вагою', 'Підписи «ОК», «Так» без контексту', 'Червона danger-кнопка для звичайного «Скасувати»']} />
        </div>

        <div className="card card--pad stack gap-4">
          <div className="row between wrap gap-2"><h3 className="t-h4">Input</h3><span className="t-caption muted">label · hint · error · counter · icon</span></div>
          <div className="ds-inputs">
            <TextInput label="Default" placeholder="maks_fps" value="" onChange={() => {}} hint="Підказка під полем" />
            <TextInput label="Hover" className="input is-hover" value="maks_fps" onChange={() => {}} />
            <TextInput label="Focus" className="input is-focus" value="maks_fps" onChange={() => {}} />
            <TextInput label="Error" value="ma" onChange={() => {}} error="Мінімум 3 символи" />
            <TextInput label="Disabled" value="maks_fps" disabled onChange={() => {}} />
            <TextInput label="З іконкою" icon={Search} placeholder="Пошук гравця" value="" onChange={() => {}} />
          </div>
          <DoDont dos={['Видимий label над полем (не лише placeholder)', 'Помилка — під полем, з іконкою і поясненням, як виправити', 'Перевірка на blur і при надсиланні; кирилиця ґ, є, і, ї приймається']}
            donts={['Помилка лише кольором рамки', 'Повідомлення «Невірні дані» без пояснення', 'Очищення введених даних після помилки']} />
        </div>

        <div className="ds-comp-grid">
          <div className="card card--pad stack gap-4">
            <h3 className="t-h4">Chip · Segmented · Tabs</h3>
            <ChipGroup label="Стиль" value={chips} onChange={setChips} options={['Командний', 'Спокійний', 'Стратег'].map((x) => ({ value: x, label: x }))} />
            <Segmented label="Режим" value={seg} onChange={setSeg} options={[{ value: 'quick', label: 'Швидкий', icon: Zap }, { value: 'detailed', label: 'Детальний' }]} />
            <Tabs label="Демо" value={tab} onChange={setTab} tabs={[{ value: 'a', label: 'Вхідні', count: 2 }, { value: 'b', label: 'Надіслані' }, { value: 'c', label: 'Завершені', count: 1 }]} />
            <p className="t-caption muted">Клавіатура: Tab — до групи, ←/→ — між варіантами.</p>
          </div>
          <div className="card card--pad stack gap-4">
            <h3 className="t-h4">Switch · Checkbox</h3>
            <Switch checked={sw} onChange={setSw} label="Лише онлайн" description="on / off" />
            <Switch checked={false} onChange={() => {}} disabled label="Disabled" />
            <Checkbox checked={cb} onChange={setCb} label="Показувати вік" />
          </div>
          <div className="card card--pad stack gap-4">
            <h3 className="t-h4">Tag · Badge · Status</h3>
            <div className="row wrap gap-2"><Tag>Default</Tag><Tag tone="accent">Рейтингова</Tag><Tag tone="secondary">Новий</Tag><Tag tone="success">Без токсичності ×4</Tag><Tag tone="warning">Очікує</Tag><Tag tone="error">Покинув гру</Tag><Tag tone="info">Казуальна</Tag><MicIcon on /><MicIcon on={false} /></div>
            <div className="row wrap gap-3"><RankBadge level={4} rank="Premier 14 200" /><RankBadge level={2} rank="Gold 1" /><GameBadge id="cs2" /><GameBadge id="dota2" /><GameBadge id="ow2" /></div>
            <div className="row wrap gap-4"><Status status="online" /><Status status="ingame" /><Status status="away" /><Status status="offline" /></div>
          </div>
          <div className="card card--pad stack gap-4">
            <h3 className="t-h4">Avatar · Meter · Rating</h3>
            <div className="row gap-3"><Avatar nick="n0va" hue={188} size={56} status="online" /><Avatar nick="kotyk" hue={32} size={44} status="ingame" /><Avatar nick="Laska" hue={280} size={36} status="away" /><Avatar nick="Lumen" hue={190} size={28} /></div>
            <MatchMeter fit={fit} size="lg" />
            <div className="row gap-4"><Stars value={4.8} count={23} /><RepBar value={4} /></div>
            <p className="t-caption muted">Сегментна шкала збігу: заповнений сегмент — критерій збігається, наполовину — «мʼякий» збіг.</p>
          </div>
        </div>

        <div className="ds-comp-grid">
          <div className="card card--pad stack gap-3">
            <h3 className="t-h4">Alert · Toast · Modal</h3>
            <Alert tone="info">Інформаційне повідомлення</Alert>
            <Alert tone="success">Відгук надіслано</Alert>
            <Alert tone="warning">Час відповіді спливає</Alert>
            <Alert tone="error">Немає зʼєднання. Спробуйте ще раз.</Alert>
            <div className="row gap-2 wrap"><Button variant="secondary" onClick={() => toast({ kind: 'success', title: 'Приклад тосту', text: 'Зникає через 4.5 с або по кнопці ×' })}>Показати toast</Button><Button variant="secondary" onClick={() => setModal(true)}>Відкрити modal</Button></div>
          </div>
          <div className="card card--pad stack gap-3">
            <h3 className="t-h4">Empty · Loading</h3>
            <EmptyState compact art="search" title="Нікого не знайдено" text="Порожній стан завжди підказує наступний крок."><Button size="sm" variant="secondary">Послабити фільтр</Button></EmptyState>
            <div className="row gap-3"><Skeleton w={44} h={44} r={14} /><div className="stack gap-2 grow"><Skeleton w="70%" /><Skeleton w="40%" h={12} /></div></div>
          </div>
        </div>
        <Modal open={modal} onClose={() => setModal(false)} title="Модальне вікно" description="Фокус утримується всередині, Esc закриває, фокус повертається на кнопку-тригер. На мобільному — bottom sheet."
          footer={<><Button variant="ghost" onClick={() => setModal(false)}>Скасувати</Button><Button onClick={() => setModal(false)}>Підтвердити</Button></>}>
          <p className="t-body-s muted">Використовується для запрошення, скарги, підтвердження скасування, фільтрів на мобільному.</p>
        </Modal>
      </section>

      {/* Патерни */}
      <section id="ds-patterns" className="stack gap-4">
        <h2 className="t-h2">07 · UI-патерни</h2>
        <div className="ds-patterns">
          {[
            ['Пошук із двома режимами + живий лічильник', 'Задача: швидко знайти людей і не перевантажити новачка (10 з 13 респондентів хочуть обидва режими).', 'Segmented «Швидкий/Детальний», Game picker, Chip, Select, Range, Switch, картка «Ваш запит» з лічильником.', 'Швидкий режим підставляє рівень ±1 і мови з профілю; кожна зміна миттєво оновлює кількість гравців (aria-live).'],
            ['Фільтрація зі знімними чіпами та порожнім станом-підказкою', 'Задача: зрозуміти, чому результатів мало, і виправити одним кліком.', 'Chip (removable), Sort select, Skeleton, EmptyState з кнопками-пропозиціями.', 'Система рахує, який фільтр «відсікає» найбільше гравців, і пропонує саме його послабити: «Розширити рівень +3».'],
            ['Картка гравця з «моментом істини»', 'Задача: оцінити тіммейта до першої гри (етап 3 CJM).', 'Avatar зі статусом, RankBadge, Tag, MatchMeter, Stars, Button.', 'Сегментна шкала «Збіг 5/6» + розгорнутий список ✓/✕ у профілі. Скарги на токсичність підсвічені червоним тегом.'],
            ['Валідація форм', 'Задача: не загубити введене і зрозуміло пояснити помилку (урок з лаб. № 1).', 'Field (label, hint, error, counter), Alert, Toast, Save bar.', 'Перевірка на blur і при збереженні; фокус переходить на перше поле з помилкою; дані не очищуються; лічильник символів.'],
            ['Зворотний звʼязок і відновлення після помилки', 'Задача: показати, що система «почула» дію.', 'Button loading, Toast з дією, Alert error з «Спробувати ще раз».', 'Успіх — toast + оновлення даних (статус, репутація); помилка мережі — повідомлення з причиною і повтором без втрати даних.'],
          ].map(([t, task, comp, beh]) => (
            <article key={t} className="card card--pad stack gap-3">
              <h3 className="t-h4">{t}</h3>
              <p className="t-body-s"><b>Задача.</b> {task.replace('Задача: ', '')}</p>
              <p className="t-body-s"><b>Компоненти.</b> {comp}</p>
              <p className="t-body-s"><b>Поведінка.</b> {beh}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Мікровзаємодії */}
      <section id="ds-motion" className="stack gap-4">
        <h2 className="t-h2">08 · Мікровзаємодії та переходи</h2>
        <div className="table-wrap">
          <table className="ds-table">
            <thead><tr><th>Тригер</th><th>Реакція</th><th>Тривалість / easing</th><th>Навіщо</th></tr></thead>
            <tbody>
              {[
                ['Перехід вперед (відкрити профіль, результати)', 'Сторінка зсувається ліворуч + fade', '220 мс, ease-out', 'Відчуття руху «глибше»'],
                ['Перехід назад', 'Зсув праворуч + fade', '220 мс, ease-out', 'Однакові дії — однакові переходи'],
                ['Натискання кнопки', 'Втиснення 1px, scale 0.98, темніший тон', '150 мс', 'Система «почула» натискання'],
                ['Запит (надіслати, зберегти)', 'Спінер замість підпису, кнопка неактивна', 'до завершення', 'Немає подвійних надсилань'],
                ['Зміна фільтра', 'Skeleton карток → поява з каскадом', '450 мс + 40 мс крок', 'Видно, що результати оновились'],
                ['Вибір зірки', '«Pop» scale 1.3 + підпис «Чудово»', '260 мс', 'Підтвердження оцінки'],
                ['Успіх / помилка', 'Toast знизу праворуч (на мобільному над таб-баром)', '320 мс вхід, 4.5 с показ', 'Фідбек без блокування екрана'],
                ['Перемикач теми', 'Сонце/місяць обертаються, кольори плавно змінюються', '220 мс', 'Миттєва зміна без перезавантаження'],
                ['Модальне вікно', 'Fade фону + підйом вікна; на мобільному — sheet знизу', '320 мс', 'Контекст сторінки зберігається'],
                ['Зворотний відлік запрошення', 'Таймер mm:ss у бейджі', 'щосекунди', 'Видно, скільки чекати відповідь'],
              ].map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i}>{c}</td>)}</tr>)}
            </tbody>
          </table>
        </div>
        <p className="t-caption muted">Усі анімації вимикаються, якщо в системі ввімкнено «Зменшити рух» (prefers-reduced-motion).</p>
      </section>
    </div>
  );
}

function DoDont({ dos, donts }) {
  return (
    <div className="dodont">
      <div className="dodont__col dodont__col--do"><span className="t-h6"><Check size={14} aria-hidden="true" /> Do</span><ul>{dos.map((d) => <li key={d}>{d}</li>)}</ul></div>
      <div className="dodont__col dodont__col--dont"><span className="t-h6"><XIcon size={14} aria-hidden="true" /> Don’t</span><ul>{donts.map((d) => <li key={d}>{d}</li>)}</ul></div>
    </div>
  );
}
