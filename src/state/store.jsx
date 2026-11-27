import React, { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { DEFAULT_FILTERS } from '../lib/logic.js';
import { itemById } from '../data/cosmetics.js';
import { setPlayers } from './registry.js';

// Дані акаунта живуть на сервері. Тут лише налаштування інтерфейсу (фільтри, канал чату, тема).
const UI_KEY = 'teamixy-ui-v1';
const THEME_KEY = 'teamixy-theme';
const POLL_MS = 3000;
const POLL_HIDDEN_MS = 20000;

const safeGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const safeSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage недоступний */ } };

const EMPTY = {
  me: null, coins: 0, inventory: [], look: {}, lastFreeSpin: null, spins: 0,
  reliable: [], blocked: [], invites: [], matches: [], dms: {}, chat: { world: [], region: [], country: [] },
  online: { world: 0, region: 0, country: 0 }, players: [],
};

function loadUi() {
  try {
    const s = JSON.parse(safeGet(UI_KEY) || '{}');
    return { filters: { ...DEFAULT_FILTERS, ...(s.filters || {}) }, chatChannel: s.chatChannel || 'region' };
  } catch { return { filters: DEFAULT_FILTERS, chatChannel: 'region' }; }
}

/* Запит до API. Помилка містить status, message і fields (помилки окремих полів). */
export async function apiRequest(method, path, body) {
  let res;
  try {
    res = await fetch('/api' + path, {
      method, credentials: 'same-origin',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    const e = new Error('Немає зʼєднання з сервером. Перевірте інтернет і спробуйте ще раз.');
    e.status = 0; throw e;
  }
  let data = null;
  try { data = await res.json(); } catch { /* порожня відповідь */ }
  if (!res.ok) {
    const e = new Error(data?.error || 'Щось пішло не так. Спробуйте ще раз.');
    e.status = res.status; e.fields = data?.fields || {}; throw e;
  }
  return data;
}

// Зберігаємо старі обʼєкти, якщо дані не змінились — так React не перемальовує зайве,
// а чернетки (наприклад, у налаштуваннях профілю) не скидаються під час опитування
function merge(prev, next) {
  const out = { ...prev };
  for (const k of Object.keys(EMPTY)) {
    if (!(k in next)) continue;
    out[k] = JSON.stringify(prev[k]) === JSON.stringify(next[k]) ? prev[k] : next[k];
  }
  return out;
}

const Ctx = createContext(null);

export function StoreProvider({ children }) {
  const [status, setStatus] = useState('loading'); // loading | anon | ready
  const [data, setData] = useState(EMPTY);
  const [ui, setUi] = useState(loadUi);
  const [theme, setThemeState] = useState(() => document.documentElement.dataset.theme || 'dark');
  const [toasts, setToasts] = useState([]);
  const tid = useRef(0);
  const mut = useRef(0);       // лічильник змін: застарілі відповіді опитування відкидаються
  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => { safeSet(UI_KEY, JSON.stringify(ui)); }, [ui]);

  const applyState = useCallback((s) => {
    if (!s || !s.me) return;
    setPlayers(s.players || []);
    setData((prev) => merge(prev, s));
    setStatus('ready');
  }, []);

  const refresh = useCallback(async () => {
    const started = mut.current;
    try {
      const s = await apiRequest('GET', '/state');
      if (s?.anon) { setStatus('anon'); setData(EMPTY); return; }
      if (started === mut.current) applyState(s);
    } catch (e) {
      if (e.status === 401) { setStatus('anon'); setData(EMPTY); }
      else setStatus((st) => (st === 'loading' ? 'offline' : st));
    }
  }, [applyState]);

  // Опитування сервера: часто, поки вкладка відкрита, і рідко у фоні
  useEffect(() => {
    if (status === 'anon') return undefined;
    let t;
    const tick = async () => {
      await refresh();
      t = setTimeout(tick, document.hidden ? POLL_HIDDEN_MS : POLL_MS);
    };
    tick();
    const onVis = () => { if (!document.hidden) { clearTimeout(t); tick(); } };
    document.addEventListener('visibilitychange', onVis);
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', onVis); };
  }, [status === 'anon', refresh]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Мутація: оптимістичне оновлення + запит; відповідь сервера стає новим станом */
  const api = useCallback(async (method, path, body) => {
    mut.current++;
    try {
      const r = await apiRequest(method, path, body);
      const s = r?.state || (r?.me ? r : null);
      if (s) applyState(s);
      return r;
    } catch (e) {
      if (e.status === 401) { setStatus('anon'); setData(EMPTY); }
      throw e;
    } finally { mut.current++; }
  }, [applyState]);

  const setTheme = useCallback((t) => {
    document.documentElement.dataset.theme = t;
    safeSet(THEME_KEY, t);
    setThemeState(t);
  }, []);

  const dismiss = useCallback((id) => {
    setToasts((ts) => ts.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    setTimeout(() => setToasts((ts) => ts.filter((t) => t.id !== id)), 220);
  }, []);
  const toast = useCallback((t) => {
    const id = ++tid.current;
    setToasts((ts) => [...ts.slice(-2), { id, kind: 'success', ...t }]);
    setTimeout(() => dismiss(id), t.duration || 4500);
    return id;
  }, [dismiss]);

  const failToast = useCallback((e) => toast({ kind: 'error', title: 'Не вдалося виконати дію', text: e.message }), [toast]);
  const patch = (fn) => setData((d) => ({ ...d, ...fn(d) }));

  // Дії, які раніше змінювали локальний стан, тепер ідуть на сервер
  const dispatch = useCallback((a) => {
    const d = dataRef.current;
    switch (a.type) {
      case 'filters': setUi((u) => ({ ...u, filters: { ...u.filters, ...a.patch } })); return;
      case 'filtersReset': setUi((u) => ({ ...u, filters: { ...DEFAULT_FILTERS, mode: u.filters.mode, game: u.filters.game } })); return;
      case 'chatChannel': setUi((u) => ({ ...u, chatChannel: a.channel })); return;
      case 'reliable': {
        const on = !d.reliable.includes(a.id);
        patch((x) => ({ reliable: on ? [...x.reliable, a.id] : x.reliable.filter((i) => i !== a.id) }));
        api('POST', `/reliable/${a.id}`, { on }).catch(failToast);
        return;
      }
      case 'block':
        patch((x) => ({ blocked: [...new Set([...x.blocked, a.id])], reliable: x.reliable.filter((i) => i !== a.id) }));
        api('POST', `/blocks/${a.id}`, { on: true }).catch(failToast);
        return;
      case 'unblock':
        patch((x) => ({ blocked: x.blocked.filter((i) => i !== a.id) }));
        api('POST', `/blocks/${a.id}`, { on: false }).catch(failToast);
        return;
      case 'equip': {
        const it = itemById[a.item];
        const type = it ? it.type : a.slot;
        const prev = d.look;
        const look = { ...d.look, [type]: it ? a.item : null };
        patch(() => ({ look }));
        // На сервер надсилаємо лише змінений слот; якщо не вийшло, повертаємо попередній вигляд
        api('PUT', '/me/look', { [type]: look[type] }).catch((e) => { patch(() => ({ look: prev })); failToast(e); });
        return;
      }
      case 'chatAdd': {
        const temp = { ...a.message, id: 'tmp-' + Date.now(), from: 'me' };
        patch((x) => ({ chat: { ...x.chat, [a.channel]: [...(x.chat[a.channel] || []), temp] } }));
        api('POST', '/chat', { channel: a.channel, text: a.message.text, lfg: a.message.lfg || undefined }).catch((e) => {
          patch((x) => ({ chat: { ...x.chat, [a.channel]: (x.chat[a.channel] || []).filter((m) => m.id !== temp.id) } }));
          failToast(e);
        });
        return;
      }
      case 'dmAdd': {
        const temp = { ...a.message, id: 'tmp-' + Date.now(), from: 'me' };
        patch((x) => { const t = x.dms[a.id] || { unread: 0, messages: [] }; return { dms: { ...x.dms, [a.id]: { ...t, messages: [...t.messages, temp] } } }; });
        return api('POST', `/dm/${a.id}`, { text: a.message.text }).catch((e) => {
          patch((x) => { const t = x.dms[a.id]; return t ? { dms: { ...x.dms, [a.id]: { ...t, messages: t.messages.filter((m) => m.id !== temp.id) } } } : {}; });
          failToast(e);
        });
      }
      case 'dmRead':
        if (!d.dms[a.id]?.unread) return;
        patch((x) => ({ dms: { ...x.dms, [a.id]: { ...x.dms[a.id], unread: 0 } } }));
        apiRequest('POST', `/dm/${a.id}/read`, {}).catch(() => {});
        return;
      default:
        console.warn('Невідома дія', a.type);
    }
  }, [api, failToast]);

  const logout = useCallback(async () => {
    try { await apiRequest('POST', '/auth/logout', {}); } catch { /* все одно виходимо */ }
    setData(EMPTY); setStatus('anon');
    window.location.hash = 'home';
  }, []);

  const state = useMemo(() => ({ ...data, ...ui }), [data, ui]);
  const value = useMemo(() => ({
    status, state, dispatch, api, applyState, refresh, logout, theme, setTheme, toasts, toast, dismiss, players: data.players,
  }), [status, state, dispatch, api, applyState, refresh, logout, theme, setTheme, toasts, toast, dismiss, data.players]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx);
