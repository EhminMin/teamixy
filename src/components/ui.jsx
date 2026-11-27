import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, AlertCircle, CheckCircle2, Info, AlertTriangle, Star, Mic, MicOff, ArrowUpRight, Inbox, Film, Users, Search as SearchIcon, Eye, EyeOff } from 'lucide-react';
import { gameById, levelLabel } from '../data/demo.js';
import { gameIcon, GAME_ICON_BG } from '../data/assets.js';
import { useStore } from '../state/store.jsx';
import { getPlayerByNick } from '../state/registry.js';

const cx = (...a) => a.filter(Boolean).join(' ');
export { cx };

/* ---------- Button ---------- */
export function Button({ variant = 'primary', size = 'md', loading = false, block, icon: Icon, iconRight: IconR, arrow, children, className, as, ...rest }) {
  const cls = cx('btn', `btn--${variant}`, size !== 'md' && `btn--${size}`, block && 'btn--block', arrow && 'btn--arrow', loading && 'is-loading', className);
  const inner = (
    <>
      {Icon && <Icon aria-hidden="true" />}
      {children}
      {IconR && <IconR aria-hidden="true" />}
      {arrow && <span className="btn__arrow" aria-hidden="true"><ArrowUpRight /></span>}
      {loading && <span className="btn__spinner spinner" aria-hidden="true" />}
    </>
  );
  if (as === 'a') return <a className={cls} {...rest}>{inner}</a>;
  if (typeof as === 'function' || (as && typeof as === 'object')) { const As = as; return <As className={cls} {...rest}>{inner}</As>; }
  return <button type="button" className={cls} aria-busy={loading || undefined} disabled={rest.disabled} {...rest}>{inner}</button>;
}

export function IconButton({ label, icon: Icon, outlined, className, ...rest }) {
  return (
    <button type="button" className={cx('icon-btn', outlined && 'icon-btn--outlined', className)} aria-label={label} title={label} {...rest}>
      <Icon aria-hidden="true" />
    </button>
  );
}

/* ---------- Field wrapper ---------- */
export function Field({ label, optional, hint, error, counter, children, id: idProp }) {
  const auto = useId();
  const id = idProp || auto;
  const hintId = `${id}-hint`, errId = `${id}-err`;
  const describedBy = [error ? errId : null, hint || counter ? hintId : null].filter(Boolean).join(' ') || undefined;
  return (
    <div className="field">
      {label && (
        <label className="field__label" htmlFor={id}>
          {label}{optional && <span className="field__opt">необов’язково</span>}
        </label>
      )}
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? 'true' : undefined })}
      {error && <div className="field__error" id={errId} role="alert"><AlertCircle aria-hidden="true" />{error}</div>}
      {(hint || counter) && !error && (
        <div className="field__hint" id={hintId}><span>{hint}</span>{counter && <span className="t-num">{counter}</span>}</div>
      )}
      {error && counter && <div className="field__hint"><span /> <span className="t-num">{counter}</span></div>}
    </div>
  );
}

