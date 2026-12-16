// Telefono puslapis: vardas + gimimo data -> avataras -> rolės mygtukai.

import { connectNet } from '../net.js';
import { MONTHS_LT, uid, mdFrom, netModeFromUrl } from '../common.js';
import { VERSION } from '../version.js';

// Vibracija tik po pirmo palietimo (kitaip naršyklė ją blokuoja ir rašo klaidą).
function buzz(pattern) {
  if (!navigator.vibrate) return;
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  navigator.vibrate(pattern);
}

const $ = (id) => document.getElementById(id);
document.getElementById('ver').textContent = VERSION;
const params = new URLSearchParams(location.search);
const room = (params.get('r') || '').toUpperCase();

const ui = {
  show(id) {
    for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
  },
  msg(title, text = '', btn = null) {
    $('msg-title').textContent = title;
    $('msg-text').textContent = text;
    const b = $('msg-btn');
    b.hidden = !btn;
    if (btn) { b.textContent = btn.label; b.onclick = btn.onClick; }
    ui.show('s-msg');
  },
};

const state = {
  net: null,
  store: null,
  me: null, // { pid, token, name, avatar }
  pid: null,
  sync: null,
  picked: null,
  synced: false,
  waitingClaim: false,
  lastRoleKey: '',
  lastResKey: '',
};

if (!room) {
  ui.msg('Nuskenuok QR kodą', 'Šį puslapį reikia atidaryti per QR kodą, rodomą dideliame ekrane.');
} else {
  start();
}

async function start() {
  const net = await connectNet({ side: 'phone', room, mode: netModeFromUrl() });
  state.net = net;
  // Vietiniame režime kiekvienas skirtukas - atskiras "telefonas".
  state.store = net.mode === 'local' ? sessionStorage : localStorage;
  state.pid = params.get('pid') || state.store.getItem('agta.pid') || uid();
  state.store.setItem('agta.pid', state.pid);
  const saved = JSON.parse(state.store.getItem(`agta.me.${room}`) || 'null');

  net.onStatus((s) => {
    $('net').className = `net ${s}`;
    if (s === 'online') hello();
  });
  net.on('sync', onSync);
  net.on('claimed', onClaimed);
  net.on('cue', (d) => {
    if (d.pid !== state.pid) return;
    const el = $('cue');
    el.textContent = d.text;
    el.hidden = false;
    el.classList.remove('show', 'go', 'wait');
    if (d.tone) el.classList.add(d.tone); // go - žalia, wait - raudona
    void el.offsetWidth;
    el.classList.add('show');
    if (d.buzz !== false) buzz([120, 60, 120]);
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.hidden = true; }, d.ms || 3500);
  });
  // Klasės nuotrauka finale: ateina dalimis, sudedam ir rodom su „Išsaugoti“ / „Dalintis“.
  const photoParts = new Map();
  let photoShown = '';
  net.on('photo', (d) => {
    if (!d || !d.id || photoShown === d.id) return;
    const got = photoParts.get(d.id) || [];
    got[d.i] = d.part;
    photoParts.set(d.id, got);
    if (got.filter(Boolean).length < d.n) return;
    photoShown = d.id;
    photoParts.clear();
    showPhoto(got.join(''));
    buzz([80, 40, 80]);
  });
  net.on('kick', (d) => {
    if (d.pid !== state.pid) return;
    forget();
    const text = d.why === 'perimta'
      ? 'Tavo vardu prisijungta kitame telefone.'
      : 'Vedėja tave atjungė.';
    ui.msg('Atsijungei', text, { label: 'Prisijungti iš naujo', onClick: () => showNames() });
  });

  if (saved?.token) state.me = { ...saved, avatar: null };
  ui.msg('Jungiamės...', 'Laukiam didžiojo ekrano.');

  setInterval(() => {
    if (!state.synced || (state.me?.token && !state.me.avatar)) hello();
  }, 3000);
  setInterval(() => { if (state.me?.avatar) state.net.send('ping', { pid: state.pid }); }, 15000);
  // Grįžus į naršyklę (atrakinus telefoną) - iškart pranešam ekranui ir atsinaujinam.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (state.me?.avatar) state.net.send('ping', { pid: state.pid });
    hello();
  });
  buildDateSelects();
}

