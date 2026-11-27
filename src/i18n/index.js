// Перемикач мови UA / EN. Компоненти пишуть українською, а в режимі EN перекладач
// замінює текстові вузли й атрибути (placeholder, aria-label, title) за словником en.js.
// Оригінали зберігаються, тож повернення на UA відновлює текст без перезавантаження.
import { DICT, PATTERNS, PART_EXTRA } from './en.js';

const KEY = 'teamixy-lang';
const CYR = /[А-Яа-яІіЇїЄєҐґ]/;
const ATTRS = ['placeholder', 'aria-label', 'title'];
const SEPS = ['\n', ' · ', ', ', ' — ', ': '];

let lang = 'uk';
try { lang = localStorage.getItem(KEY) === 'en' ? 'en' : 'uk'; } catch { /* приватний режим */ }
const listeners = new Set();
const textOrig = new WeakMap(); // вузол → { orig, out }
let observer = null;
const cache = new Map();

export const getLang = () => lang;
export function onLangChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

function core(s, depth = 0) {
  if (!CYR.test(s)) return s;
  if (DICT[s] !== undefined) return DICT[s];
  if (PART_EXTRA[s] !== undefined) return PART_EXTRA[s];
  if (depth > 4) return s;
  const tr = (x) => core(x, depth + 1);
  for (const [re, fn] of PATTERNS) {
    const m = s.match(re);
    if (m) { const r = fn(m, tr); if (r && !CYR.test(r)) return r; }
  }
  for (const sep of SEPS) {
    if (!s.includes(sep)) continue;
    const parts = s.split(sep).map(tr);
    if (!parts.some((p) => CYR.test(p))) return parts.join(sep);
  }
  return s;
}

export function translate(str) {
  if (!str || !CYR.test(str)) return str;
  if (cache.has(str)) return cache.get(str);
  const lead = str.match(/^\s*/)[0], trail = str.match(/\s*$/)[0];
  const body = str.trim();
  const res = lead + core(body) + trail;
  cache.set(str, res);
  return res;
}

function doText(node) {
  const rec = textOrig.get(node);
  const cur = node.nodeValue;
  if (rec && cur === rec.out) return;
  const out = translate(cur);
  if (out !== cur) { textOrig.set(node, { orig: cur, out }); node.nodeValue = out; }
}
function doEl(el) {
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (!v || !CYR.test(v)) continue;
    const out = translate(v);
    if (out !== v) { el.setAttribute(`data-i18n-${a}`, v); el.setAttribute(a, out); }
  }
}
function walk(root) {
  if (root.nodeType === 3) { doText(root); return; }
  if (root.nodeType !== 1) return;
  if (root.closest && root.closest('script,style,[data-no-i18n]')) return;
  doEl(root);
  if (root.tagName === 'TEXTAREA') return;
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode: (n) => (n.nodeType === 3 && n.parentNode && /^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.tagName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  let n;
  while ((n = tw.nextNode())) n.nodeType === 3 ? doText(n) : doEl(n);
}

function start() {
  walk(document.body);
  observer = new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') { if (ATTRS.includes(m.attributeName)) doEl(m.target); }
      else m.addedNodes.forEach(walk);
    }
  });
  observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
function stop() {
  observer?.disconnect(); observer = null;
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = tw.nextNode())) { const r = textOrig.get(n); if (r && n.nodeValue === r.out) n.nodeValue = r.orig; textOrig.delete(n); }
  document.querySelectorAll(ATTRS.map((a) => `[data-i18n-${a}]`).join(',')).forEach((el) => {
    for (const a of ATTRS) { const o = el.getAttribute(`data-i18n-${a}`); if (o !== null) { el.setAttribute(a, o); el.removeAttribute(`data-i18n-${a}`); } }
  });
}

export function setLang(next) {
  if (next === lang) return;
  lang = next;
  try { localStorage.setItem(KEY, lang); } catch { /* ігноруємо */ }
  document.documentElement.lang = lang === 'en' ? 'en' : 'uk';
  if (lang === 'en') start(); else stop();
  listeners.forEach((fn) => fn(lang));
}

export function initI18n() {
  document.documentElement.lang = lang === 'en' ? 'en' : 'uk';
  if (lang === 'en') start();
}
