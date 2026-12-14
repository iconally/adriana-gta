// Bendros pagalbinės funkcijos ekranui ir telefonui.

export const MONTHS_LT = [
  'sausis', 'vasaris', 'kovas', 'balandis', 'gegužė', 'birželis',
  'liepa', 'rugpjūtis', 'rugsėjis', 'spalis', 'lapkritis', 'gruodis',
];

export function uid(len = 12) {
  const abc = 'abcdefghijkmnopqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => abc[b % abc.length]).join('');
}

export function randomRoom() {
  const abc = 'ABCDEFGHJKLMNPRSTUVZ';
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  return Array.from(bytes, (b) => abc[b % abc.length]).join('');
}

// "2016-03-14", "03-14", "3-14" -> "03-14". Kitaip null.
export function normMD(value) {
  if (!value) return null;
  const s = String(value).trim();
  let m = s.match(/^\d{4}-(\d{1,2})-(\d{1,2})$/) || s.match(/^(\d{1,2})-(\d{1,2})$/);
  if (!m) return null;
  const mm = Number(m[1]);
  const dd = Number(m[2]);
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;
  return `${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
}

export function mdFrom(month, day) {
  return `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

// Lietuviški berniukų vardai baigiasi -s (Jonas, Matas, Herkus...).
export function isBoy(name) {
  const first = String(name || '').trim().split(/\s+/)[0].toLowerCase();
  return first.endsWith('s');
}

// Vaikų drabužiai - ryškios neoninės (GTA) spalvos: mergaitėms - rožinės atspalviai, berniukams be rožinės.
export const GIRL_COLORS = [0xff3ea5, 0xff2bd6, 0xff5c8a, 0xd23cff, 0xff7ac4, 0xff1f6b];
export const BOY_COLORS = [0x2f8bff, 0x2de2e6, 0x3ddc84, 0xffd23f, 0xff7a3c, 0x8a5cff];

// Mokytojos užrašas ekrane: "Daiva" -> "Mokytoja Daiva" (jei sąraše jau parašyta "Mokytoja ..." - paliekam).
export function teacherLabel(name) {
  if (!name) return 'Mokytoja';
  return /mokytoj/i.test(name) ? name : `Mokytoja ${name}`;
}

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Šablonas: {vardas} - kaip yra, {vardas|s} - šauksmininkas (kreipiantis),
// {g:taiklus|taikli} - pagal vardo (vardas, jei nėra - mokytoja) giminę.
export function fill(template, vars = {}) {
  const who = vars.vardas ?? vars.mokytoja;
  return String(template)
    .replace(/\{(\w+)\|s\}/g, (_, k) => (vars[k] != null ? vocative(vars[k]) : `{${k}}`))
    .replace(/\{g:([^|}]*)\|([^}]*)\}/g, (_, m, f) => (isBoy(who) ? m : f))
    .replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`));
}

// Šauksmininkas kreipiniui: Tomas -> Tomai, Jurgis -> Jurgi, Kajus -> Kajau, Adelė -> Adele, Ieva -> Ieva.
export function vocative(name) {
  return String(name || '').split(/(\s+)/).map((w) => {
    const up = w.length > 1 && w === w.toUpperCase();
    const r = w.replace(/as$/i, 'ai').replace(/is$/i, 'i').replace(/ys$/i, 'y').replace(/us$/i, 'au').replace(/ė$/i, 'e');
    return up ? r.toUpperCase() : r;
  }).join('');
}

// Žodis pagal vardo giminę: gx('Ieva', 'Geriausias padėjėjas', 'Geriausia padėjėja').
export function gx(name, boy, girl) {
  return isBoy(name) ? boy : girl;
}

// Daiktavardis pagal skaičių: plural(12, 'žingsnis', 'žingsniai', 'žingsnių') -> "12 žingsnių".
export function plural(n, one, few, many) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  const w = (a >= 11 && a <= 19) || b === 0 ? many : b === 1 ? one : few;
  return `${n} ${w}`;
}

export class EventBus {
  constructor() { this._h = new Map(); }
  on(type, fn) {
    if (!this._h.has(type)) this._h.set(type, new Set());
    this._h.get(type).add(fn);
    return () => this._h.get(type)?.delete(fn);
  }
  emit(type, data) {
    for (const fn of this._h.get(type) || []) {
      try { fn(data); } catch (e) { console.error(`[bus] ${type}`, e); }
    }
  }
}

export function baseUrl() {
  const cfg = window.AGTA_CONFIG || {};
  if (cfg.PUBLIC_BASE_URL) return cfg.PUBLIC_BASE_URL.replace(/\/?$/, '/');
  return new URL('./', location.href).href;
}

export function netModeFromUrl() {
  const p = new URLSearchParams(location.search).get('net');
  return p === 'local' ? 'local' : 'auto';
}
