// „Nepavykę dubliai“ - linksma filmo pabaiga po visų misijų.
// Iš anksto sugalvotas scenarijus: kiekvienas vaikas pasirodo po kartą (klase.json "dublis"),
// kiekvienas dublis - klaptukas, trumpa scena, nesėkmė, sustingęs kadras su užrašu.
// Pabaigoje - titrai su visais vaikais. Muzika - daina iš klasės aplanko arba sava melodija.

import { C, headText, bodyText, cityBackdrop, snow } from '../fx.js';
import { isBoy, GIRL_COLORS, BOY_COLORS, shuffle, teacherLabel } from '../../common.js';
import { avatarKey, loadAllAvatars } from '../tribune.js';
import { getClassMusic } from '../roster.js';

// Vaidmenys (klase.json: "dublis": "ledas-ritulys" ir pan.). Vaikai be vaidmens - į laisvus atsitiktinai.
export const DUB_SLOTS = [
  'laiptai-1', 'laiptai-2', 'pamoka-perduoda', 'pamoka-deda', 'balos', 'ledas-ciuozia', 'ledas-ritulys',
  'podiumas', 'smuikas', 'gitara', 'solo', 'panda',
  'tenisas-ace', 'tenisas-padavimas', 'tenisas-rakete', 'tenisas-tinklas', 'robotas',
];