function showPhoto(url) {
  const box = $('photo');
  const save = $('photo-save');
  const share = $('photo-share');
  const hint = $('photo-hint');
  const jus = !!state.me?.teacher;
  $('photo-img').src = url;
  box.hidden = false;
  box.scrollTop = 0;
  $('photo-close').onclick = () => { box.hidden = true; };
  let file = null;
  try {
    const bin = atob(url.split(',')[1]);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    file = new File([arr], 'Kaledos-2026.jpg', { type: 'image/jpeg' });
  } catch { file = null; }
  const canShare = !!(file && navigator.canShare && navigator.canShare({ files: [file] }));
  // iPhone/iPad: atsisiuntimas atidaro keistą „Download?“ langą, todėl „Išsaugoti“ atidaro bendrinimo
  // langą, kuriame yra „Išsaugoti vaizdą“ (nuotrauka iškart patenka į Nuotraukas).
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios && canShare) {
    save.removeAttribute('download');
    save.href = '#';
    save.onclick = (e) => { e.preventDefault(); navigator.share({ files: [file] }).catch(() => {}); };
    share.hidden = true;
    hint.textContent = jus
      ? 'Atsidariusiame lange pasirinkite „Išsaugoti vaizdą“ (Save Image).'
      : 'Atsidariusiame lange pasirink „Išsaugoti vaizdą“ (Save Image).';
    return;
  }
  save.setAttribute('download', 'Kaledos-2026.jpg');
  save.href = url;
  save.onclick = null;
  share.hidden = !canShare;
  share.onclick = canShare ? () => navigator.share({ files: [file], title: 'Klasės kalėdinė nuotrauka' }).catch(() => {}) : null;
  hint.textContent = jus
    ? 'Jei nepavyksta išsaugoti - ilgai paspauskite nuotrauką ir pasirinkite „Išsaugoti“.'
    : 'Jei nepavyksta išsaugoti - ilgai paspausk nuotrauką ir pasirink „Išsaugoti“.';
}

function hello() {
  if (state.me?.token && !state.me.avatar) {
    state.net.send('rejoin', { pid: state.pid, token: state.me.token, name: state.me.name });
  }
  state.net.send('hello', { pid: state.pid });
}

function forget() {
  state.me = null;
  state.store.removeItem(`agta.me.${room}`);
  state.lastRoleKey = '';
}

// ---------------- vardai ----------------
function onSync(d) {
  state.sync = d;
  state.synced = true;
  if (!state.me?.avatar) {
    if (!state.me?.token) {
      const onDate = !$('s-date').hidden;
      if (!onDate && !state.waitingClaim) showNames();
    }
    return;
  }
  render();
}

function showNames() {
  const box = $('names');
  box.innerHTML = '';
  const names = state.sync?.names || [];
  if (!names.length) {
    ui.msg('Palauk truputį', 'Ekrane dar neįkeltas klasės sąrašas.');
    return;
  }
  for (const n of names) {
    const b = document.createElement('button');
    b.className = `name${n.on ? ' on' : ''}`;
    b.textContent = n.n;
    if (n.on) b.title = 'Jau prisijungė';
    b.onclick = () => pickName(n.n, n.d !== false);
    box.appendChild(b);
  }
  ui.show('s-names');
}

function pickName(name, needDate = true) {
  state.picked = name;
  if (!needDate) {
    // namų versija be gimtadienių - prisijungiama iškart
    state.waitingClaim = true;
    state.net.send('claim', { pid: state.pid, name, md: null });
    ui.msg('Jungiamės...', `${name}`);
    setTimeout(() => { if (state.waitingClaim) { state.waitingClaim = false; showNames(); } }, 8000);
    return;
  }
  $('date-name').textContent = name;
  $('date-err').textContent = '';
  $('month').value = '';
  $('day').value = '';
  ui.show('s-date');
}

