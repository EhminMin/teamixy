// Поточний список гравців із сервера. Дозволяє синхронно знайти гравця за id чи ніком
// у будь-якому компоненті (аватари, чат, запрошення) без прокидання props.
const EMPTY_LOOK = { banner: 'b-dusk', frame: null, title: null, skin: null };
let byId = {};
let byNick = {};

export function setPlayers(list) {
  byId = {};
  byNick = {};
  for (const p of list) { byId[p.id] = p; byNick[p.nick.toLowerCase()] = p; }
}
export const getPlayer = (id) => byId[id];
export const getPlayerByNick = (nick) => byNick[String(nick || '').toLowerCase()];
export const getLook = (id) => ({ ...EMPTY_LOOK, ...(byId[id]?.look || {}) });
