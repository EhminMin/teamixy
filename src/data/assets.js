// Фото, іконки ігор і скіни, які команда додає в src/assets/*. Якщо файлу немає — інтерфейс показує малюнок-заглушку.
const photos = import.meta.glob('../assets/photos/*.{jpg,jpeg,png,webp}', { eager: true, query: '?url', import: 'default' });
const games = import.meta.glob('../assets/games/*.{png,jpg,jpeg,webp,svg}', { eager: true, query: '?url', import: 'default' });
const skins = import.meta.glob('../assets/skins/*.{png,jpg,jpeg,webp,svg}', { eager: true, query: '?url', import: 'default' });

const byName = (files) => Object.fromEntries(Object.entries(files).map(([p, url]) => [p.split('/').pop().replace(/\.[^.]+$/, ''), url]));
const P = byName(photos); const G = byName(games); const S = byName(skins);

export const photoUrl = (name) => P[name];
export const gameIcon = (id) => G[id];
export const skinUrl = (id) => S[id.replace(/^s-/, '')];
export const BANNER_PHOTO = { 'b-dusk': 'banner-dusk', 'b-ocean': 'banner-ocean', 'b-city': 'banner-city', 'b-grid': 'banner-grid', 'b-palms': 'banner-palms', 'b-gold': 'banner-gold' };
// Підкладка під прозорі іконки (як у Figma: Dota 2 і OW2 — білі, Deadlock — пісочна)
export const GAME_ICON_BG = { dota2: '#ffffff', ow2: '#ffffff', lol: '#ffffff', deadlock: '#bAAD94' };