export function TextInput({ id, label, optional, hint, error, icon: Icon, counterMax, value, ...rest }) {
  const isPw = rest.type === 'password';
  const [shown, setShown] = useState(false);
  const props = isPw && shown ? { ...rest, type: 'text' } : rest;
  return (
    <Field id={id} label={label} optional={optional} hint={hint} error={error} counter={counterMax ? `${(value || '').length}/${counterMax}` : null}>
      {(a) => (Icon || isPw) ? (
        <div className={cx('input-wrap', isPw && 'input-wrap--eye')}>
          {Icon && <Icon aria-hidden="true" />}
          <input className="input" value={value} {...a} {...props} />
          {isPw && (
            <button type="button" className="input-eye" aria-label={shown ? 'Сховати пароль' : 'Показати пароль'} aria-pressed={shown} onClick={() => setShown((v) => !v)}>
              {shown ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
            </button>
          )}
        </div>
      ) : <input className="input" value={value} {...a} {...props} />}
    </Field>
  );
}

export function TextArea({ id, label, optional, hint, error, counterMax, value, ...rest }) {
  return (
    <Field id={id} label={label} optional={optional} hint={hint} error={error} counter={counterMax ? `${(value || '').length}/${counterMax}` : null}>
      {(a) => <textarea className="textarea" value={value} {...a} {...rest} />}
    </Field>
  );
}

export function Select({ id, label, optional, hint, error, options, ...rest }) {
  return (
    <Field id={id} label={label} optional={optional} hint={hint} error={error}>
      {(a) => (
        <select className="select" {...a} {...rest}>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      )}
    </Field>
  );
}

export function Switch({ checked, onChange, label, description, disabled }) {
  return (
    <label className="switch">
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch__track" aria-hidden="true" />
      {(label || description) && (
        <span className="stack">
          {label && <span className="t-body-s" style={{ fontWeight: 600 }}>{label}</span>}
          {description && <span className="t-caption muted">{description}</span>}
        </span>
      )}
    </label>
  );
}

export function Checkbox({ checked, onChange, label }) {
  return (
    <label className="check t-body-s">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

/* ---------- Chip group (multi / single select) ---------- */
export function ChipGroup({ options, value, onChange, multiple = true, label, size }) {
  const toggle = (v) => {
    if (multiple) onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
    else onChange(v);
  };
  return (
    <div className="row wrap gap-2" role="group" aria-label={label}>
      {options.map((o) => {
        const on = multiple ? value.includes(o.value) : value === o.value;
        return (
          <button key={o.value} type="button" className="chip" aria-pressed={on} onClick={() => toggle(o.value)} style={size === 'sm' ? { minHeight: 32 } : undefined}>
            {o.icon && <o.icon aria-hidden="true" />}{o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Segmented({ options, value, onChange, label, block }) {
  const ref = useRef(null);
  const onKey = (e) => {
    const i = options.findIndex((o) => o.value === value);
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const n = options[(i + (e.key === 'ArrowRight' ? 1 : options.length - 1)) % options.length];
      onChange(n.value);
      setTimeout(() => ref.current?.querySelector('[aria-checked="true"]')?.focus());
    }
  };
  return (
    <div ref={ref} className={cx('segmented', block && 'segmented--block')} role="radiogroup" aria-label={label} onKeyDown={onKey}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} tabIndex={value === o.value ? 0 : -1} onClick={() => onChange(o.value)}>
          {o.icon && <o.icon aria-hidden="true" />}{o.label}
        </button>
      ))}
    </div>
  );
}

export function Tabs({ tabs, value, onChange, label }) {
  const onKey = (e, i) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    onChange(n.value);
    setTimeout(() => document.getElementById(`tab-${n.value}`)?.focus());
  };
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {tabs.map((t, i) => (
        <button key={t.value} id={`tab-${t.value}`} role="tab" type="button" aria-selected={value === t.value} tabIndex={value === t.value ? 0 : -1}
          onClick={() => onChange(t.value)} onKeyDown={(e) => onKey(e, i)}>
          {t.label}{t.count != null && t.count > 0 && <span className="count-badge">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

/* ---------- Tag / Badges ---------- */
export const Tag = ({ tone, icon: Icon, children, outline }) => (
  <span className={cx('tag', tone && `tag--${tone}`, outline && 'tag--outline')}>{Icon && <Icon aria-hidden="true" />}{children}</span>
);

export function RankBadge({ level, rank }) {
  return (
    <span className="rank" title={`Рівень: ${levelLabel(level)}`}>
      <span className="rank__pips" aria-hidden="true">{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= level ? 'on' : ''} />)}</span>
      <span>{rank || levelLabel(level)}</span>
      <span className="sr-only">, рівень {levelLabel(level)}</span>
    </span>
  );
}

const STATUS = { online: 'Онлайн', ingame: 'У грі', away: 'Відійшов', offline: 'Офлайн' };
export function Status({ status, lastSeen }) {
  return (
    <span className={cx('status', `status--${status}`)}>
      <span className="status__dot" aria-hidden="true" />
      {`${STATUS[status]}${status === 'offline' && lastSeen ? ` · був ${new Date(lastSeen).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })}` : ''}`}
    </span>
  );
}

const GLYPHS = {
  cs2: <><circle cx="12" cy="12" r="6" /><path d="M12 2V7M12 17V22M2 12H7M17 12H22" /></>,
  valorant: <><path d="M12 3L21 12L12 21L3 12Z" /><path d="M12 8L16 12L12 16L8 12Z" /></>,
  dota2: <><path d="M12 3L20 6V12C20 17 16.5 20 12 21C7.5 20 4 17 4 12V6Z" /><path d="M8.5 12L12 8.5L15.5 12" /></>,
  lol: <><path d="M12 3L20 7.5V16.5L12 21L4 16.5V7.5Z" /><path d="M12 8L16 15H8Z" /></>,
  deadlock: <><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7A4 4 0 0 1 16 7V10" /></>,
  apex: <><path d="M3 20L12 4L21 20Z" /><path d="M8 20L12 13L16 20" /></>,
  ow2: <><circle cx="12" cy="12" r="8" /><path d="M8.5 13.5L12 10L15.5 13.5" /></>,
  helldivers: <path d="M12 4V16M6 11L12 17L18 11M5 21H19" />,
};

// Офіційна іконка гри (src/assets/games/<id>.png) або запасний символ на градієнті
export function GameBadge({ id, size }) {
  const g = gameById[id];
  if (!g) return null;
  const icon = gameIcon(id);
  const bg = icon ? (GAME_ICON_BG[id] || 'transparent') : `linear-gradient(135deg, hsl(${g.hue} 70% 46%), hsl(${(g.hue + 30) % 360} 65% 32%))`;
  return (
    <span className={cx('game-badge', size && `game-badge--${size}`)} title={g.name} aria-hidden="true" style={{ background: bg }}>
      {icon
        ? <img src={icon} alt="" />
        : <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{GLYPHS[id]}</svg>}
    </span>
  );
}

export function MicIcon({ on }) {
  const I = on ? Mic : MicOff;
  return <span className={cx('tag', on ? 'tag--success' : '')} title={on ? 'Є мікрофон' : 'Без мікрофона'}><I aria-hidden="true" />{on ? 'Мікро' : 'Без мікро'}</span>;
}

/* ---------- Avatar (генеративний, без фото) ---------- */
// Кругла аватарка + необовʼязкова рамка-аксесуар (f-steel, f-cyan, f-vice, f-wanted, f-crown, f-orange)
export function Avatar({ nick, hue = 190, size = 44, status, frame, photo, color }) {
  // Фото й колір інших гравців беремо з даних сервера за ніком
  if (photo === undefined) {
    const p = getPlayerByNick(nick);
    photo = p?.photo || null;
    if (color === undefined && p && !p.demo) color = p.color;
  }
  const initials = nick.replace(/[^A-Za-zА-Яа-яІіЇїЄєҐґ0-9]/g, '').slice(0, 2).toUpperCase();
  return (
    <span className={cx('avatar', frame && `avatar--frame avatar--${frame}`)} style={{ '--av': `${size}px` }}>
      {frame && <span className="avatar__ring" aria-hidden="true" />}
      <span className="avatar__img" style={color ? { background: `linear-gradient(135deg, ${color}, color-mix(in srgb, ${color} 50%, #000))` } : undefined}>{photo ? <img src={photo} alt="" /> : <span>{initials}</span>}</span>
      {frame === 'f-crown' && (
        <svg className="avatar__deco avatar__crown" viewBox="0 0 24 16" aria-hidden="true">
          <path d="M2 14 L1 4 L7 8 L12 1 L17 8 L23 4 L22 14 Z" fill="#ffd23f" stroke="#000" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      )}
      {frame === 'f-wanted' && (
        <span className="avatar__deco avatar__wanted" aria-hidden="true">
          {[0, 1, 2].map((i) => <svg key={i} viewBox="-2 -2 28 28" className={i === 1 ? 'is-mid' : undefined}><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 21l1.6-7L2 9.2l7.1-.6z" fill="#ffd23f" stroke="#000" strokeWidth="2" strokeLinejoin="round" /></svg>)}
        </span>
      )}
      {status && <span className={cx('avatar__dot', `avatar__dot--${status}`)} aria-hidden="true" />}
    </span>
  );
}

/* ---------- Match meter (сегменти збігу) ---------- */
export function MatchMeter({ fit, size, showLabel = true }) {
  const segs = fit.items.map((i) => (i.ok ? (i.soft ? 'part' : 'on') : ''));
  const label = `${Number.isInteger(fit.score) ? fit.score : fit.score.toFixed(1)}/${fit.total} збіг`;
  return (
    <div className={cx('meter', size === 'lg' && 'meter--lg')} title={fit.items.map((i) => `${i.ok ? '✓' : '✕'} ${i.label}`).join('\n')}>
      <div className="meter__row" role="img" aria-label={`${label}: ` + fit.items.map((i) => `${i.label} ${i.ok ? 'збігається' : 'не збігається'}`).join(', ')}>
        <span className="meter__segs" aria-hidden="true">{segs.map((c, i) => <i key={i} className={c} />)}</span>
        {showLabel && <span className="meter__label" aria-hidden="true">{label}</span>}
      </div>
    </div>
  );
}

export function Stars({ value, count, size }) {
  return (
    <span className="stars" style={size ? { fontSize: size } : undefined}>
      <Star aria-hidden="true" />
      {value ? value.toFixed(1) : '—'}
      {count != null && <small>({count})</small>}
      <span className="sr-only">{value ? `рейтинг ${value.toFixed(1)} з 5${count != null ? `, ${count} відгуків` : ''}` : 'без відгуків'}</span>
    </span>
  );
}

export function RepBar({ value }) {
  return (
    <span className="repbar" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) => <i key={i} className={value >= i - 0.25 ? 'on' : ''} />)}
    </span>
  );
}

/* ---------- Alert ---------- */
const ALERT_ICON = { info: Info, success: CheckCircle2, warning: AlertTriangle, error: AlertCircle };
export function Alert({ tone = 'info', children, action }) {
  const I = ALERT_ICON[tone];
  return (
    <div className={cx('alert', `alert--${tone}`)} role={tone === 'error' ? 'alert' : 'status'}>
      <I aria-hidden="true" />
      <div className="grow">{children}</div>
      {action}
    </div>
  );
}

/* ---------- Empty state ---------- */
export function EmptyState({ art = 'search', title, text, children, compact }) {
  return (
    <div className={cx('empty', compact && 'empty--compact')}>
      <EmptyArt kind={art} />
      <div className="empty__title">{title}</div>
      {text && <p className="empty__text">{text}</p>}
      {children && <div className="empty__actions">{children}</div>}
    </div>
  );
}
// Ілюстрація порожнього стану (Figma: Empty state → Art 80×80, іконка 40)
const EMPTY_ICONS = { search: SearchIcon, inbox: Inbox, star: Star, film: Film, users: Users };
function EmptyArt({ kind }) {
  const I = EMPTY_ICONS[kind] || SearchIcon;
  return <span className="empty__art" aria-hidden="true"><I /></span>;
}

export function Skeleton({ w = '100%', h = 16, r, style }) {
  return <span className="sk" style={{ display: 'block', width: w, height: h, borderRadius: r, ...style }} aria-hidden="true" />;
}

/* ---------- Modal (focus trap, Esc, повернення фокусу) ---------- */
export function Modal({ open, onClose, title, description, children, footer, size }) {
  const ref = useRef(null);
  const titleId = useId();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const onClose = () => closeRef.current?.();
    const prev = document.activeElement;
    const node = ref.current;
    const focusables = () => [...node.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((el) => !el.disabled);
    setTimeout(() => (node.querySelector('[data-autofocus]') || focusables()[1] || focusables()[0])?.focus(), 30);
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
      if (e.key === 'Tab') {
        const f = focusables(); if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; prev?.focus?.(); };
  }, [open]);
  if (!open) return null;
  // Портал у <body>: модальне вікно не залежить від transform/overflow батьківських карток
  return createPortal(
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={ref} style={size === 'lg' ? { maxWidth: 640 } : undefined}>
        <div className="sheet-handle" aria-hidden="true" />
        <div className="modal__head">
          <div className="stack gap-1">
            <h2 id={titleId} className="t-h4">{title}</h2>
            {description && <p className="t-body-s muted">{description}</p>}
          </div>
          <IconButton icon={X} label="Закрити" onClick={onClose} />
        </div>
        <div className="modal__body">{children}</div>
        {footer && <div className="modal__foot">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

/* ---------- Toasts ---------- */
const TOAST_ICON = { success: CheckCircle2, error: AlertCircle, info: Info, warning: AlertTriangle };
export function Toasts() {
  const { toasts, dismiss } = useStore();
  return (
    <div className="toasts" aria-live="polite" aria-atomic="false">
      {toasts.map((t) => {
        const I = TOAST_ICON[t.kind];
        return (
          <div key={t.id} className={cx('toast', `toast--${t.kind}`, t.leaving && 'leaving')} role={t.kind === 'error' ? 'alert' : 'status'}>
            <span className="toast__icon"><I aria-hidden="true" /></span>
            <div className="grow">
              <div className="toast__title">{t.title}</div>
              {t.text && <div className="toast__text">{t.text}</div>}
              {t.action && <div className="toast__action"><Button size="sm" variant="secondary" onClick={() => { t.action.onClick(); dismiss(t.id); }}>{t.action.label}</Button></div>}
            </div>
            <IconButton icon={X} label="Закрити сповіщення" onClick={() => dismiss(t.id)} style={{ width: 28, height: 28 }} />
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Dropdown menu ---------- */
export function Menu({ trigger, items }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const on = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const key = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', on); document.addEventListener('keydown', key);
    setTimeout(() => ref.current?.querySelector('.menu button')?.focus());
    return () => { document.removeEventListener('mousedown', on); document.removeEventListener('keydown', key); };
  }, [open]);
  return (
    <div className="menu-wrap" ref={ref}>
      {trigger({ onClick: () => setOpen((o) => !o), 'aria-expanded': open, 'aria-haspopup': 'menu' })}
      {open && (
        <div className="menu" role="menu">
          {items.map((it) => (
            <button key={it.label} role="menuitem" type="button" className={it.danger ? 'danger' : ''} onClick={() => { setOpen(false); it.onClick(); }}>
              {it.icon && <it.icon aria-hidden="true" />}{it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