function buildDateSelects() {
  const m = $('month');
  const d = $('day');
  m.innerHTML = '<option value="">Mėnuo</option>' + MONTHS_LT.map((x, i) => `<option value="${i + 1}">${x}</option>`).join('');
  d.innerHTML = '<option value="">Diena</option>' + Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('');
  $('date-back').onclick = () => showNames();
  $('date-ok').onclick = () => {
    if (!m.value || !d.value) { $('date-err').textContent = 'Pasirink mėnesį ir dieną.'; return; }
    $('date-ok').disabled = true;
    $('date-err').textContent = '';
    state.waitingClaim = true;
    state.net.send('claim', { pid: state.pid, name: state.picked, md: mdFrom(m.value, d.value) });
    setTimeout(() => {
      if (state.waitingClaim) {
        state.waitingClaim = false;
        $('date-ok').disabled = false;
        $('date-err').textContent = 'Ekranas neatsako. Pabandyk dar kartą.';
      }
    }, 8000);
  };
}

function onClaimed(d) {
  if (d.pid !== state.pid) return;
  state.waitingClaim = false;
  $('date-ok').disabled = false;
  if (!d.ok) {
    if (d.err === 'rejoin') { forget(); if (state.synced) showNames(); return; }
    const errs = {
      data: 'Data nesutampa. Pabandyk dar kartą.',
      lock: `Per daug bandymų. Palauk ${d.wait || 15} s.`,
      nera: 'Tokio vardo sąraše nėra.',
    };
    $('date-err').textContent = errs[d.err] || 'Nepavyko. Pabandyk dar kartą.';
    if ($('s-date').hidden) showNames(); // namų versija (be datos) - grįžtam į vardų sąrašą
    return;
  }
  state.me = { pid: state.pid, token: d.token, name: d.name, avatar: d.avatar, teacher: !!d.teacher };
  state.store.setItem(`agta.me.${room}`, JSON.stringify({ token: d.token, name: d.name }));
  $('me-avatar').src = d.avatar || '';
  $('role-avatar').src = d.avatar || '';
  $('me-name').textContent = d.name;
  $('role-me').textContent = d.name;
  $('wait-text').textContent = d.teacher ? 'Jūs prisijungėte! Žiūrėkite į ekraną - ten jūsų avataras.' : 'Tu prisijungei! Žiūrėk į ekraną - ten tavo avataras.';
  ui.show('s-wait');
  buzz([40, 40, 40]);
  if (state.sync) setTimeout(render, 1200);
}

// Mokytojai - „jūs“ forma bendrose žinutėse (ekranas jas siunčia visiems vienodai).
const JUS = [['Žiūrėk į', 'Žiūrėkite į'], ['Šypsokis', 'Šypsokitės'], ['tavo telefone', 'jūsų telefone']];
function jus(text) {
  if (!state.me?.teacher || !text) return text;
  return JUS.reduce((t, [a, b]) => t.split(a).join(b), text);
}

