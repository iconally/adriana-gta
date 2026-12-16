// Klasės sąrašo įkėlimas. Sąrašas su gimimo datomis ir avatarais
// laikomas TIK pristatymo kompiuteryje, niekada ne GitHub.
//
// Aplanko turinys:
//   klase.json      - sąrašas (žr. demo/klase-demo.json)
//   jonas.png ...   - vaikų avatarai (failų vardai nurodyti klase.json)
//   adriana.png     - Adrianos galva (nebūtina)

import { normMD, isBoy } from '../common.js';

const AVATAR_SIZE = 128;
let classMusic = null; // { url, name } - daina dubliams iš klasės aplanko
export const getClassMusic = () => classMusic;
// Fonas apskritime už vaiko (avatarai be fono - permatomi PNG). Vienodas visiems.
// null - fono nėra: matosi tik vaiko galva ir pečiai, už jų - žaidimo vaizdas.
const AVATAR_BG = null;
// Kontūras aplink iškirptą galvą (kai fono nėra), kad tamsūs plaukai nepradingtų tamsiame fone.
const AVATAR_OUTLINE = null; // pvz. '#ffffff' - plonas baltas kontūras

export async function loadRosterFromFiles(fileList) {
  // Paslėpti failai (pvz. „._klase.json“, „.DS_Store“) - Mac'as juos sukuria kopijuojant į USB; jų nepaisom.
  const all = Array.from(fileList || []).filter((f) => !f.name.startsWith('.'));
  // Imam tik failus, esančius pačiame pasirinktame aplanke, ne poaplankiuose (pvz. originalai/) -
  // kitaip to paties vardo originalas galėtų užgožti apdorotą avatarą.
  const depth = (f) => (f.webkitRelativePath || f.name).split('/').length;
  const top = all.filter((f) => depth(f) <= 2);
  const files = top.length ? top : all;
  const jsonFile = files.find((f) => f.name.toLowerCase() === 'klase.json') || files.find((f) => /\.json$/i.test(f.name));
  if (!jsonFile) throw new Error('Aplanke nerastas klase.json failas.');
  // Daina „Nepavykusiems dubliams“ (nebūtina): bet koks garso failas aplanke.
  // Laikoma tik naršyklės atmintyje - perkrovus puslapį aplanką reikia įkelti iš naujo.
  const audio = files.find((f) => /\.(mp3|m4a|aac|wav|ogg)$/i.test(f.name));
  if (classMusic) URL.revokeObjectURL(classMusic.url);
  classMusic = audio ? { url: URL.createObjectURL(audio), name: audio.name } : null;
  let data;
  try { data = JSON.parse(await jsonFile.text()); } catch {
    throw new Error(`Nepavyko perskaityti ${jsonFile.name}. Patikrink, ar tai tikrasis klasės failas.`);
  }
  const byName = new Map(files.map((f) => [f.name.toLowerCase(), f]));
  const findImage = (name) => (name ? byName.get(String(name).toLowerCase()) : null);
  return buildRoster(data, async (fileName) => {
    const f = findImage(fileName);
    return f ? fileToAvatar(f) : null;
  });
}

export async function loadDemoRoster() {
  const res = await fetch('demo/klase-demo.json', { cache: 'no-store' });
  if (!res.ok) throw new Error('Nepavyko įkelti demo klasės.');
  const roster = await buildRoster(await res.json(), async () => null);
  roster.demo = true;
  return roster;
}

async function buildRoster(data, loadImage) {
  const list = Array.isArray(data.vaikai) ? data.vaikai : [];
  const seen = new Set();
  const kids = [];
  const problems = [];
  for (const [i, v] of list.entries()) {
    const name = String(v.vardas || '').trim();
    // Gimimo data nebūtina: namų versijoje (be datų) prisijungiama tik pasirinkus vardą.
    const rawMD = v.gimimo_data == null ? '' : String(v.gimimo_data).trim();
    const md = rawMD ? normMD(rawMD) : null;
    if (!name) { problems.push(`${i + 1} eilutė: nėra vardo`); continue; }
    if (rawMD && !md) { problems.push(`${name}: neteisinga gimimo data "${v.gimimo_data}"`); continue; }
    if (seen.has(name.toLowerCase())) { problems.push(`${name}: vardas kartojasi (pridėk pavardės raidę)`); continue; }
    seen.add(name.toLowerCase());
    const avatar = (await loadImage(v.avataras)) || placeholderAvatar(name);
    // dublis - kuriame „Nepavykusių dublių“ kadre vaidina (klase.json, nebūtina)
    kids.push({ name, md, avatar, teacher: !!v.mokytoja, ...(v.dublis ? { dublis: String(v.dublis) } : {}) });
  }
  kids.sort((a, b) => a.name.localeCompare(b.name, 'lt'));
  const adriana = data.adriana ? await loadImage(data.adriana) : null;
  return { className: data.klase || '', kids, adriana, problems };
}