export function castFor(kids) {
  const cast = {};
  const free = [];
  for (const k of kids) {
    if (k.dublis && DUB_SLOTS.includes(k.dublis) && !cast[k.dublis]) cast[k.dublis] = k.name;
    else free.push(k.name);
  }
  const open = DUB_SLOTS.filter((s) => !cast[s]);
  shuffle(free).forEach((n, i) => { if (open[i]) cast[open[i]] = n; });
  return cast;
}

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
function tintOf(name) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const colors = isBoy(name) ? BOY_COLORS : GIRL_COLORS;
  return colors[h % colors.length];
}
const andList = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ir ${names[names.length - 1]}`);
// Tempas: kad vaikai spėtų perskaityti vardus ir užrašus.
const SLOW = 0.85;                       // visų dublių judesių greitis (1 - pradinis)
const CLAP_MS = 1500, CLAP_SUB_MS = 1000; // kiek matosi klaptukas su vardais
const CAP_MS = 2800, CAP_SUB_MS = 2400;   // kiek matosi sustingęs kadras su užrašu
const CONFETTI = [0xff3ea5, 0x2de2e6, 0xffd23f, 0x3ddc84, 0x8a5cff, 0xff9a3c];

export class DubliaiScene extends Phaser.Scene {
  constructor() { super('Dubliai'); }

  create() {
    this.A = window.AGTA;
    const host = this.A.host;
    loadAllAvatars(this, host);
    const kids = host.roster.kids.filter((k) => !k.teacher);
    this.kidNames = kids.map((k) => k.name).sort((a, b) => a.localeCompare(b, 'lt'));
    this.cast = castFor(kids);
    const t = host.roster.kids.find((k) => k.teacher);
    this.teacherName = t ? t.name : 'Daiva';
    this.shots = this.buildShots();
    this.run = 0;
    this.idx = -1;
    this.musicOff = false;
    this.time.timeScale = SLOW;
    this.tweens.timeScale = SLOW;

    const kb = this.input.keyboard;
    kb.on('keydown-ENTER', () => this.onEnter());
    kb.on('keydown-SPACE', () => this.onEnter());
    kb.on('keydown-R', () => this.scene.restart());
    this.events.once('shutdown', () => this.stopMusic());

    this.startMusic();
    this.intro();
  }

  // ---------------- scenarijus ----------------
  // Dubliai sumaišyti: dvi to paties vietos scenos neina viena po kitos, mokytoja - paskutinė.
  buildShots() {
    const c = this.cast;
    const all = [
      { loc: 'mokykla', who: [c['laiptai-1'], c['laiptai-2']], cap: 'Mandarinas laimėjo', fn: this.gLaiptai },
      { loc: 'mokykla', who: [c['pamoka-perduoda'], c['pamoka-deda']], cap: 'Dėjimas! ...į mokytojos rankas', fn: this.gPamoka },
      { loc: 'gatve', who: [c.balos], cap: '50 m laisvuoju stiliumi. Baloje.', fn: this.gBalos },
      { loc: 'gatve', who: [c['ledas-ciuozia'], c['ledas-ritulys']], cap: 'Dailusis čiuožimas - 10. Ledo ritulys - 0.', fn: this.gLedas },
      { loc: 'sou', who: [c.podiumas], cap: 'Per daug disko', fn: this.gPodiumas },
      { loc: 'koncertas', who: [c.smuikas], cap: 'Per karštas solo', fn: this.gSmuikas },
      { loc: 'koncertas', who: [c.gitara], cap: 'Roko žvaigždė... numušta', fn: this.gGitara },
      { loc: 'koncertas', who: [c.solo], cap: 'Per aukšta nata', fn: this.gSolo },
      { loc: 'kinu', who: [c.panda], cap: 'Pagauta: 1 panda', fn: this.gPanda },
      { loc: 'tenisas', who: [c['tenisas-ace']], cap: 'Ace... aplink Žemę', fn: this.gAce },
      { loc: 'tenisas', who: [c['tenisas-padavimas']], cap: 'Kamuoliukas liko girliandoje', fn: this.gPadavimas },
      { loc: 'tenisas', who: [c['tenisas-rakete']], cap: 'Raketė išskrido, kamuoliukas - ne', fn: this.gRakete },
      { loc: 'tenisas', who: [c['tenisas-tinklas']], cap: 'Tenisas ant ledo', fn: this.gTinklas },
      { loc: 'robotas', who: [c.robotas], cap: 'Ippon! ...eglutei irgi', fn: this.gRobotas },
      { loc: 'sou', who: ['Adriana'], cap: 'Žvaigždė nusileido... į pusnį', fn: this.gAdriana },
    ].filter((x) => x.who.some(Boolean));
    const last = { loc: 'mokykla', who: [this.teacherName], cap: 'Visi labai uoliai rašo...', fn: this.gDaiva };
    const ok = (list) => list.every((x, i) => i === 0 || x.loc !== list[i - 1].loc) && (!list.length || list[list.length - 1].loc !== last.loc);
    let order = null;
    for (let t = 0; t < 2000 && !order; t++) { const o = shuffle([...all]); if (ok(o)) order = o; }
    if (!order) {
      // atsarginis variantas: kas kartą imama vieta, kurios liko daugiausiai (ir ne ta pati kaip ką tik)
      const left = [...all]; order = [];
      while (left.length) {
        const prev = order.length ? order[order.length - 1].loc : null;
        const cnt = {}; left.forEach((x) => { cnt[x.loc] = (cnt[x.loc] || 0) + 1; });
        const cand = left.filter((x) => x.loc !== prev).sort((p, q) => cnt[q.loc] - cnt[p.loc]);
        const pickOne = cand[0] || left[0];
        order.push(pickOne); left.splice(left.indexOf(pickOne), 1);
      }
    }
    return [...order, last].map((x, i) => ({ ...x, label: `DUBLIS ${i + 1}`, sub: false }));
  }

  // ---------------- muzika ----------------
  startMusic() {
    const m = getClassMusic();
    if (m) {
      this.audio = new Audio(m.url);
      this.audio.volume = 0.85;
      this.audio.loop = true; // jei daina trumpesnė už dublius
      this.audio.play().catch(() => { this.audio = null; this.synth(); });
    } else this.synth();
  }

  // sava melodija: taktai planuojami naršyklės laikmačiu (scenos laikmačiai valomi tarp dublių)
  synth() {
    let bar = 0;
    const step = () => {
      if (this.musicOff) return;
      const d = this.A.sfx.chase(bar++);
      setTimeout(step, d * 1000);
    };
    step();
  }

  fadeMusic(ms) {
    this.musicOff = true;
    if (!this.audio) return;
    const a = this.audio;
    const v0 = a.volume;
    this.tweens.addCounter({ from: 1, to: 0, duration: ms, onUpdate: (tw) => { a.volume = v0 * tw.getValue(); }, onComplete: () => a.pause() });
  }

  stopMusic() {
    this.musicOff = true;
    if (this.audio) { this.audio.pause(); this.audio = null; }
  }

  // pauzė (P): sustabdo ir dainą
  onPauseToggle(on) {
    if (!this.audio || this.musicOff) return;
    if (on) this.audio.pause(); else this.audio.play().catch(() => {});
  }

  // ---------------- valdymas ----------------
  onEnter() {
    if (this.mode === 'intro') this.next(0);
    else if (this.mode === 'play') this.next(this.idx + 1);
    else if (this.mode === 'credits') this.finishCredits(true);
    else if (this.mode === 'end') this.A.go('Map');
  }

  at(ms, fn) {
    const r = this.run;
    this.time.delayedCall(ms, () => { if (r === this.run) fn(); });
  }

  // veiksmas dubliui: laikas skaičiuojamas nuo klaptuko pabaigos
  on(ms, fn) { this.at(this.T0 + ms, fn); }

  clearStage() {
    this.tweens.killAll();
    this.tweens.resumeAll();
    this.time.removeAllEvents();
    for (const o of [...this.children.list]) o.destroy();
    this.cameras.main.resetFX();
  }

  next(i) {
    this.run += 1;
    this.idx = i;
    if (i >= this.shots.length) { this.credits(); return; }
    const shot = this.shots[i];
    this.clearStage();
    this.mode = 'play';
    this.T0 = (shot.sub ? CLAP_SUB_MS : CLAP_MS) + 160;
    const dur = shot.fn.call(this, shot.who);
    const names = shot.who.filter(Boolean);
    this.clapper(shot.label, andList(names), shot.sub);
    this.at(this.T0 + dur, () => this.freeze(shot.cap, () => this.next(i + 1), shot.sub ? CAP_SUB_MS : CAP_MS));
  }

  // ---------------- bendri elementai ----------------
  intro() {
    this.clearStage();
    this.mode = 'intro';
    this.add.rectangle(960, 540, 1920, 1080, 0x14081f);
    this.filmStrip();
    snow(this, 5);
    headText(this, 960, 330, '🎬', 130, C.white);
    const t = headText(this, 960, 520, 'NEPAVYKĘ DUBLIAI', 150, C.yellow).setScale(0.3);
    this.tweens.add({ targets: t, scale: 1, duration: 500, ease: 'Back.Out' });
    bodyText(this, 960, 660, 'GTA - Gabioji Talentingoji Adriana', 40, C.white);
    this.A.sfx.horn();
    this.at(2800, () => this.next(0));
  }

  filmStrip() {
    const g = this.add.graphics().setDepth(50);
    g.fillStyle(0x000000, 1).fillRect(0, 0, 1920, 96).fillRect(0, 984, 1920, 96);
    g.fillStyle(0xf5f0ff, 0.85);
    for (let x = 20; x < 1920; x += 80) { g.fillRoundedRect(x, 28, 44, 40, 6); g.fillRoundedRect(x, 1012, 44, 40, 6); }
  }

  clapper(label, names, sub) {
    const k = sub ? 0.8 : 1;
    const box = this.add.container(960, 1450).setDepth(3000).setScale(1.15 * k);
    const board = this.add.image(0, 0, 'clap_board');
    const top = this.add.image(-226, -144, 'clap_top').setOrigin(0.02, 1).setAngle(-28);
    const lab = headText(this, 0, -40, label, 60, C.white);
    const who = bodyText(this, 0, 52, names, 30, C.yellow, { wordWrap: { width: 420 } });
    box.add([board, top, lab, who]);
    const tIn = sub ? 150 : 220;
    const tClap = sub ? 220 : 380;
    const tOut = sub ? CLAP_SUB_MS : CLAP_MS;
    this.tweens.add({ targets: box, y: 540, duration: tIn, ease: 'Quad.Out' });
    this.at(tClap, () => {
      this.tweens.add({ targets: top, angle: 0, duration: 70, ease: 'Quad.In' });
      this.A.sfx.click();
      const go = headText(this, 0, 205, 'VEIKSMAS!', 58, C.yellow);
      box.add(go);
    });
    this.at(tOut, () => this.tweens.add({ targets: box, y: 1500, duration: 150, ease: 'Quad.In', onComplete: () => box.destroy() }));
  }

  freeze(caption, then, ms) {
    // sustabdom esamus judesius (ne visą valdiklį - kitaip neveiktų ir naujieji)
    for (const tw of this.tweens.getTweens()) tw.pause();
    for (const o of this.children.list) if (o.type === 'ParticleEmitter') o.pause();
    this.A.sfx.thud();
    this.add.rectangle(960, 540, 1920, 1080, 0x2a0d45, 0.25).setDepth(1900);
    const flash = this.add.rectangle(960, 540, 1920, 1080, 0xffffff, 0.8).setDepth(1901);
    this.tweens.add({ targets: flash, alpha: 0, duration: 220 });
    this.add.rectangle(960, 985, 1920, 150, 0x14081f, 0.88).setDepth(1902);
    const cap = headText(this, 960, 985, caption, 66, C.yellow).setDepth(1903).setScale(0.6);
    this.tweens.add({ targets: cap, scale: 1, duration: 220, ease: 'Back.Out' });
    const stamp = headText(this, 1500, 190, 'STOP!\nKARTOJAM!', 76, C.red).setDepth(1904).setAngle(-10).setScale(2.2).setAlpha(0);
    this.tweens.add({ targets: stamp, scale: 1, alpha: 1, duration: 200, ease: 'Quad.In' });
    this.at(ms, then);
  }

  pop(text, x, y, size, color, depth = 1500) {
    const t = headText(this, x, y, text, size, color).setDepth(depth).setScale(0.3);
    this.tweens.add({ targets: t, scale: 1, duration: 260, ease: 'Back.Out' });
    return t;
  }

  note(x, y, color = C.yellow) {
    const t = bodyText(this, x, y, pick(['♪', '♫', '♬']), 46, color).setDepth(900);
    this.tweens.add({ targets: t, y: y - 170, x: x + rand(-40, 40), alpha: 0, duration: 900, onComplete: () => t.destroy() });
  }

  dizzy(x, y, depth = 950) {
    const ring = this.add.container(x, y).setDepth(depth);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      ring.add(this.add.image(Math.cos(a) * 60, Math.sin(a) * 20, 'star').setScale(0.5));
    }
    this.tweens.add({ targets: ring, angle: 360, duration: 700, repeat: -1 });
    return ring;
  }

  // objektas skrenda lanku (h - aukštis), gali suktis
  arc(obj, x2, y2, h, dur, { delay = 0, spin = 0, ease = 'Linear', onDone } = {}) {
    let x1; let y1; let a1;
    return this.tweens.addCounter({
      from: 0, to: 1, duration: dur, delay, ease,
      onStart: () => { x1 = obj.x; y1 = obj.y; a1 = obj.angle; },
      onUpdate: (tw) => {
        if (x1 === undefined) return;
        const t = tw.getValue();
        obj.x = x1 + (x2 - x1) * t;
        obj.y = y1 + (y2 - y1) * t - h * 4 * t * (1 - t);
        if (spin) obj.angle = a1 + spin * t;
      },
      onComplete: () => { if (onDone) onDone(); },
    });
  }

  // vaikas: neoninis kūnas + tikra galva (avataras)
  kid(name, x, y, s = 1.5, pose = null, depth = 20) {
    const box = this.add.container(x, y).setScale(s).setDepth(depth);
    const body = this.add.image(0, 0, pose ? `fn_kid_${pose}` : 'kid_body').setOrigin(0.5, 1).setTint(tintOf(name));
    const key = this.textures.exists(avatarKey(name)) ? avatarKey(name) : 'dot';
    const head = this.add.image(0, -170, key).setDisplaySize(96, 96);
    const tag = bodyText(this, 0, 24, name, 24, C.yellow);
    box.add([body, head, tag]);
    return { box, body, head, tag, s, name };
  }

  // galvos vieta ekrane (atsižvelgiant į pasvirimą)
  headAt(k, lift = 0) {
    const r = (170 + lift) * k.box.scaleY;
    return { x: k.box.x + r * Math.sin(k.box.rotation), y: k.box.y - r * Math.cos(k.box.rotation) };
  }

  teacherFig(x, y, s, facing) {
    const box = this.add.container(x, y).setScale(s).setDepth(15);
    const body = this.add.image(0, 0, facing ? 'teacher_body' : 'teacher_back').setOrigin(0.5, 1);
    const fk = this.textures.exists(avatarKey(this.teacherName)) ? avatarKey(this.teacherName) : 'teacher_face';
    const face = this.add.image(0, -290, fk).setDisplaySize(104, 104).setVisible(facing);
    const hair = this.add.image(0, -292, 'teacher_hair').setTint(0x8a5a33).setScale(0.95).setVisible(!facing);
    const tag = bodyText(this, 0, 26, teacherLabel(this.teacherName), 28, C.yellow);
    box.add([body, face, hair, tag]);
    return { box, body, face, hair };
  }

  bg(key) { return this.add.image(960, 540, key).setDisplaySize(1920, 1080).setDepth(-100); }

  street() {
    cityBackdrop(this, { skylineY: 830 });
    this.add.rectangle(960, 975, 1920, 230, 0xe9eefc).setDepth(-60);
    this.add.rectangle(960, 862, 1920, 8, 0xffffff).setDepth(-59);
  }

  tennisSet() {
    this.bg('tennis_bg');
    const man = this.add.image(1480, 950, 'tn_snowman').setOrigin(0.5, 1).setDepth(6);
    return { man };
  }

  tennisKid(name) {
    const k = this.kid(name, 520, 950, 1.5, 'hips');
    const racket = this.add.image(62, -70, 'tn_racket').setOrigin(0.5, 0.9).setAngle(35).setScale(0.75);
    k.box.add(racket);
    k.racket = racket;
    return k;
  }

  garland(y = 120) {
    const g = this.add.graphics().setDepth(30);
    g.lineStyle(5, 0x2b5d34, 1);
    g.beginPath();
    for (let x = 0; x <= 1920; x += 20) { const yy = y + Math.sin(x / 160) * 30; if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy); }
    g.strokePath();
    const lights = [];
    for (let x = 60; x < 1920; x += 120) {
      const yy = y + Math.sin(x / 160) * 30 + 14;
      lights.push(this.add.circle(x, yy, 13, CONFETTI[(x / 120 | 0) % CONFETTI.length]).setStrokeStyle(4, 0x14081f).setDepth(31));
    }
    return lights;
  }

  // ================= DUBLIAI =================

  // Laiptai: knygų bokštas, mandarino žievė, knygos ant galvų
  gLaiptai([A, B]) {
    this.add.tileSprite(960, 540, 1920, 1080, 'school_wall_tile').setDepth(-100);
    const g = this.add.graphics().setDepth(-50);
    g.fillStyle(0x3b2a4a, 1).fillRect(0, 900, 1920, 180);
    for (let i = 0; i < 8; i++) {
      const x = 780 + i * 150;
      const y = 900 - (i + 1) * 64;
      g.fillStyle(0x8a5a33, 1).fillRect(x, y, 1920 - x, 64);
      g.fillStyle(0xc98a4b, 1).fillRect(x, y, 1920 - x, 12);
    }
    this.add.image(640, 900, 'mandarin').setScale(1.2, 0.35).setDepth(5);
    const a = A ? this.kid(A, 380, 900, 1.5) : null;
    const b = B ? this.kid(B, 170, 900, 1.5) : null;
    const carrier = a || b;
    const other = a && b ? b : null;
    const top = carrier.box.y - (170 + 48) * 1.5;
    const books = [0, 1, 2, 3, 4].map((i) => this.add.image(carrier.box.x + rand(-8, 8), top + 8 - i * 40, 'book')
      .setScale(1.3).setAngle(rand(-6, 6)).setDepth(40));
    this.on(0, () => {
      this.tweens.add({ targets: [carrier.box, ...books], x: '+=240', duration: 1000 });
      if (other) this.tweens.add({ targets: other.box, x: '+=240', duration: 1000 });
      this.tweens.add({ targets: carrier.box, angle: { from: -4, to: 4 }, yoyo: true, repeat: 3, duration: 125 });
      for (let i = 0; i < 4; i++) this.time.delayedCall(i * 250, () => this.A.sfx.step());
    });
    this.on(1000, () => {
      this.A.sfx.boing();
      carrier.tag.setVisible(false);
      this.tweens.add({ targets: carrier.box, angle: -82, y: carrier.box.y - 10, duration: 260, ease: 'Quad.In' });
      this.pop('OI!', carrier.box.x + 60, 480, 80, C.orange);
    });
    this.on(1300, () => {
      const fallen = { x: carrier.box.x - 252, y: carrier.box.y - 46 };
      books.forEach((bk, i) => {
        let tx; let ty;
        if (other && i >= 2) {
          const h = this.headAt(other, 60);
          tx = h.x + rand(-6, 6); ty = h.y - (i - 2) * 30;
        } else { tx = fallen.x + rand(-10, 10); ty = fallen.y - 60 - (other ? i : i * 0.6) * 30; }
        this.arc(bk, tx, ty, rand(220, 320), 620, { delay: i * 70, spin: pick([360, -360, 540]) });
      });
    });
    this.on(2050, () => {
      this.A.sfx.thud();
      if (other) this.tweens.add({ targets: other.head, angle: { from: -10, to: 10 }, yoyo: true, repeat: 2, duration: 90 });
    });
    return 2700;
  }

  // Pamoka: perdavimas kaip krepšinyje ir dėjimas... mokytojai į rankas
  gPamoka([A, B]) {
    this.bg('class_room');
    const t = this.teacherFig(1640, 930, 1.05, true);
    const a = A ? this.kid(A, 420, 930, 1.45) : null;
    const b = B ? this.kid(B, 980, 930, 1.45, 'cheer') : null;
    const holder = a || b;
    const card = this.add.image(holder.box.x + 40, holder.box.y - 330, 'xmas_card').setScale(1.6).setDepth(60);
    const hands = { x: t.box.x - 40, y: t.box.y - 190 };
    this.on(0, () => this.tweens.add({ targets: holder.box, angle: -12, yoyo: true, duration: 220 }));
    if (a && b) {
      this.on(500, () => { this.A.sfx.throw(); this.arc(card, b.box.x + 30, b.box.y - 330, 170, 460, { spin: 360 }); });
      this.on(1000, () => {
        b.body.setTexture('fn_kid_jump');
        b.tag.setVisible(false);
        this.tweens.add({ targets: b.box, y: 720, duration: 300, ease: 'Quad.Out' });
        this.tweens.add({ targets: card, y: card.y - 210, x: card.x + 40, duration: 300, ease: 'Quad.Out' });
      });
      this.on(1320, () => {
        this.A.sfx.pok();
        this.tweens.add({ targets: card, x: hands.x, y: hands.y, angle: 720, duration: 280, ease: 'Quad.In' });
        this.pop('DĖJIMAS!', 960, 360, 120, C.orange);
        this.cameras.main.shake(160, 0.006);
        this.tweens.add({ targets: b.box, y: 930, duration: 360, ease: 'Bounce.Out' });
      });
    } else {
      this.on(500, () => { this.A.sfx.throw(); this.arc(card, hands.x, hands.y, 260, 700, { spin: 720 }); });
    }
    this.on(1800, () => {
      this.A.sfx.bell();
      this.tweens.add({ targets: card, y: card.y - 30, yoyo: true, repeat: 1, duration: 160 });
      this.pop('Ačiū už atviruką!', t.box.x - 120, 500, 60, C.pink);
    });
    return 2700;
  }

  // Balos: plaukimo akiniai ir nėrimas į balą
  gBalos([A]) {
    this.street();
    this.add.image(1100, 912, 'puddle').setScale(2.6).setDepth(4);
    const k = this.kid(A, 300, 900, 1.5);
    this.on(0, () => {
      this.tweens.add({ targets: k.box, x: 760, duration: 900 });
      this.tweens.add({ targets: k.box, angle: { from: -4, to: 4 }, yoyo: true, repeat: 3, duration: 110 });
    });
    this.on(950, () => {
      const gg = this.add.image(0, -176, 'goggles').setScale(0.2);
      k.box.add(gg);
      this.tweens.add({ targets: gg, scale: 0.66, duration: 200, ease: 'Back.Out' });
      this.A.sfx.pop();
    });
    this.on(1350, () => {
      k.tag.setVisible(false);
      k.body.setTexture('fn_kid_jump');
      this.A.sfx.jump();
      this.arc(k.box, 1100, 920, 300, 600, { spin: 150 });
    });
    this.on(1950, () => {
      k.box.setVisible(false);
      this.A.sfx.splash();
      this.cameras.main.shake(200, 0.007);
      for (let i = 0; i < 18; i++) {
        const d = this.add.image(1100 + rand(-60, 60), 890, 'drop').setScale(rand(1, 1.8)).setDepth(30);
        const dir = i % 2 ? 1 : -1;
        this.arc(d, 1100 + dir * rand(120, 520), rand(880, 1040), rand(120, 360), rand(500, 800), { spin: dir * 180, onDone: () => d.destroy() });
      }
      this.pop('PLIUMPT!', 1100, 640, 120, C.teal);
    });
    this.on(2450, () => {
      const key = this.textures.exists(avatarKey(A)) ? avatarKey(A) : 'dot';
      const h = this.add.image(1100, 990, key).setDisplaySize(130, 130).setDepth(6);
      const gg = this.add.image(1100, 990, 'goggles').setScale(0.9).setDepth(7);
      this.tweens.add({ targets: [h, gg], y: '-=110', duration: 320, ease: 'Back.Out' });
    });
    return 3000;
  }

  // Ledas: graži pirueta ir ledo ritulys į sniego senį
  gLedas([A, B]) {
    this.street();
    this.add.ellipse(960, 945, 1760, 190, 0xbfe6ff, 0.95).setStrokeStyle(6, 0xffffff).setDepth(1);
    const sb = this.add.image(1650, 920, 'snow_body').setOrigin(0.5, 1).setScale(1.1).setDepth(5);
    const sh = this.add.image(1650, 588, 'snow_head').setScale(1.1).setDepth(6);
    const a = A ? this.kid(A, 700, 930, 1.45, 'cheer') : null;
    if (a) a.tag.setVisible(false); // sukasi - vardas ant klaptuko
    const b = B ? this.kid(B, -160, 930, 1.45, 'jump', 25) : null;
    if (b) b.box.add(this.add.image(58, -40, 'hockey_stick').setAngle(28).setScale(0.9));
    this.on(0, () => {
      if (a) {
        this.tweens.add({ targets: a.box, scaleX: -1.45, yoyo: true, repeat: -1, duration: 150 });
        this.tweens.add({ targets: a.box, x: 760, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.InOut' });
        this.A.sfx.spin();
      }
      if (b) this.tweens.add({ targets: b.box, x: 1520, duration: 1150, ease: 'Quad.In' });
    });
    if (b) {
      this.on(1150, () => {
        this.A.sfx.hit();
        this.cameras.main.shake(220, 0.008);
        b.tag.setVisible(false);
        this.tweens.add({ targets: b.box, angle: -16, duration: 120 });
        this.tweens.add({ targets: sb, angle: { from: -6, to: 6 }, yoyo: true, repeat: 2, duration: 80 });
        const h = this.headAt(b);
        sh.setDepth(60);
        this.arc(sh, h.x - 10, h.y - 8, 260, 560, { spin: 360 });
      });
      this.on(1720, () => { this.A.sfx.thud(); this.dizzy(this.headAt(b).x - 10, this.headAt(b).y - 90); });
    }
    this.on(1950, () => {
      if (a) {
        this.add.image(a.box.x, 470, 'score_blank').setDepth(70);
        this.pop('10', a.box.x, 455, 64, C.green, 71);
        this.A.sfx.plus();
      }
      if (b) {
        this.add.image(1520, 430, 'score_blank').setDepth(70);
        this.pop('0', 1520, 415, 64, C.red, 71);
        this.A.sfx.sour();
      }
    });
    return 3000;
  }

  // Podiumas: sukasi kaip sraigtasparnis ir nusileidžia už podiumo
  gPodiumas([A]) {
    this.bg('show_bg');
    // disko šviesos taškai ant fono
    const DOTS = [0xff3ea5, 0x2de2e6, 0xffd23f, 0x3ddc84, 0x8a5cff, 0xffffff];
    for (let i = 0; i < 16; i++) {
      const d = this.add.circle(rand(100, 1820), rand(120, 760), rand(8, 16), pick(DOTS), 0.55).setDepth(-50);
      this.tweens.add({ targets: d, x: d.x + rand(-160, 160), y: d.y + rand(-60, 60), yoyo: true, repeat: -1, duration: rand(700, 1300) });
    }
    const k = this.kid(A, 960, 850, 1.6, 'peace');
    const string = this.add.rectangle(960, 0, 4, 200, 0xd6dcf2).setOrigin(0.5, 0).setDepth(30);
    const ball = this.add.image(960, 260, 'disco_ball').setScale(1.1).setDepth(31);
    this.tweens.add({ targets: ball, angle: 360, duration: 2400, repeat: -1 });
    // disko šokis: ranka aukštyn - žemyn
    let dance = null;
    this.on(0, () => {
      this.A.sfx.twinkle();
      let up = true;
      dance = this.time.addEvent({ delay: 280, loop: true, callback: () => {
        up = !up;
        k.body.setTexture(up ? 'fn_kid_peace' : 'fn_kid_hips');
        k.box.setAngle(up ? -8 : 8);
        this.A.sfx.tick();
      } });
      this.tweens.add({ targets: k.box, y: 830, yoyo: true, repeat: -1, duration: 140 });
    });
    // virvutė nutrūksta - rutulys nukrenta tiesiai ant galvos
    this.on(1500, () => {
      this.A.sfx.click();
      this.pop('TRŪKT!', 1180, 200, 70, C.orange);
      string.setVisible(false);
      this.tweens.add({ targets: ball, y: 490, duration: 420, ease: 'Quad.In', onComplete: () => {
        this.A.sfx.thud();
        this.cameras.main.shake(160, 0.008);
        if (dance) dance.remove();
        this.tweens.killTweensOf(k.box);
        this.tweens.killTweensOf(ball);
        k.box.setAngle(0).setY(850);
        k.body.setTexture('fn_kid_hips');
        // rutulys - kaip šalmas ant galvos, juda kartu su ja
        ball.destroy();
        const helmet = this.add.image(0, -225, 'disco_ball').setDisplaySize(88, 88);
        k.box.add(helmet);
        this.tweens.add({ targets: k.box, angle: { from: -6, to: 6 }, yoyo: true, repeat: 3, duration: 120 });
        this.pop('BUMS!', 1220, 420, 100, C.yellow);
      } });
    });
    return 2900;
  }

  // Smuikas: taip greitai, kad strykas pradeda rūkti
  gSmuikas([A]) {
    this.bg('concert_bg');
    const k = this.kid(A, 960, 930, 1.6, 'hips');
    const vio = this.add.image(-34, -112, 'inst_violin').setScale(0.9).setAngle(-25);
    const bow = this.add.image(14, -122, 'violin_bow').setScale(0.75).setAngle(22);
    k.box.add([vio, bow]);
    const bowAt = () => ({ x: k.box.x + bow.x * 1.6, y: k.box.y + bow.y * 1.6 });
    let smoke = null;
    this.on(0, () => {
      let last = -1;
      this.tweens.addCounter({
        from: 0, to: 1, duration: 1800,
        onUpdate: (tw) => {
          const t = tw.getValue();
          const ph = Math.PI * 2 * (2.5 * t + 9 * t * t);
          bow.x = 14 + Math.sin(ph) * 34;
          const beat = Math.floor((2.5 * t + 9 * t * t) * 2);
          if (beat !== last) { last = beat; this.A.sfx.piano(pick([784, 880, 988, 1047, 1175, 1319])); if (beat % 2 === 0) this.note(bowAt().x, bowAt().y - 40); }
        },
      });
    });
    this.on(1000, () => {
      smoke = this.time.addEvent({
        delay: 110, loop: true,
        callback: () => {
          const p = bowAt();
          const s = this.add.image(p.x + rand(-20, 20), p.y, 'snow_puff').setTint(0x777788).setScale(0.4).setAlpha(0.8).setDepth(80);
          this.tweens.add({ targets: s, y: p.y - 220, scale: 1.2, alpha: 0, duration: 900, onComplete: () => s.destroy() });
        },
      });
    });
    this.on(1700, () => {
      const ball = this.add.image(-40, 560, 'snowball').setScale(1.6).setDepth(90);
      this.A.sfx.throw();
      const p = bowAt();
      this.arc(ball, p.x, p.y, 160, 300, {
        onDone: () => {
          ball.destroy();
          if (smoke) smoke.remove();
          this.A.sfx.splat();
          this.add.image(p.x, p.y, 'snow_puff').setScale(2.6).setDepth(95);
          this.pop('PSSST!', 960, 400, 90, C.teal);
          this.tweens.add({ targets: k.head, angle: { from: -12, to: 12 }, yoyo: true, repeat: 2, duration: 90 });
        },
      });
    });
    return 2500;
  }

  // Gitara: styga nutrūksta ir numuša eglutės žvaigždę
  gGitara([A]) {
    this.bg('concert_bg');
    this.add.image(1520, 940, 'home_xtree').setOrigin(0.5, 1).setScale(0.95).setDepth(4);
    const star = this.add.image(1520, 556, 'fn_star').setScale(0.55).setDepth(5);
    const k = this.kid(A, 760, 930, 1.6, 'hips');
    const gt = this.add.image(10, -80, 'guitar').setScale(0.9).setAngle(-18);
    k.box.add(gt);
    const strum = (big) => {
      this.tweens.add({ targets: gt, angle: big ? -34 : -26, yoyo: true, duration: 80 });
      [262, 330, 392].forEach((f, i) => this.time.delayedCall(i * 30, () => this.A.sfx.piano(f * (big ? 2 : 1))));
      this.note(k.box.x + 120, k.box.y - 200, C.pink);
    };
    this.on(150, () => strum(false));
    this.on(500, () => strum(false));
    this.on(850, () => strum(false));
    this.on(1200, () => {
      strum(true);
      this.A.sfx.boing();
      const from = { x: k.box.x + 160, y: k.box.y - 150 };
      const line = this.add.graphics().setDepth(50);
      this.tweens.addCounter({
        from: 0, to: 1, duration: 260,
        onUpdate: (tw) => {
          const t = tw.getValue();
          line.clear().lineStyle(5, 0xf5f0ff, 1).beginPath();
          line.moveTo(from.x, from.y);
          for (let i = 1; i <= 12; i++) {
            const u = (i / 12) * t;
            line.lineTo(from.x + (star.x - from.x) * u, from.y + (star.y - from.y) * u + Math.sin(i * 1.7) * 14);
          }
          line.strokePath();
        },
        onComplete: () => this.tweens.add({ targets: line, alpha: 0, duration: 300 }),
      });
      this.pop('BOING!', 1180, 430, 90, C.pink);
    });
    this.on(1500, () => {
      this.A.sfx.whoosh();
      const h = this.headAt(k, 70);
      star.setDepth(60);
      this.arc(star, h.x, h.y, 380, 650, { spin: 720 });
    });
    this.on(2150, () => { this.A.sfx.pok(); this.dizzy(k.box.x, this.headAt(k, 120).y); });
    return 2600;
  }

  // Solo: aukščiausia nata - lemputės sprogsta konfeti
  gSolo([A]) {
    this.bg('concert_bg');
    const lights = this.garland(150);
    const k = this.kid(A, 960, 930, 1.6, 'cheer');
    k.box.add(this.add.image(52, -150, 'mic').setScale(0.8).setAngle(15));
    const mouth = { x: 960, y: 930 - 175 * 1.6 };
    for (let i = 0; i < 6; i++) {
      this.on(i * 180, () => { this.note(mouth.x + rand(-60, 60), mouth.y - 40, C.pink); this.A.sfx.piano(523 * 2 ** (i / 6)); });
    }
    this.on(1100, () => {
      const t = headText(this, 960, 420, 'AAAAAAAA!', 60, C.pink).setDepth(800);
      this.tweens.add({ targets: t, scale: 2.1, duration: 700, ease: 'Quad.Out' });
      this.tweens.add({ targets: t, x: { from: 950, to: 970 }, yoyo: true, repeat: 6, duration: 50 });
      this.A.sfx.whistle();
      this.cameras.main.shake(700, 0.004);
    });
    this.on(1500, () => {
      lights.forEach((l, i) => this.time.delayedCall(i * 45, () => {
        const x = l.x; const y = l.y;
        l.destroy();
        if (i % 3 === 0) this.A.sfx.pop();
        for (let j = 0; j < 7; j++) {
          const c = this.add.image(x, y, 'confetti').setTint(pick(CONFETTI)).setDepth(700).setScale(rand(0.8, 1.4));
          this.arc(c, x + rand(-160, 160), y + rand(520, 860), rand(40, 140), rand(900, 1400), { spin: rand(-720, 720) });
        }
      }));
    });
    this.on(2100, () => this.A.sfx.bravo());
    return 2700;
  }

  // Kinų kalba: vietoj hieroglifo - panda
  gPanda([A]) {
    this.bg('china_bg');
    const k = this.kid(A, 960, 940, 1.6, 'cheer');
    const bowl = this.add.image(0, -40, 'basket').setScale(0.9);
    k.box.add(bowl);
    const hud = headText(this, 40, 140, 'Pagauta: 0', 44, C.white).setOrigin(0, 0.5).setDepth(500);
    const tile = this.add.container(720, -80).setDepth(40);
    tile.add([this.add.image(0, 0, 'char_tile'), headText(this, 0, 0, '雪', 54, C.ink, { stroke: '#ffffff', strokeThickness: 4 })]);
    const bowlY = 940 - 40 * 1.6;
    this.on(0, () => {
      this.tweens.add({ targets: k.box, x: 720, duration: 600, ease: 'Sine.InOut' });
      this.tweens.add({ targets: tile, y: bowlY - 40, duration: 850, ease: 'Quad.In' });
    });
    this.on(850, () => { this.A.sfx.plus(); tile.setVisible(false); hud.setText('Pagauta: 1'); });
    let shadow = null;
    this.on(1100, () => {
      shadow = this.add.ellipse(720, 950, 40, 14, 0x000000, 0.35).setDepth(2);
      this.tweens.add({ targets: shadow, scaleX: 6, scaleY: 3, duration: 350 });
      this.A.sfx.whoosh();
    });
    this.on(1300, () => {
      const panda = this.add.image(720, -220, 'panda').setScale(0.9).setDepth(60);
      this.tweens.add({
        targets: panda, y: bowlY - 70, duration: 380, ease: 'Quad.In',
        onComplete: () => {
          this.A.sfx.thud();
          this.A.sfx.ooo();
          this.cameras.main.shake(220, 0.01);
          if (shadow) shadow.destroy();
          this.tweens.add({ targets: k.box, scaleY: 1.15, yoyo: true, duration: 180 });
          hud.setText('Pagauta: 1 panda 🐼');
          this.tweens.add({ targets: panda, angle: { from: -6, to: 6 }, yoyo: true, repeat: 3, duration: 120 });
        },
      });
    });
    return 2700;
  }

  // Tenisas A: smūgis aplink Žemę
  gAce([A]) {
    const { man } = this.tennisSet();
    const k = this.tennisKid(A);
    const ball = this.add.image(610, 720, 'tn_ball').setScale(1.1).setDepth(40);
    this.on(250, () => this.tweens.add({ targets: k.racket, angle: -60, duration: 250 }));
    this.on(550, () => {
      this.tweens.add({ targets: k.racket, angle: 120, duration: 90 });
      this.A.sfx.pok();
      this.tweens.add({ targets: ball, x: 2150, y: 380, duration: 260 });
    });
    this.on(900, () => {
      this.tweens.add({ targets: man, scaleX: -1, yoyo: true, repeat: 1, duration: 200 });
      bodyText(this, man.x, man.y - 330, '...?', 44, C.white).setDepth(60);
    });
    this.on(1550, () => {
      this.A.sfx.whoosh();
      ball.setPosition(-80, 640);
      this.tweens.add({
        targets: ball, x: man.x - 10, y: man.y - 210, duration: 420,
        onComplete: () => {
          this.A.sfx.splat();
          this.pop('ACE!', man.x, 470, 100, C.yellow);
          this.tweens.add({ targets: man, angle: 82, duration: 420, ease: 'Quad.In' });
          this.tweens.add({ targets: ball, x: '-=200', y: '+=200', duration: 500 });
        },
      });
    });
    return 2700;
  }

  // Tenisas B: padavimas, o kamuoliukas užstrigo girliandoje
  gPadavimas([A]) {
    const { man } = this.tennisSet();
    this.garland(110);
    const k = this.tennisKid(A);
    const BX = 560;
    const ball = this.add.image(BX, 700, 'tn_ball').setScale(1.1).setDepth(40);
    // meta per aukštai - kamuoliukas įstringa girliandoje
    this.on(200, () => {
      this.A.sfx.jump();
      this.tweens.add({ targets: k.racket, angle: -50, duration: 300 });
      this.tweens.add({ targets: ball, y: 110 + Math.sin(BX / 160) * 30, duration: 520, ease: 'Quad.Out', onComplete: () => {
        this.A.sfx.boing();
        this.tweens.add({ targets: ball, angle: { from: -25, to: 25 }, yoyo: true, repeat: -1, duration: 150 });
        this.pop('ĮSTRIGO!', BX + 260, 240, 70, C.orange);
      } });
    });
    // šokinėja, bet nepasiekia
    this.on(950, () => {
      k.tag.setVisible(false);
      k.body.setTexture('fn_kid_jump');
      k.racket.setAngle(-150);
      this.tweens.add({ targets: k.box, y: 800, yoyo: true, repeat: 2, duration: 230, ease: 'Quad.Out' });
      for (let i = 0; i < 3; i++) this.time.delayedCall(i * 460, () => this.A.sfx.jump());
    });
    this.on(1300, () => this.tweens.add({ targets: man, angle: { from: -6, to: 6 }, yoyo: true, repeat: 3, duration: 140 }));
    this.on(2200, () => {
      k.body.setTexture('fn_kid_hips');
      this.pop('Nepasiekiu!', BX + 160, 480, 64, C.yellow);
    });
    return 2800;
  }

  // Tenisas C: raketė išskrenda, kamuoliukas - ant galvos
  gRakete([A]) {
    this.tennisSet();
    const k = this.tennisKid(A);
    const ball = this.add.image(660, 640, 'tn_ball').setScale(1.1).setDepth(40);
    this.on(0, () => this.tweens.add({ targets: ball, y: 610, yoyo: true, repeat: 2, duration: 160 }));
    this.on(300, () => this.tweens.add({ targets: k.racket, angle: -60, duration: 250 }));
    this.on(600, () => {
      const r = this.add.image(k.box.x + 62 * 1.5, k.box.y - 70 * 1.5, 'tn_racket').setOrigin(0.5, 0.9).setScale(1.1).setAngle(-60).setDepth(45);
      k.racket.destroy();
      this.A.sfx.whoosh();
      this.arc(r, 2000, -120, 260, 800, { spin: 1080 });
      this.pop('FIUU!', 1300, 300, 80, C.teal);
    });
    this.on(1450, () => {
      this.tweens.killTweensOf(ball);
      const h = this.headAt(k, 62);
      this.tweens.add({
        targets: ball, x: h.x, y: h.y, duration: 300, ease: 'Quad.In',
        onComplete: () => { this.A.sfx.pok(); this.dizzy(h.x, h.y - 40); this.tweens.add({ targets: ball, y: '-=60', yoyo: true, duration: 160 }); },
      });
    });
    return 2500;
  }

  // Tenisas D: nėrimas prie kamuoliuko - tiesiai į tinklą
  gTinklas([A]) {
    const { man } = this.tennisSet();
    man.setVisible(false);
    // ledo lopas aikštelėje
    this.add.ellipse(860, 955, 420, 56, 0xbfe9ff, 0.85).setStrokeStyle(4, 0x7fc8f0).setDepth(5);
    this.add.ellipse(800, 948, 120, 12, 0xffffff, 0.8).setDepth(5);
    const k = this.tennisKid(A);
    const ball = this.add.image(1300, 640, 'tn_ball').setScale(1.1).setDepth(40);
    // kamuoliukas atskrenda, ji bėga jo pasitikti
    this.on(0, () => {
      this.arc(ball, 1150, 930, 200, 600);
      this.tweens.add({ targets: k.box, x: 700, duration: 450, ease: 'Quad.In' });
      for (let i = 0; i < 3; i++) this.time.delayedCall(i * 150, () => this.A.sfx.step());
    });
    // paslysta ant ledo ir pilvu čiuožia iki ekrano krašto
    this.on(450, () => {
      this.A.sfx.whoosh();
      k.tag.setVisible(false);
      k.body.setTexture('fn_kid_jump');
      this.tweens.add({ targets: k.box, angle: 90, y: 905, duration: 220, ease: 'Quad.Out' });
      this.tweens.add({ targets: k.box, x: 1540, duration: 1500, ease: 'Quad.Out' });
      this.pop('VŽIUUU!', 1150, 700, 90, C.teal);
    });
    // kamuoliukas lengvai nurieda pro šalį
    this.on(650, () => this.tweens.add({ targets: ball, x: 560, y: 940, angle: -720, duration: 1600, ease: 'Sine.Out' }));
    this.on(2000, () => {
      this.A.sfx.thud();
      this.tweens.add({ targets: k.box, angle: { from: 84, to: 96 }, yoyo: true, repeat: 3, duration: 120 });
      this.pop('Ups!', 1640, 640, 80, C.pink);
    });
    return 2700;
  }

  // Robotas: atbulas link eglutės, dziudo metimas, bet eglutė vis tiek nuvirsta
  gRobotas([A]) {
    this.bg('robot_bg');
    const tree = this.add.image(330, 950, 'home_xtree').setOrigin(0.5, 1).setScale(0.95).setDepth(2);
    const rb = this.add.image(1120, 950, 'rb_robot').setOrigin(0.5, 0.5).setScale(1.4).setDepth(10);
    rb.y = 950 - 90 * 1.4;
    const code = bodyText(this, 1120, 640, 'KODAS: ↑ ↑ ↑', 36, C.teal).setDepth(30);
    const k = this.kid(A, 1760, 950, 1.5, 'hips');
    this.on(0, () => {
      this.tweens.add({ targets: [rb, code], x: '-=420', duration: 900 });
      for (let i = 0; i < 4; i++) this.time.delayedCall(i * 220, () => this.A.sfx.tick());
      this.tweens.add({ targets: k.box, x: 860, duration: 900, ease: 'Quad.Out' });
    });
    this.on(350, () => { rb.setTexture('rb_robot_bug'); code.setText('⏪ ATBULA EIGA!').setColor(C.orange); });
    this.on(1000, () => {
      code.setVisible(false);
      k.body.setTexture('fn_kid_tada');
      this.A.sfx.whoosh();
      this.arc(rb, 1240, 950 - 90 * 1.4 + 40, 400, 650, { spin: 540 });
    });
    this.on(1650, () => {
      this.A.sfx.thud();
      this.A.sfx.horn();
      this.cameras.main.shake(220, 0.01);
      this.pop('IPPON!', 960, 360, 140, C.yellow);
    });
    this.on(2000, () => this.tweens.add({ targets: tree, angle: { from: -5, to: 5 }, yoyo: true, repeat: 1, duration: 110 }));
    this.on(2350, () => this.tweens.add({ targets: tree, angle: -90, duration: 420, ease: 'Quad.In', onComplete: () => { this.A.sfx.thud(); this.cameras.main.shake(160, 0.008); } }));
    return 3000;
  }

  // Mokytoja rašo lentoje, o vaikai už nugaros šoka ir mėto lėktuvėlius.
  // Ji staiga atsisuka - visi sustingsta ir „rašo“, o vienas lėktuvėlis įstringa jai plaukuose.
  gDaiva() {
    this.bg('class_room');
    this.add.image(1050, 400, 'chalkboard').setScale(1.15).setDepth(1);
    const board = bodyText(this, 1050, 380, '', 44, '#f5f0ff', { stroke: '#000000', strokeThickness: 0 }).setDepth(2);
    const t = this.teacherFig(1050, 960, 1.2, false);
    const chalk = this.add.image(t.box.x - 70, 560, 'chalk').setDepth(20).setScale(1.2);
    const names = shuffle([...this.kidNames]).slice(0, 4);
    const xs = [220, 560, 1500, 1790];
    const DESK_Y = 1090;
    const kids = names.map((n, i) => {
      const k = this.kid(n, xs[i], DESK_Y, 1.05, null, 40);
      k.tag.setVisible(false);
      this.add.image(xs[i], DESK_Y, 'desk').setOrigin(0.5, 1).setScale(1.1).setDepth(41);
      return k;
    });
    const text = '2 + 2 = 4';
    for (let i = 0; i < text.length; i++) this.on(i * 140, () => { board.setText(text.slice(0, i + 1)); this.tweens.add({ targets: chalk, x: chalk.x + 10, yoyo: true, duration: 60 }); });
    // vaikai pašoka ir šoka
    this.on(150, () => {
      this.A.sfx.jingle();
      kids.forEach((k, i) => {
        k.body.setTexture(i % 2 ? 'fn_kid_cheer' : 'fn_kid_jump');
        this.tweens.add({ targets: k.box, y: DESK_Y - 110, duration: 160, ease: 'Quad.Out', onComplete: () => {
          this.tweens.add({ targets: k.box, y: DESK_Y - 140, yoyo: true, repeat: -1, duration: 190 + i * 25, ease: 'Sine.InOut' });
          this.tweens.add({ targets: k.box, angle: { from: -9, to: 9 }, yoyo: true, repeat: -1, duration: 230 + i * 20 });
        } });
      });
    });
    // lėktuvėliai skraido per klasę
    const plane = (from, to, delay, h = 140, dur = 700) => this.on(delay, () => {
      this.A.sfx.whoosh();
      const p = this.add.image(from.x, from.y, 'paper_plane').setDepth(60).setScale(1.2).setFlipX(to.x < from.x);
      this.arc(p, to.x, to.y, h, dur, { onDone: () => p.destroy() });
    });
    plane({ x: 220, y: 860 }, { x: 1820, y: 820 }, 450, 260, 900);
    plane({ x: 1790, y: 860 }, { x: 180, y: 800 }, 750, 220, 900);
    // mokytoja atsisuka - visi sustingsta ir „rašo“
    this.on(1350, () => {
      t.body.setTexture('teacher_body');
      t.face.setVisible(true);
      t.hair.setVisible(false);
      this.A.sfx.pop();
      kids.forEach((k) => {
        this.tweens.killTweensOf(k.box);
        k.box.setY(DESK_Y).setAngle(0);
        k.body.setTexture('kid_body');
        this.tweens.add({ targets: k.head, y: -140, angle: rand(-12, 12), duration: 100 });
        bodyText(this, k.box.x, 820, '*rašo*', 30, C.white).setDepth(45);
      });
    });
    // paskutinis lėktuvėlis įstringa mokytojai plaukuose
    this.on(1100, () => {
      this.A.sfx.whoosh();
      const p = this.add.image(560, 860, 'paper_plane').setDepth(60).setScale(1.2);
      this.arc(p, t.box.x + 30, t.box.y - 290 * 1.2 - 40, 180, 650, { onDone: () => {
        this.A.sfx.pok();
        p.setAngle(-25);
        this.tweens.add({ targets: p, angle: -15, yoyo: true, repeat: 1, duration: 120 });
      } });
    });
    this.on(2000, () => {
      this.tweens.add({ targets: t.face, angle: { from: -6, to: 6 }, yoyo: true, repeat: 2, duration: 110 });
      this.pop('Kokie šaunuoliai, taip uoliai dirba!', 860, 150, 54, C.yellow);
    });
    return 2900;
  }

  // Adriana eina į scenos kraštą nusilenkti, nusilenkia per giliai ir nugarma į pusnį - kyšo tik kojos.
  gAdriana() {
    this.bg('show_bg');
    const PILE = { x: 1420, y: 900 };
    this.add.image(PILE.x, PILE.y, 'rb_pile').setOrigin(0.5, 1).setScale(3.2, 2.8).setDepth(30);
    const box = this.add.container(900, 600).setScale(1.1).setDepth(20);
    // kas žemiau pusnies - nematoma (kad iš apačios nekyšotų galva)
    const clip = this.make.graphics({ add: false });
    clip.fillRect(0, 0, 1920, PILE.y - 4);
    box.setMask(clip.createGeometryMask());
    const body = this.add.image(0, 0, 'adr_walk_a').setOrigin(0.5, 1);
    const face = this.textures.exists('adr_face');
    const head = this.add.image(2, face ? -228 : -244, face ? 'adr_face' : 'adr_head').setOrigin(0.5, face ? 0.5 : 0.56);
    if (face) head.setDisplaySize(118, 118);
    const tag = bodyText(this, 0, 24, 'Adriana', 24, C.yellow);
    box.add([body, head, tag]);
    // eina į scenos kraštą
    this.on(0, () => {
      this.tweens.add({ targets: box, x: 1080, y: 860, scale: 1.45, duration: 1000, ease: 'Sine.InOut' });
      for (let i = 0; i < 5; i++) this.time.delayedCall(i * 200, () => { body.setTexture(i % 2 ? 'adr_walk_a' : 'adr_walk_b'); this.A.sfx.step(); });
    });
    // pozuoja ir lenkiasi... vis giliau
    this.on(1050, () => { body.setTexture('adr_pose'); this.A.sfx.bell(); });
    this.on(1350, () => this.tweens.add({ targets: box, angle: 25, duration: 250, ease: 'Sine.Out' }));
    this.on(1650, () => this.tweens.add({ targets: box, angle: 55, duration: 250, ease: 'Sine.In' }));
    // per giliai - nugarma galva į pusnį, kyšo tik kojos
    this.on(1900, () => {
      this.A.sfx.whoosh();
      tag.setVisible(false);
      body.setTexture('adr_walk_a');
      this.arc(box, PILE.x, 610, 160, 520, { spin: 125, ease: 'Quad.In', onDone: () => {
        this.A.sfx.thud();
        this.cameras.main.shake(200, 0.01);
        for (let i = 0; i < 7; i++) {
          const p = this.add.image(PILE.x + rand(-150, 150), 740, 'snow_puff').setDepth(31).setScale(rand(0.8, 1.4));
          this.tweens.add({ targets: p, y: p.y - rand(80, 200), x: p.x + rand(-110, 110), alpha: 0, duration: 800, onComplete: () => p.destroy() });
        }
        this.pop('PUF!', PILE.x - 20, 470, 110, C.teal);
        this.tweens.add({ targets: box, angle: { from: 172, to: 188 }, yoyo: true, repeat: -1, duration: 160 });
      } });
    });
    this.on(2700, () => this.pop('Ups!', PILE.x + 230, 600, 100, C.pink));
    return 3300;
  }

  // ---------------- titrai ----------------
  credits() {
    this.clearStage();
    this.mode = 'credits';
    this.add.rectangle(960, 540, 1920, 1080, 0x14081f).setDepth(-100);
    snow(this, 5);
    const roll = this.add.container(0, 0).setDepth(10);
    const add = (o) => { roll.add(o); return o; };
    let y = 0;
    add(headText(this, 960, y, 'VAIDINO', 100, C.yellow)); y += 190;
    const per = 4;
    const adrKey = this.textures.exists('adr_face') ? 'adr_face' : 'adr_head';
    const cast = [...this.kidNames, 'Adriana'].sort((a, b) => a.localeCompare(b, 'lt'));
    for (let r = 0; r * per < cast.length; r++) {
      const row = cast.slice(r * per, r * per + per);
      row.forEach((n, i) => {
        const x = 960 + (i - (row.length - 1) / 2) * 400;
        const key = n === 'Adriana' ? adrKey : (this.textures.exists(avatarKey(n)) ? avatarKey(n) : 'dot');
        // Adrianos nuotraukoje veidas aukščiau (daugiau plaukų apačioje) - nuleidžiam, kad smakras būtų kaip kitų
        if (n === 'Adriana') add(this.add.image(x, y + 18, key).setDisplaySize(168, 168));
        else add(this.add.image(x, y, key).setDisplaySize(150, 150));
        add(bodyText(this, x, y + 108, n, 36, C.white));
      });
      y += 260;
    }
    y += 40;
    add(headText(this, 960, y, 'MOKYTOJA', 60, C.teal)); y += 130;
    const tk = this.textures.exists(avatarKey(this.teacherName)) ? avatarKey(this.teacherName) : 'teacher_face';
    add(this.add.image(960, y, tk).setDisplaySize(170, 170)); y += 130;
    add(bodyText(this, 960, y, this.teacherName, 40, C.white)); y += 190;
    add(headText(this, 960, y, 'KASKADININKAI', 60, C.teal)); y += 120;
    add(this.add.image(780, y, 'snow_head').setScale(1));
    add(this.add.image(960, y, 'rb_robot').setScale(0.7));
    add(this.add.image(1140, y, 'mandarin').setScale(1.5)); y += 110;
    add(bodyText(this, 960, y, 'sniego senis, robotas ir mandarino žievė', 38, C.white)); y += 320;
    this.finalText = add(headText(this, 960, y, 'LINKSMŲ KALĖDŲ!', 140, C.yellow));
    const endY = 540 - y;
    roll.y = 1150;
    this.roll = roll;
    this.rollEnd = endY;
    this.tweens.add({ targets: roll, y: endY, duration: ((1150 - endY) / 150) * 1000, onComplete: () => this.finishCredits(false) });
  }

  finishCredits(skip) {
    if (this.mode !== 'credits') return;
    this.mode = 'end';
    this.run += 1;
    if (skip) { this.tweens.killTweensOf(this.roll); this.roll.y = this.rollEnd; }
    this.A.sfx.win();
    this.tweens.add({ targets: this.finalText, scale: 1.12, yoyo: true, repeat: -1, duration: 600, ease: 'Sine.InOut' });
    for (let i = 0; i < 40; i++) {
      const c = this.add.image(rand(0, 1920), -20, 'confetti').setTint(pick(CONFETTI)).setDepth(20).setScale(rand(0.8, 1.5));
      this.tweens.add({ targets: c, y: 1120, x: c.x + rand(-120, 120), angle: rand(-720, 720), duration: rand(2500, 4500), delay: rand(0, 1500), onComplete: () => c.destroy() });
    }
    this.fadeMusic(4000);
    bodyText(this, 960, 1030, 'ENTER - į žemėlapį', 28, C.white).setAlpha(0.7).setDepth(30);
  }
}