// ---------------- rolė ir mygtukai ----------------
function render() {
  const s = state.sync;
  if (!s || !state.me?.avatar) return;
  $('pause').hidden = !s.paused;
  const roleId = s.roles?.map?.[state.pid];
  const role = roleId ? s.roles.defs[roleId] : null;

  if (s.phase === 'result' && renderResult(s)) return;
  state.lastResKey = '';
  if (s.phase === 'result' || !role) {
    $('wait-text').textContent = jus(s.phase === 'result' ? 'Misija baigta! Žiūrėk į ekraną.' : 'Žiūrėk į ekraną!');
    $('me-name').textContent = state.me.name;
    ui.show('s-wait');
    state.lastRoleKey = '';
    return;
  }

  // raktas keičiasi ir tada, kai scena pakeičia klausimą ar mygtukų užrašus (pvz. kinų viktorina)
  const key = `${s.stage}:${roleId}:${role.emoji}:${role.desc}:${role.buttons.map((b) => `${b.emoji}${b.label}`).join('|')}`;
  if (key !== state.lastRoleKey) {
    state.lastRoleKey = key;
    $('role-emoji').textContent = role.emoji;
    $('role-name').textContent = role.name;
    $('role-name').hidden = !role.name;
    $('role-desc').textContent = role.desc;
    const box = $('buttons');
    box.innerHTML = '';
    box.classList.toggle('row3', role.buttons.length === 3); // 3 mygtukai (pvz. ⬅️ ⬆️ ➡️) - vienoje eilėje
    for (const b of role.buttons) box.appendChild(makeButton(b));
    buzz(60);
  }
  const live = s.phase === 'play' || s.phase === 'lobby';
  $('role-state').textContent = (state.me?.teacher ? {
    lobby: 'Laukiam pradžios. Galite pasisveikinti!',
    intro: 'Tuoj prasidės! Pasiruoškite...',
    play: 'Spauskite!',
  } : {
    lobby: 'Laukiam pradžios. Gali pasisveikinti!',
    intro: 'Tuoj prasidės! Pasiruošk...',
    play: 'Spausk!',
  })[s.phase] || '';
  $('role-state').className = `state ${s.phase}`;
  // žemėlapio metu - kita misija vietoj laukiamojo kortelės
  const map = s.info?.map;
  $('next').hidden = !map;
  $('role-card').hidden = !!map;
  $('buttons').hidden = !!map; // žemėlapio metu mygtukų nėra - tik kita misija
  if (map) renderMap(map);
  // nuolatinė žinutė viršuje (pvz. „ATVIRUKAS PAS TAVE!“)
  const st = s.status;
  const mine = st ? (st.by && state.pid in st.by ? st.by[state.pid] : st.all) : null;
  const box = $('status');
  if (mine && mine.text && s.phase === 'play') {
    box.textContent = jus(mine.text);
    box.className = `status ${mine.tone || ''}`;
    box.hidden = false;
    if (mine.holder && !state.wasHolder) buzz([150, 60, 150]);
  } else {
    box.hidden = true;
  }
  state.wasHolder = !!(mine && mine.holder && s.phase === 'play');
  for (const btn of document.querySelectorAll('#buttons .act')) {
    const id = btn.dataset.id;
    const locked = !!(s.locks && id in s.locks && s.locks[id] !== state.pid);
    btn.classList.toggle('off', !live || locked);
    btn.classList.toggle('locked', locked);
    // „karštas“ mygtukas - žalias ir pulsuoja (pvz. koncerte, kai tavo grupės eilė groti)
    btn.classList.toggle('hot', !!(mine && mine.hot === id && s.phase === 'play'));
  }
  ui.show('s-role');
}

// ---------------- žemėlapis: kita misija ----------------
function renderMap(m) {
  const teacher = (m.tp || []).includes(state.pid);
  const n = m.next;
  $('next').classList.toggle('fin', !n);
  $('next-lbl').textContent = n ? `KITA MISIJA · ${n.nr} IŠ ${m.done.length}` : 'VISOS MISIJOS ĮVYKDYTOS!';
  $('next-icon').textContent = n ? n.icon : '🎄';
  $('next-title').textContent = n ? n.title : (teacher ? 'Ačiū, kad žaidėte!' : 'Ačiū, kad žaidei!');
  // Užduoties eilutės (didžiosiomis) prieš misiją nerodom - užtenka pavadinimo ir aprašymo.
  $('next-mission').textContent = n ? '' : 'LINKSMŲ KALĖDŲ!';
  $('next-mission').hidden = !!n;
  $('next-teaser').textContent = n ? n.teaser || '' : '';
  $('next-teaser').hidden = !(n && n.teaser);
  const dots = $('next-dots');
  dots.innerHTML = '';
  m.done.forEach((d, i) => {
    const el = document.createElement('i');
    if (d) el.className = 'd';
    else if (n && i === n.nr - 1) el.className = 'n';
    dots.appendChild(el);
  });
  const tb = $('next-teacher');
  tb.hidden = !(teacher && n && m.teacher);
  if (!tb.hidden) {
    tb.innerHTML = '<b></b>';
    tb.firstChild.textContent = `Jūsų vaidmuo: ${m.teacher.emoji} ${m.teacher.name}`;
  }
  $('role-state').textContent = n ? '' : 'Žaidimas baigtas! 🎉';
  $('role-state').className = 'state';
}