function fileToAvatar(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = c.height = AVATAR_SIZE;
      const ctx = c.getContext('2d');
      const s = Math.min(img.width, img.height);
      const r = AVATAR_SIZE / 2;
      // Aukštame portrete veidas būna viršutinėje dalyje - kvadratą imam aukščiau centro,
      // kad nenukirptų viršugalvio.
      const sx = (img.width - s) / 2;
      const sy = (img.height - s) * 0.4;
      if (!AVATAR_BG) {
        drawCutout(ctx, img, sx, sy, s);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/png'));
        return;
      }
      // Apvalus rėmelis - visi avatarai atrodo vienodai.
      ctx.fillStyle = '#14081f';
      ctx.beginPath(); ctx.arc(r, r, r - 1, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.beginPath(); ctx.arc(r, r, r - 6, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = AVATAR_BG;
      ctx.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE);
      ctx.drawImage(img, sx, sy, s, s, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
      ctx.restore();
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/png'));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error(`Nepavyko atidaryti ${file.name}`)); };
    img.src = url;
  });
}

// Permatomas avataras: galva be fono, apačia nukirpta apskritimo lanku,
// aplink - kontūras, jei AVATAR_OUTLINE nustatytas (lipduko efektas).
function drawCutout(ctx, img, sx, sy, s) {
  const size = AVATAR_SIZE;
  const k = AVATAR_OUTLINE ? 3 : 0; // kontūro storis
  const cut = document.createElement('canvas');
  cut.width = cut.height = size;
  const cc = cut.getContext('2d');
  cc.beginPath(); cc.arc(size / 2, size / 2, size / 2 - 1 - k, 0, Math.PI * 2); cc.clip();
  cc.drawImage(img, sx, sy, s, s, k, k, size - 2 * k, size - 2 * k);
  if (AVATAR_OUTLINE) {
    const sil = document.createElement('canvas');
    sil.width = sil.height = size;
    const sc = sil.getContext('2d');
    sc.drawImage(cut, 0, 0);
    sc.globalCompositeOperation = 'source-in';
    sc.fillStyle = AVATAR_OUTLINE;
    sc.fillRect(0, 0, size, size);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.drawImage(sil, Math.cos(a) * k, Math.sin(a) * k);
    }
  }
  ctx.drawImage(cut, 0, 0);
}

const PALETTE = ['#ff3ea5', '#2de2e6', '#ffb000', '#8a5cff', '#3ddc84', '#ff6b3d', '#4da3ff', '#ff5c8a'];
const BOY_PALETTE = ['#2de2e6', '#ffb000', '#8a5cff', '#3ddc84', '#ff6b3d', '#4da3ff'];

export function placeholderAvatar(name) {
  const c = document.createElement('canvas');
  c.width = c.height = AVATAR_SIZE;
  const ctx = c.getContext('2d');
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const pal = isBoy(name) ? BOY_PALETTE : PALETTE;
  const color = pal[h % pal.length];
  const r = AVATAR_SIZE / 2;
  ctx.fillStyle = '#14081f';
  ctx.beginPath(); ctx.arc(r, r, r - 2, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createLinearGradient(0, 0, 0, AVATAR_SIZE);
  g.addColorStop(0, color);
  g.addColorStop(1, '#2a0d45');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(r, r, r - 8, 0, Math.PI * 2); ctx.fill();
  const initials = name.split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase();
  ctx.font = `bold ${Math.round(AVATAR_SIZE * 0.42)}px Anton, Impact, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#14081f';
  ctx.strokeText(initials, r, r + 4);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(initials, r, r + 4);
  return c.toDataURL('image/png');
}
