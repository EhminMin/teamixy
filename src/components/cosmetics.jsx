import React, { useId } from 'react';
import { Coins, Gem } from 'lucide-react';
import { itemById, RARITY, TYPES } from '../data/cosmetics.js';
import { Link } from '../lib/router.jsx';
import { useStore } from '../state/store.jsx';
import { Avatar, cx } from './ui.jsx';
import { photoUrl, skinUrl, BANNER_PHOTO } from '../data/assets.js';

/* ---------- Сцени банерів (SVG, без сторонніх зображень) ---------- */
function Palm({ x, y, s = 1, flip }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} fill="#04161a">
      <path d="M-3 0 C-1 -30 3 -60 10 -92 L14 -91 C8 -60 5 -30 4 0 Z" />
      <path d="M12 -92 C-6 -100 -26 -96 -40 -82 C-22 -90 -6 -90 10 -86 Z" />
      <path d="M12 -92 C30 -104 52 -102 66 -88 C46 -94 30 -94 14 -88 Z" />
      <path d="M12 -92 C2 -112 -14 -118 -30 -116 C-14 -110 -2 -102 10 -90 Z" />
      <path d="M12 -92 C24 -114 42 -120 58 -116 C40 -110 26 -102 14 -89 Z" />
      <path d="M12 -92 C14 -104 6 -118 -2 -124 C6 -112 8 -102 10 -91 Z" />
    </g>
  );
}

function StripedSun({ id, cx: x, cy, r, from, to, bg }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-sun`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={from} /><stop offset="1" stopColor={to} /></linearGradient>
      </defs>
      <circle cx={x} cy={cy} r={r} fill={`url(#${id}-sun)`} />
      {[0.15, 0.32, 0.48, 0.62, 0.75].map((k, i) => (
        <rect key={i} x={x - r} y={cy + r * k} width={r * 2} height={2 + i * 1.6} fill={bg} />
      ))}
    </g>
  );
}

