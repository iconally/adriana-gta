// „Nepavykę dubliai“ - papildomi paveikslėliai, nupiešti kodu.
// Kiekvieną galima pakeisti tikru PNG per assets/manifest.json (tas pats raktas).

const OUT = '#14081f';

function tex(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return;
  const t = scene.textures.createCanvas(key, w, h);
  const ctx = t.getContext();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  draw(ctx, w, h);
  t.refresh();
}

function shape(ctx, path, fill, lw = 6, stroke = OUT) {
  ctx.beginPath();
  path(ctx);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}

function rr(ctx, x, y, w, h, r) {
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function stripes(c, x, y, w, h, n, skew) {
  c.save();
  c.beginPath(); rr(c, x, y, w, h, 8); c.clip();
  c.fillStyle = '#f5f0ff'; c.fillRect(x, y, w, h);
  c.fillStyle = '#14081f';
  const sw = w / n;
  for (let i = -1; i < n + 1; i += 2) {
    c.beginPath();
    c.moveTo(x + i * sw, y + h); c.lineTo(x + i * sw + skew, y);
    c.lineTo(x + (i + 1) * sw + skew, y); c.lineTo(x + (i + 1) * sw, y + h);
    c.closePath(); c.fill();
  }
  c.restore();
  c.lineWidth = 6; c.strokeStyle = OUT; c.beginPath(); rr(c, x, y, w, h, 8); c.stroke();
}

export function generateBlooperArt(scene) {
  // ---------- klaptukas: lenta ir atskira viršutinė dalis (ji „pliaukši“) ----------
  tex(scene, 'clap_board', 460, 300, (c) => {
    shape(c, (x) => rr(x, 6, 56, 448, 238, 14), '#1d1030');
    stripes(c, 6, 6, 448, 50, 8, 0);
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3;
    for (const y of [150, 220]) { c.beginPath(); c.moveTo(24, y); c.lineTo(436, y); c.stroke(); }
    c.beginPath(); c.moveTo(230, 150); c.lineTo(230, 286); c.stroke();
  });
  tex(scene, 'clap_top', 460, 56, (c) => stripes(c, 6, 4, 448, 48, 8, 30));

  // ---------- plaukimo akiniai ----------
  tex(scene, 'goggles', 150, 56, (c) => {
    c.lineWidth = 8; c.strokeStyle = '#ff3ea5';
    c.beginPath(); c.moveTo(4, 30); c.lineTo(146, 30); c.stroke();
    for (const x of [46, 104]) shape(c, (p) => p.ellipse(x, 30, 26, 20, 0, 0, Math.PI * 2), '#2de2e6', 6);
    c.fillStyle = 'rgba(255,255,255,.7)';
    for (const x of [38, 96]) { c.beginPath(); c.ellipse(x, 22, 8, 5, -0.5, 0, Math.PI * 2); c.fill(); }
  });

  // ---------- ledo ritulio lazda ir ritulys ----------
  tex(scene, 'hockey_stick', 70, 200, (c) => {
    shape(c, (p) => { p.moveTo(50, 6); p.lineTo(62, 10); p.lineTo(30, 170); p.lineTo(64, 176); p.lineTo(60, 194); p.lineTo(8, 190); p.lineTo(16, 168); p.closePath(); }, '#c98a4b', 5);
    c.fillStyle = '#14081f'; c.fillRect(14, 172, 44, 8);
  });

  // ---------- gitara ----------
  tex(scene, 'guitar', 220, 110, (c) => {
    shape(c, (p) => rr(p, 120, 46, 92, 16, 6), '#8a5a33', 5);
    for (let i = 0; i < 4; i++) { c.fillStyle = '#ffd23f'; c.fillRect(132 + i * 18, 44, 4, 20); }
    shape(c, (p) => { p.ellipse(52, 54, 46, 40, 0, 0, Math.PI * 2); }, '#ff3ea5', 6);
    shape(c, (p) => { p.ellipse(96, 54, 32, 30, 0, 0, Math.PI * 2); }, '#ff3ea5', 6);
    c.fillStyle = '#ff3ea5'; c.fillRect(56, 30, 40, 48);
    shape(c, (p) => p.arc(72, 54, 14, 0, Math.PI * 2), '#14081f', 0);
    c.strokeStyle = '#f5f0ff'; c.lineWidth = 2;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(40, 48 + i * 4); c.lineTo(210, 48 + i * 4); c.stroke(); }
  });

  // ---------- mikrofonas ----------
  tex(scene, 'mic', 60, 140, (c) => {
    shape(c, (p) => rr(p, 22, 52, 16, 84, 6), '#3b3b5c', 5);
    shape(c, (p) => p.arc(30, 32, 26, 0, Math.PI * 2), '#c9c4dc', 6);
    c.strokeStyle = 'rgba(20,8,31,.45)'; c.lineWidth = 2;
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(10, 32 + i * 8); c.lineTo(50, 32 + i * 8); c.stroke(); }
  });

  // ---------- panda ----------
  tex(scene, 'panda', 200, 190, (c) => {
    shape(c, (p) => p.ellipse(100, 128, 76, 60, 0, 0, Math.PI * 2), '#ffffff', 7);
    for (const x of [42, 158]) shape(c, (p) => p.ellipse(x, 140, 24, 34, 0, 0, Math.PI * 2), '#1d1030', 6);
    for (const x of [44, 156]) shape(c, (p) => p.arc(x, 36, 22, 0, Math.PI * 2), '#1d1030', 6);
    shape(c, (p) => p.arc(100, 74, 62, 0, Math.PI * 2), '#ffffff', 7);
    for (const x of [74, 126]) shape(c, (p) => p.ellipse(x, 70, 16, 22, x < 100 ? 0.5 : -0.5, 0, Math.PI * 2), '#1d1030', 0);
    c.fillStyle = '#ffffff';
    for (const x of [76, 124]) { c.beginPath(); c.arc(x, 66, 6, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = '#14081f';
    for (const x of [77, 123]) { c.beginPath(); c.arc(x, 67, 3, 0, Math.PI * 2); c.fill(); }
    shape(c, (p) => p.ellipse(100, 94, 12, 8, 0, 0, Math.PI * 2), '#1d1030', 0);
    c.lineWidth = 4; c.strokeStyle = OUT;
    c.beginPath(); c.arc(100, 100, 14, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke();
    c.fillStyle = 'rgba(255,62,165,.35)';
    for (const x of [58, 142]) { c.beginPath(); c.arc(x, 96, 10, 0, Math.PI * 2); c.fill(); }
  });

  // ---------- teniso tinklas ----------
  tex(scene, 'tn_net', 520, 200, (c) => {
    c.strokeStyle = 'rgba(245,240,255,.85)'; c.lineWidth = 3;
    for (let x = 10; x <= 510; x += 22) { c.beginPath(); c.moveTo(x, 20); c.lineTo(x, 196); c.stroke(); }
    for (let y = 20; y <= 196; y += 22) { c.beginPath(); c.moveTo(10, y); c.lineTo(510, y); c.stroke(); }
    shape(c, (p) => rr(p, 4, 8, 512, 16, 6), '#f5f0ff', 5);
    for (const x of [4, 504]) shape(c, (p) => rr(p, x, 8, 12, 190, 4), '#3b3b5c', 4);
  });
  // tinklas, kuriuo apsivyniojama (kreivas)
  tex(scene, 'tn_net_wrap', 240, 300, (c) => {
    // tinklo „maišas“: tinklelis ovale, aplink - virvė
    c.save();
    c.beginPath(); c.ellipse(120, 150, 112, 142, 0, 0, Math.PI * 2); c.clip();
    c.strokeStyle = 'rgba(245,240,255,.85)'; c.lineWidth = 3;
    for (let x = -60; x <= 300; x += 22) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 60, 300); c.stroke(); }
    for (let x = -60; x <= 300; x += 22) { c.beginPath(); c.moveTo(x + 60, 0); c.lineTo(x, 300); c.stroke(); }
    c.restore();
    c.strokeStyle = '#f5f0ff'; c.lineWidth = 6;
    c.beginPath(); c.ellipse(120, 150, 112, 142, 0, 0, Math.PI * 2); c.stroke();
  });

  // ---------- disko rutulys ----------
  tex(scene, 'disco_ball', 128, 128, (c) => {
    c.save();
    c.beginPath(); c.arc(64, 64, 58, 0, Math.PI * 2); c.clip();
    c.fillStyle = '#b8bfd6'; c.fillRect(0, 0, 128, 128);
    const cols = ['#e8ecff', '#9aa3c4', '#d6dcf2', '#7e88ad', '#ffffff', '#c3c9e3'];
    for (let y = 0; y < 128; y += 14) {
      for (let x = (y / 14) % 2 ? -7 : 0; x < 128; x += 14) { c.fillStyle = cols[(x * 7 + y * 3) % cols.length]; c.fillRect(x + 1, y + 1, 12, 12); }
    }
    c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(42, 38, 16, 10, -0.6, 0, Math.PI * 2); c.fill();
    c.restore();
    c.lineWidth = 5; c.strokeStyle = OUT; c.beginPath(); c.arc(64, 64, 58, 0, Math.PI * 2); c.stroke();
  });

  // ---------- popierinis lėktuvėlis ----------
  tex(scene, 'paper_plane', 96, 52, (c) => {
    shape(c, (p) => { p.moveTo(92, 8); p.lineTo(6, 22); p.lineTo(34, 30); p.closePath(); }, '#ffffff', 4);
    shape(c, (p) => { p.moveTo(92, 8); p.lineTo(34, 30); p.lineTo(40, 46); p.closePath(); }, '#dcd6f0', 4);
  });

  // ---------- kreida ----------
  tex(scene, 'chalk', 40, 14, (c) => shape(c, (p) => rr(p, 2, 2, 36, 10, 4), '#ffffff', 3));

  // ---------- konfeti ----------
  tex(scene, 'confetti', 14, 8, (c) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 14, 8); });

  // ---------- garso/judesio dėmelė ----------
  tex(scene, 'drop', 22, 28, (c) => shape(c, (p) => { p.moveTo(11, 2); p.quadraticCurveTo(22, 18, 11, 26); p.quadraticCurveTo(0, 18, 11, 2); }, '#4da3ff', 3));

  // ---------- sniego senis iš dviejų dalių (galva nukrenta) ----------
  tex(scene, 'snow_body', 220, 260, (c) => {
    shape(c, (p) => p.arc(110, 180, 76, 0, Math.PI * 2), '#f5f8ff', 6);
    shape(c, (p) => p.arc(110, 70, 58, 0, Math.PI * 2), '#f5f8ff', 6);
    c.fillStyle = '#14081f';
    for (const y of [50, 80, 110]) { c.beginPath(); c.arc(110, y, 6, 0, Math.PI * 2); c.fill(); }
    c.lineWidth = 8; c.strokeStyle = '#8a5a33';
    c.beginPath(); c.moveTo(56, 70); c.lineTo(10, 30); c.stroke();
    c.beginPath(); c.moveTo(164, 70); c.lineTo(210, 30); c.stroke();
  });
  tex(scene, 'snow_head', 120, 120, (c) => {
    shape(c, (p) => p.arc(60, 62, 50, 0, Math.PI * 2), '#f5f8ff', 6);
    c.fillStyle = '#14081f';
    for (const x of [44, 76]) { c.beginPath(); c.arc(x, 52, 6, 0, Math.PI * 2); c.fill(); }
    shape(c, (p) => { p.moveTo(58, 62); p.lineTo(108, 70); p.lineTo(58, 76); p.closePath(); }, '#ff9a3c', 4);
    c.lineWidth = 4; c.strokeStyle = OUT;
    c.beginPath(); c.arc(60, 78, 16, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke();
  });

  // ---------- smuiko strykas ----------
  tex(scene, 'violin_bow', 190, 20, (c) => {
    shape(c, (p) => rr(p, 4, 6, 182, 8, 4), '#8a5a33', 4);
    c.lineWidth = 2; c.strokeStyle = '#f5f0ff';
    c.beginPath(); c.moveTo(12, 16); c.lineTo(178, 16); c.stroke();
  });

  // ---------- įvertinimo kortelė su skaičiumi (skaičius - tekstu kode) ----------
  tex(scene, 'score_blank', 120, 140, (c) => {
    shape(c, (p) => rr(p, 6, 6, 108, 100, 10), '#ffffff', 6);
    shape(c, (p) => rr(p, 52, 104, 16, 32, 4), '#8a5a33', 5);
  });
}