// ---------------- po misijos: asmeninis rezultatas ----------------
function renderResult(s) {
  const res = s.info?.result;
  const mine = res?.per?.[state.pid];
  if (!mine) return false;
  state.lastRoleKey = '';
  const key = JSON.stringify([res.nr, res.head, mine]);
  if (key === state.lastResKey) { ui.show('s-result'); return true; }
  state.lastResKey = key;
  $('res-avatar').src = state.me.avatar;
  $('res-me').textContent = state.me.name;
  const [head, ok] = mine.h || [res.head, res.ok];
  const h = $('res-head');
  h.textContent = ok ? `${head} 🎉` : head;
  h.className = `res-head${ok ? '' : ' no'}${head.length > 18 ? ' long' : head.length > 11 ? ' mid' : ''}`;
  $('res-sub').textContent = `${res.nr}. ${res.title}`;
  const aw = $('res-aw');
  aw.innerHTML = '';
  for (const a of mine.aw) {
    const d = document.createElement('div');
    d.className = 'award';
    d.innerHTML = '<span class="ai"></span><span></span>';
    d.firstChild.textContent = a.i;
    d.lastChild.textContent = a.t;
    aw.appendChild(d);
  }
  const box = $('res-mine');
  box.innerHTML = '';
  box.hidden = !mine.rows.length;
  if (mine.rows.length) {
    const t = document.createElement('div');
    t.className = 't';
    t.textContent = mine.t ? 'JŪSŲ MISIJA' : 'TAVO MISIJA';
    box.appendChild(t);
    for (const [label, v] of mine.rows) {
      const r = document.createElement('div');
      r.className = 'row';
      r.innerHTML = '<span></span><span class="v"></span>';
      r.firstChild.textContent = label;
      r.lastChild.textContent = v;
      box.appendChild(r);
    }
  }
  $('res-foot').textContent = jus(res.foot || '');
  ui.show('s-result');
  if (mine.aw.length) { confetti(); buzz([80, 60, 80, 60, 200]); } else buzz(60);
  return true;
}

function confetti() {
  const box = $('confetti');
  box.innerHTML = '';
  const cols = ['#ffd23f', '#ff3ea5', '#2de2e6', '#3ddc84', '#ff9a3c'];
  for (let i = 0; i < 40; i++) {
    const c = document.createElement('i');
    c.style.left = `${Math.random() * 100}%`;
    c.style.background = cols[i % cols.length];
    c.style.animationDuration = `${2.4 + Math.random() * 2}s`;
    c.style.animationDelay = `${Math.random() * 0.8}s`;
    box.appendChild(c);
  }
  clearTimeout(confetti.t);
  confetti.t = setTimeout(() => { box.innerHTML = ''; }, 5500);
}

function makeButton(def) {
  const btn = document.createElement('button');
  btn.className = 'act';
  btn.dataset.id = def.id;
  btn.innerHTML = `<span class="emo">${def.emoji}</span><span class="lbl"></span><span class="ok"></span><span class="cd"></span>`;
  btn.querySelector('.lbl').textContent = def.label;
  let busyUntil = 0;
  const press = (ev) => {
    ev.preventDefault();
    if (btn.classList.contains('off')) return;
    const now = Date.now();
    if (now < busyUntil) return;
    busyUntil = now + (def.cd || 1200);
    state.net.send('press', { pid: state.pid, a: def.id });
    buzz(25);
    const ok = btn.querySelector('.ok');
    ok.textContent = def.ok || '✓';
    btn.classList.remove('pop');
    void btn.offsetWidth;
    btn.classList.add('pop');
    const cd = btn.querySelector('.cd');
    cd.style.transition = 'none';
    cd.style.transform = 'scaleX(1)';
    void cd.offsetWidth;
    cd.style.transition = `transform ${def.cd || 1200}ms linear`;
    cd.style.transform = 'scaleX(0)';
  };
  btn.addEventListener('pointerdown', press);
  btn.addEventListener('click', (e) => e.preventDefault());
  return btn;
}