export function BannerScene({ id }) {
  const u = useId().replace(/:/g, '');
  switch (id) {
    case 'b-grid':
      return (
        <>
          <defs><linearGradient id={`${u}g`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#14082a" /><stop offset=".62" stopColor="#4a1563" /><stop offset=".62" stopColor="#0c0616" /></linearGradient></defs>
          <rect width="480" height="160" fill={`url(#${u}g)`} />
          <StripedSun id={u} cx={240} cy={100} r={52} from="#ffd23f" to="#ff4f9a" bg="#4a1563" />
          <rect y="99" width="480" height="61" fill="#0c0616" />
          {Array.from({ length: 15 }, (_, i) => <line key={'v' + i} x1={240} y1={99} x2={-240 + i * 68} y2={160} stroke="#ff4f9a" strokeWidth="1.2" opacity=".75" />)}
          {[104, 110, 119, 131, 148].map((y) => <line key={y} x1="0" x2="480" y1={y} y2={y} stroke="#ff4f9a" strokeWidth="1.2" opacity=".75" />)}
        </>
      );
    case 'b-palms':
      return (
        <>
          <defs><linearGradient id={`${u}p`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3b1d6e" /><stop offset=".45" stopColor="#c22ca6" /><stop offset=".8" stopColor="#ff7a59" /><stop offset="1" stopColor="#ffb347" /></linearGradient></defs>
          <rect width="480" height="160" fill={`url(#${u}p)`} />
          <StripedSun id={u} cx={300} cy={112} r={46} from="#ffe27a" to="#ff5f6d" bg="#ff8a5a" />
          <rect y="124" width="480" height="36" fill="#2a1240" />
          <path d="M0 124 L480 124 L480 128 L0 128Z" fill="#ff4f9a" opacity=".5" />
          <Palm x={70} y={162} s={1.15} />
          <Palm x={120} y={162} s={0.85} flip />
          <Palm x={430} y={162} s={1.05} flip />
        </>
      );
    case 'b-city':
      return (
        <>
          <defs><linearGradient id={`${u}c`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#090a1f" /><stop offset=".7" stopColor="#2a1446" /><stop offset="1" stopColor="#b0246e" /></linearGradient></defs>
          <rect width="480" height="160" fill={`url(#${u}c)`} />
          <circle cx="400" cy="34" r="14" fill="#f4eef8" opacity=".85" />
          {[[0, 70, 46], [44, 40, 34], [80, 90, 40], [122, 56, 30], [154, 104, 44], [200, 74, 38], [240, 46, 30], [272, 96, 52], [326, 62, 36], [364, 84, 44], [410, 52, 30], [442, 92, 40]].map(([x, h, w], i) => (
            <g key={i}>
              <rect x={x} y={160 - h} width={w} height={h} fill="#0b0716" />
              {Array.from({ length: Math.floor(h / 14) }, (_, r) => Array.from({ length: Math.floor(w / 10) }, (_, c) => (
                ((r * 7 + c * 3 + i) % 4 === 0) && <rect key={`${r}-${c}`} x={x + 4 + c * 10} y={160 - h + 6 + r * 14} width="4" height="6" fill={(r + c) % 3 ? '#22d3ee' : '#ffd23f'} opacity=".8" />
              )))}
            </g>
          ))}
        </>
      );
    case 'b-ocean':
      return (
        <>
          <defs><linearGradient id={`${u}o`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5ad1e6" /><stop offset="1" stopColor="#c9f3f7" /></linearGradient></defs>
          <rect width="480" height="160" fill={`url(#${u}o)`} />
          <circle cx="90" cy="46" r="22" fill="#fff4c2" />
          <path d="M0 96 Q60 88 120 96 T240 96 T360 96 T480 96 L480 160 L0 160Z" fill="#0e9fb8" />
          <path d="M0 110 Q60 102 120 110 T240 110 T360 110 T480 110 L480 160 L0 160Z" fill="#0b7f96" />
          <path d="M0 128 Q120 116 260 126 T480 122 L480 160 L0 160Z" fill="#f2d39b" />
          <Palm x={420} y={150} s={0.9} flip />
        </>
      );
    case 'b-gold':
      return (
        <>
          <defs><linearGradient id={`${u}y`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a0f05" /><stop offset=".6" stopColor="#6b3b0a" /><stop offset=".6" stopColor="#120a04" /></linearGradient></defs>
          <rect width="480" height="160" fill={`url(#${u}y)`} />
          <StripedSun id={u} cx={240} cy={96} r={50} from="#fff3b0" to="#ffb020" bg="#6b3b0a" />
          <rect y="96" width="480" height="64" fill="#120a04" />
          <path d="M200 96 L280 96 L420 160 L60 160Z" fill="#241608" />
          {[0, 1, 2, 3].map((i) => <rect key={i} x={238 - i * 1.5} y={100 + i * 15} width={4 + i * 3} height={6 + i * 3} fill="#ffd23f" />)}
          <path d="M200 96 L60 160 M280 96 L420 160" stroke="#ffd23f" strokeWidth="2" />
        </>
      );
    case 'b-dusk':
    default:
      return (
        <>
          <defs><linearGradient id={`${u}d`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2a1446" /><stop offset=".6" stopColor="#7a2a8a" /><stop offset="1" stopColor="#ff6f91" /></linearGradient></defs>
          <rect width="480" height="160" fill={`url(#${u}d)`} />
          {[[40, 30], [120, 18], [210, 40], [300, 22], [380, 46], [440, 16], [80, 70], [260, 66]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 1.2 : 2} fill="#fff" opacity=".8" />)}
          <path d="M0 130 L60 112 L130 126 L210 104 L290 122 L360 108 L480 124 L480 160 L0 160Z" fill="#1a0b2a" />
        </>
      );
  }
}

export function Banner({ id = 'b-dusk', height = 120, className, children, rounded = true }) {
  return (
    <div className={cx('banner', rounded && 'banner--rounded', className)} style={{ height }} data-banner={id}>
      {photoUrl(BANNER_PHOTO[id])
        ? <><img className="banner__photo" src={photoUrl(BANNER_PHOTO[id])} alt="" /><span className="banner__grade" aria-hidden="true" /></>
        : <svg viewBox="0 0 480 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="banner__art"><BannerScene id={id} /></svg>}
      {children}
    </div>
  );
}

/* ---------- Підпис (титул) ---------- */
export function TitleBadge({ id, size }) {
  const it = itemById[id];
  if (!it) return null;
  return <span className={cx('title-badge', `r-${it.rarity}`, size === 'sm' && 'title-badge--sm')}>{it.name}</span>;
}

/* ---------- Скін (вітрина) — стилізований бластер, вигаданий дизайн Teamixy ---------- */
const GUN = 'M8 36 L56 31 L66 25 L148 25 L151 20 L170 20 L170 26 L194 26 L194 33 L150 35 L140 40 L120 40 L113 60 L99 60 L104 40 L86 40 L80 55 L66 55 L70 41 L42 44 L22 52 L8 50 Z';
export function SkinArt({ id, className }) {
  const img = skinUrl(id);
  if (img) return <img className={cx('skin-art', className)} src={img} alt="" />;
  const u = useId().replace(/:/g, '');
  const fills = {
    's-carbon': <><rect width="200" height="80" fill="#22262c" /><path d="M0 80 L80 0 M20 80 L100 0 M40 80 L120 0 M60 80 L140 0 M80 80 L160 0 M100 80 L180 0 M120 80 L200 0 M140 80 L220 0" stroke="#3a4049" strokeWidth="5" /></>,
    's-tiger': <><rect width="200" height="80" fill="#ff8a1f" /><path d="M20 10 Q30 30 22 50 M60 6 Q72 28 62 54 M100 8 Q110 30 104 56 M140 6 Q150 26 142 52 M175 10 Q186 28 178 46" stroke="#1a0f05" strokeWidth="6" fill="none" /></>,
    's-neon': <><rect width="200" height="80" fill="#120a1e" /><path d="M0 30 H200 M0 44 H200" stroke="#22d3ee" strokeWidth="3" /><path d="M0 37 H200" stroke="#ff4f9a" strokeWidth="3" /></>,
    's-palm': <><linearGradient id={`${u}pl`} x1="0" x2="1"><stop offset="0" stopColor="#0ea5a5" /><stop offset="1" stopColor="#ff4f9a" /></linearGradient><rect width="200" height="80" fill={`url(#${u}pl)`} />{[[30, 30], [80, 40], [130, 28], [170, 38]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="14" ry="5" transform={`rotate(-30 ${x} ${y})`} fill="#073b3b" opacity=".55" />)}</>,
    's-sunset': <><linearGradient id={`${u}ss`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd23f" /><stop offset=".5" stopColor="#ff4f9a" /><stop offset="1" stopColor="#6d28d9" /></linearGradient><rect width="200" height="80" fill={`url(#${u}ss)`} /></>,
    's-gold': <><linearGradient id={`${u}gd`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff1a8" /><stop offset=".4" stopColor="#ffd23f" /><stop offset=".7" stopColor="#c58a0a" /><stop offset="1" stopColor="#fff1a8" /></linearGradient><rect width="200" height="80" fill={`url(#${u}gd)`} /></>,
  };
  return (
    <svg viewBox="0 0 200 80" className={cx('skin-art', className)} aria-hidden="true">
      <defs><clipPath id={`${u}clip`}><path d={GUN} /></clipPath></defs>
      <g clipPath={`url(#${u}clip)`}>{fills[id] || fills['s-carbon']}</g>
      <path d={GUN} fill="none" stroke="#000" strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
}

/* ---------- Превʼю будь-якого предмета ---------- */
export function ItemPreview({ id, nick = 'maks_fps', hue = 186 }) {
  const it = itemById[id];
  if (!it) return null;
  if (it.type === 'banner') return <Banner id={id} height={64} className="item-preview__banner" />;
  if (it.type === 'frame') return <Avatar nick={nick} hue={hue} size={56} frame={id} />;
  if (it.type === 'title') return <TitleBadge id={id} />;
  return <SkinArt id={id} />;
}

export function RarityLabel({ rarity }) {
  return <span className={cx('rarity', `r-${rarity}`)}><Gem aria-hidden="true" />{RARITY[rarity].label}</span>;
}

export function ItemCard({ id, owned = true, equipped, onClick, compact, className, as: As = 'div', ...rest }) {
  const it = itemById[id];
  if (!it) return null;
  return (
    <As className={cx('item', `r-${it.rarity}`, !owned && 'item--locked', equipped && 'item--equipped', compact && 'item--compact', onClick && 'item--btn', className)}
      onClick={onClick} {...rest}>
      <span className="item__art"><ItemPreview id={id} /></span>
      <span className="item__name">{it.name}</span>
      {!compact && <span className="item__meta">{TYPES[it.type].label} · {RARITY[it.rarity].label}</span>}
      {equipped && <span className="item__eq">Одягнено</span>}
    </As>
  );
}

/* ---------- Монети в шапці (HUD) ---------- */
// 6 цифр із притушеними нулями попереду — як лічильник грошей у HUD
export function HudDigits({ value, digits = 6 }) {
  const str = String(Math.max(0, value));
  const zeros = str.length < digits ? '0'.repeat(digits - str.length) : '';
  return <span className="t-hud" aria-hidden="true"><span className="coin-hud__zeros">{zeros}</span>{str}</span>;
}
export function CoinHud() {
  const { state } = useStore();
  return (
    <Link to="spin" className="coin-hud" aria-label={`${state.coins} монет — відкрити рулетку`} title="Монети Teamixy · рулетка">
      <Coins aria-hidden="true" /><HudDigits value={state.coins} digits={0} />
    </Link>
  );
}

/* ---------- Велика сцена для hero: вечір у місті з пагорбами, пальмами й смогом ---------- */
export function HeroScene() {
  const { theme } = useStore();
  const u = useId().replace(/:/g, '');
  const photo = photoUrl(theme === 'light' ? 'hero-day' : 'hero-night') || photoUrl('hero-night') || photoUrl('hero-day');
  if (photo) return <img className="hero-scene hero-photo" src={photo} alt="" aria-hidden="true" />;
  const towers = [[560, 150, 50], [612, 230, 44], [660, 120, 36], [700, 270, 58], [764, 180, 40], [808, 310, 46], [858, 200, 52], [914, 140, 34], [952, 250, 50], [1006, 170, 40], [1050, 210, 46], [1100, 130, 40], [1144, 190, 56]];
  return (
    <svg className="hero-scene" viewBox="0 0 1200 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${u}sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#06262e" /><stop offset=".35" stopColor="#0f6a7c" /><stop offset=".62" stopColor="#3fb7c4" /><stop offset=".8" stopColor="#f2b35a" /><stop offset="1" stopColor="#ff7a3c" />
        </linearGradient>
        <linearGradient id={`${u}haze`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff9a3c" stopOpacity="0" /><stop offset="1" stopColor="#ff9a3c" stopOpacity=".45" /></linearGradient>
        <linearGradient id={`${u}road`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b2a30" /><stop offset="1" stopColor="#040c0e" /></linearGradient>
      </defs>
      <rect width="1200" height="520" fill={`url(#${u}sky)`} />
      {[[620, 60], [700, 30], [880, 80], [980, 40], [1100, 70], [760, 110], [1040, 120]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 1.5 : 2.2} fill="#fff" opacity=".6" />)}
      <StripedSun id={u} cx={860} cy={350} r={120} from="#ffe9a0" to="#ff8a3c" bg="#f2b35a" />
      <path d="M440 380 C540 300 620 330 700 290 C780 250 860 300 940 270 C1020 240 1100 290 1200 260 L1200 430 L440 430Z" fill="#0d3a43" opacity=".85" />
      {towers.map(([x, h, w], i) => (
        <g key={i}>
          <rect x={x} y={430 - h} width={w} height={h} fill="#06181c" />
          {Array.from({ length: Math.floor(h / 22) }, (_, r) => Array.from({ length: Math.floor(w / 12) }, (_, c) => (
            ((r * 5 + c * 3 + i) % 3 === 0) && <rect key={`${r}-${c}`} x={x + 5 + c * 12} y={430 - h + 10 + r * 22} width="5" height="8" fill={(r + c + i) % 3 ? '#22d3ee' : '#ffd23f'} opacity=".8" />
          )))}
        </g>
      ))}
      <rect y="300" width="1200" height="130" fill={`url(#${u}haze)`} />
      <rect y="430" width="1200" height="90" fill={`url(#${u}road)`} />
      {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={430 + i * 150} y={472} width="70" height="5" fill="#22d3ee" opacity=".55" />)}
      <rect y="430" width="1200" height="3" fill="#22d3ee" opacity=".6" />
      <Palm x={1110} y={530} s={2.4} flip />
      <Palm x={1010} y={540} s={1.7} />
      <Palm x={560} y={540} s={1.5} flip />
    </svg>
  );
}

/* Фонове фото картки (з src/assets/photos) з cyan-тонуванням і затемненням */
export function PhotoBg({ name }) {
  const url = photoUrl(name);
  return (
    <span className="photo-bg" aria-hidden="true">
      {url ? <img src={url} alt="" /> : <span className="photo-bg__fallback" />}
    </span>
  );
}
