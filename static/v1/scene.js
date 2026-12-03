/* VOLTAGE EDU AI 1.0 — classroom scene + teachers (Canvas 2D, layered, no external libs) */
(() => {
const W = 1280, H = 720, FLOOR = 700;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const sleep = V.sleep;
const PEN = {black: "#15151a", blue: "#1747c8", red: "#c81e1e", green: "#14803c", purple: "#6d2ec7", orange: "#d9560a"};
const dk = (hex, a) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * (1 - a)))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
const lt = (hex, a) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v + (255 - v) * a))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
const rng = seed => { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };

/* ---------- teachers ---------- */
V.TEACHERS = [
  {id: "m1", ar: "الأستاذ سيد", en: "Mr. Sayed", dAr: "هادئ وواثق، بدلة وكرافتة", dEn: "Calm and confident, suit and tie", gender: "m", gv: "Orus", gs: "Say in a clear, calm, confident Egyptian Arabic accent like an experienced school teacher", pitch: .85, rate: .96,
    look: {skin: "#e0b088", skin2: "#c58f66", hair: "#1c1511", style: "short", glasses: "#23262d", mustache: "#1c1511", jacket: "#1f2a44", shirt: "#cfdcec", tie: "#7a1f2b", pants: "#262a33", shoes: "#16110d", build: 1}},
  {id: "m2", ar: "أبو حميد", en: "Abu Hamid", dAr: "تقيل ودمه خفيف، بدقن", dEn: "Warm and witty, with a beard", gender: "m", gv: "Algenib", gs: "Say in a deep, warm, jolly Egyptian Arabic accent like a funny and kind school teacher", pitch: .65, rate: .92,
    look: {skin: "#cf9d70", skin2: "#b2815a", hair: "#241a13", style: "bald", beard: "#2a2019", mustache: "#2a2019", shirt: "#b88736", shirt2: "#9b6f27", collar: "polo", pants: "#3a342d", shoes: "#2a1d12", build: 1.16}},
  {id: "m3", ar: "المستر شاكوش", en: "Mr. Shakoosh", dAr: "شاب نشيط وسريع", dEn: "Young, energetic and fast", gender: "m", gv: "Puck", gs: "Say in an upbeat, energetic Egyptian Arabic accent like a young enthusiastic teacher", pitch: 1.0, rate: 1.1,
    look: {skin: "#efc7a1", skin2: "#d7a67c", hair: "#3a2415", style: "spiky", stubble: true, shirt: "#8b909a", shirt2: "#6e737c", collar: "tee", pants: "#2c3d5c", shoes: "#e8e8e8", build: .94}},
  {id: "m4", ar: "الحاج عزت", en: "Hag Ezzat", dAr: "كبير ورزين وبيحكي بهدوء", dEn: "Elderly, wise and gentle", gender: "m", gv: "Rasalgethi", gs: "Say in a slow, gentle, wise Egyptian Arabic accent like an elderly respected teacher", pitch: .72, rate: .84,
    look: {skin: "#d8a97f", skin2: "#bd8a60", hair: "#dcdcd8", style: "white", glasses: "#5a432c", mustache: "#dcdcd8", jacket: "#6b5238", shirt: "#efe6d2", tie: "#3d3326", pants: "#2e2a26", shoes: "#241a12", build: 1.06}},
  {id: "f1", ar: "مس نجلاء", en: "Ms. Naglaa", dAr: "دافية ومشجعة، بحجاب", dEn: "Warm and encouraging, hijab", gender: "f", gv: "Sulafat", gs: "Say in a warm, kind, encouraging Egyptian Arabic accent like a caring school teacher", pitch: 1.2, rate: 1.0,
    look: {skin: "#f0c8a2", skin2: "#d8a880", hair: "#2f2016", style: "hijab", hijab: "#5b3a7a", glasses: "#8a3a63", female: true, shirt: "#e4b4c8", shirt2: "#cf93ad", collar: "blouse", skirt: "#3a2a4a", shoes: "#241a24", build: .93}},
  {id: "f2", ar: "مس فيفي", en: "Ms. Fifi", dAr: "رفيعة وخفيفة الدم", dEn: "Bright and cheerful", gender: "f", gv: "Leda", gs: "Say in a bright, youthful, cheerful Egyptian Arabic accent like a fun teacher", pitch: 1.45, rate: 1.05,
    look: {skin: "#f3d0ae", skin2: "#dcb08a", hair: "#1c1410", style: "long", female: true, shirt: "#d6a736", shirt2: "#b88a1e", collar: "blouse", pants: "#33383f", shoes: "#241a14", build: .91}},
  {id: "f3", ar: "طنط سوسو", en: "Aunt Soso", dAr: "حنونة وبتشرح براحة", dEn: "Gentle and patient", gender: "f", gv: "Gacrux", gs: "Say in a soft, mature, patient Egyptian Arabic accent like a gentle experienced teacher", pitch: 1.08, rate: .88,
    look: {skin: "#e1b290", skin2: "#c8926e", hair: "#3a2a1c", style: "hijab", hijab: "#1f6f6a", female: true, shirt: "#9ec8c0", shirt2: "#7aa8a0", collar: "cardigan", skirt: "#134e4a", shoes: "#1c1a18", build: 1.04}},
  {id: "f4", ar: "مس دودو", en: "Ms. Dodo", dAr: "نشيطة ومتحمسة", dEn: "Lively and enthusiastic", gender: "f", gv: "Laomedeia", gs: "Say in an upbeat, lively, enthusiastic Egyptian Arabic accent like an energetic teacher", pitch: 1.35, rate: 1.14,
    look: {skin: "#f4d2b2", skin2: "#deb28d", hair: "#7a3f1f", style: "ponytail", female: true, shirt: "#d96b2b", shirt2: "#b9541a", collar: "blouse", pants: "#232b3c", shoes: "#eee", build: .92}}
];

/* ---------- Classroom ---------- */
class Classroom {
  constructor(canvas, hooks = {}) {
    this.cv = canvas; this.g = canvas.getContext("2d"); this.hooks = hooks; this.running = false; this.paused = false; this.cancelled = false;
    this.teacher = V.TEACHERS[0]; this.look = this.teacher.look;
    this.T = {x: 160, y: 470, s: .46, turn: 0, vis: 0, walk: 0, walking: false, mouth: 0, wide: .5, talking: false, blink: 0, nextBlink: 2, brow: 0, smile: .35, laugh: 0, tilt: 0, bounce: 0, cough: 0, gesture: true,
      R: {x: 70, y: -190}, L: {x: -70, y: -190}, Rt: {x: 70, y: -190}, Lt: {x: -70, y: -190}, held: null, penColor: "black", hasPen: false, lockR: false, lockL: false, look: {x: 0, y: 0}};
    this.doorOpen = 0; this._door = 0; this.cup = {x: 318, y: 512, onTable: false, steam: 0}; this.case_ = {x: 214, y: 516, onTable: false};
    this.board = []; this.writing = null; this.cursor = null; this.eraser = 0; this.dust = Array.from({length: 46}, (_, i) => ({x: 210 + Math.random() * 330, y: 130 + Math.random() * 520, v: .1 + Math.random() * .25, a: Math.random() * 6, r: .6 + Math.random() * 1.6}));
    this.buildLayers(); this.resize();
  }
  setTeacher(id) { this.teacher = V.TEACHERS.find(t => t.id === id) || V.TEACHERS[0]; this.look = this.teacher.look; }
  resize() { const r = this.cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); this.cv.width = Math.max(320, Math.round(r.width * d)); this.cv.height = Math.max(180, Math.round(r.height * d)); }
  start() { if (this.running) return; this.running = true; this.last = performance.now(); const loop = n => { if (!this.running) return; const dt = Math.min(.05, (n - this.last) / 1000); this.last = n; if (!this.paused) this.update(dt, n / 1000); this.draw(n / 1000); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  stop() { this.running = false; V.voice.stop(); }

  /* ----- static layers: drawn once, blitted every frame ----- */
  buildLayers() {
    const mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };
    const bg = mk(), g = bg.getContext("2d");
    // wall
    let gr = g.createLinearGradient(0, 90, 0, 560); gr.addColorStop(0, "#e9e4d9"); gr.addColorStop(1, "#cbc4b4"); g.fillStyle = gr; g.fillRect(0, 0, W, 560);
    g.fillStyle = "#00000008"; for (let x = 0; x < W; x += 64) g.fillRect(x, 96, 2, 440);
    // ceiling + lights
    gr = g.createLinearGradient(0, 0, 0, 92); gr.addColorStop(0, "#f6f6f2"); gr.addColorStop(1, "#d9d9d2"); g.fillStyle = gr; g.fillRect(0, 0, W, 92);
    g.strokeStyle = "#00000014"; for (let x = 0; x < W; x += 80) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 80); g.stroke(); }
    for (let i = 0; i < 4; i++) { const x = 150 + i * 310; g.fillStyle = "#fffdf0"; g.fillRect(x, 20, 200, 28); g.strokeStyle = "#c8c8be"; g.strokeRect(x, 20, 200, 28); const lg = g.createLinearGradient(0, 48, 0, 210); lg.addColorStop(0, "rgba(255,252,225,.36)"); lg.addColorStop(1, "rgba(255,252,225,0)"); g.fillStyle = lg; g.beginPath(); g.moveTo(x, 48); g.lineTo(x + 200, 48); g.lineTo(x + 280, 230); g.lineTo(x - 80, 230); g.closePath(); g.fill(); }
    g.fillStyle = "#bdbdb2"; g.fillRect(0, 88, W, 7); g.fillStyle = "#e4e4da"; g.fillRect(0, 95, W, 3);
    // wainscot
    gr = g.createLinearGradient(0, 470, 0, 548); gr.addColorStop(0, "#5f4733"); gr.addColorStop(1, "#47331f"); g.fillStyle = gr; g.fillRect(0, 470, W, 80); g.fillStyle = "#7b5d42"; g.fillRect(0, 466, W, 6);
    g.strokeStyle = "#00000030"; for (let x = 20; x < W; x += 112) g.strokeRect(x, 484, 96, 52);
    // window + light shaft
    g.fillStyle = "#f2f2ee"; g.fillRect(194, 118, 156, 268); gr = g.createLinearGradient(0, 130, 0, 376); gr.addColorStop(0, "#9fd0ee"); gr.addColorStop(1, "#e8f4fa"); g.fillStyle = gr; g.fillRect(204, 128, 136, 248);
    g.fillStyle = "#ffffffcc"; g.beginPath(); g.arc(250, 190, 16, 0, 7); g.arc(270, 186, 22, 0, 7); g.arc(292, 192, 15, 0, 7); g.fill(); g.fillStyle = "#6a8f5a55"; g.fillRect(204, 350, 136, 26);
    g.strokeStyle = "#f2f2ee"; g.lineWidth = 8; g.beginPath(); g.moveTo(272, 128); g.lineTo(272, 376); g.moveTo(204, 252); g.lineTo(340, 252); g.stroke(); g.fillStyle = "#d8d8d0"; g.fillRect(186, 386, 172, 10);
    g.save(); g.globalCompositeOperation = "lighter"; gr = g.createLinearGradient(270, 380, 470, 700); gr.addColorStop(0, "rgba(255,248,215,.30)"); gr.addColorStop(1, "rgba(255,248,215,.03)"); g.fillStyle = gr; g.beginPath(); g.moveTo(204, 376); g.lineTo(340, 376); g.lineTo(690, 706); g.lineTo(380, 712); g.closePath(); g.fill(); g.restore();
    // posters
    g.fillStyle = "#f4efe2"; g.fillRect(56, 128, 112, 150); g.strokeStyle = "#8a7a5a"; g.lineWidth = 3; g.strokeRect(56, 128, 112, 150); g.fillStyle = "#3d6a8a"; g.fillRect(66, 138, 92, 70); g.fillStyle = "#6a9a5a"; g.beginPath(); g.ellipse(100, 170, 22, 16, .4, 0, 7); g.ellipse(132, 186, 16, 12, -.3, 0, 7); g.fill(); g.fillStyle = "#555"; g.fillRect(66, 218, 92, 4); g.fillRect(66, 230, 70, 4); g.fillRect(66, 242, 80, 4);
    g.fillStyle = "#fff"; g.fillRect(104, 40, 0, 0);
    // board
    const bx = 430, by = 104, bw = 800, bh = 340; g.fillStyle = "#00000044"; g.fillRect(bx + 10, by + 14, bw, bh);
    gr = g.createLinearGradient(bx, by, bx, by + bh); gr.addColorStop(0, "#b8bec6"); gr.addColorStop(1, "#8d949d"); g.fillStyle = gr; g.fillRect(bx - 14, by - 14, bw + 28, bh + 28);
    gr = g.createLinearGradient(bx, by, bx + bw, by + bh); gr.addColorStop(0, "#fbfbfb"); gr.addColorStop(1, "#ececec"); g.fillStyle = gr; g.fillRect(bx, by, bw, bh); g.fillStyle = "#ffffff55"; g.beginPath(); g.moveTo(bx + 80, by); g.lineTo(bx + 220, by); g.lineTo(bx + 60, by + bh); g.lineTo(bx - 40, by + bh); g.fill();
    g.fillStyle = "#7d848d"; g.fillRect(bx - 14, by + bh + 14, bw + 28, 14); [["#15151a", 0], ["#1747c8", 1], ["#c81e1e", 2]].forEach(([c, i]) => { g.fillStyle = c; g.beginPath(); g.roundRect(bx + 60 + i * 46, by + bh + 8, 36, 9, 3); g.fill(); }); g.fillStyle = "#3a3d44"; g.beginPath(); g.roundRect(bx + 230, by + bh + 6, 60, 13, 3); g.fill();
    // floor
    gr = g.createLinearGradient(0, 548, 0, H); gr.addColorStop(0, "#b4845a"); gr.addColorStop(1, "#80583a"); g.fillStyle = gr; g.fillRect(0, 548, W, H - 548);
    const r = rng(7); for (let y = 548, i = 0; y < H; i++) { const h = 12 + i * 4.2; g.fillStyle = `rgba(${r() < .5 ? "0,0,0" : "255,235,200"},${.03 + r() * .06})`; g.fillRect(0, y, W, h); g.strokeStyle = "#00000026"; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); y += h; }
    g.strokeStyle = "#00000018"; for (let i = -14; i < 30; i++) { g.beginPath(); g.moveTo(640 + i * 30, 548); g.lineTo(640 + i * 120, H); g.stroke(); }
    g.save(); g.globalCompositeOperation = "lighter"; gr = g.createLinearGradient(0, 548, 0, H); gr.addColorStop(0, "rgba(255,240,200,.10)"); gr.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = gr; g.fillRect(0, 548, W, H - 548); g.restore();
    g.fillStyle = "#3b2a1b"; g.fillRect(0, 543, W, 9);
    // teacher desk
    g.fillStyle = "#00000044"; g.beginPath(); g.ellipse(214, 704, 200, 18, 0, 0, 7); g.fill();
    g.fillStyle = "#5e3f22"; g.fillRect(56, 548, 16, 150); g.fillRect(358, 548, 16, 150);
    gr = g.createLinearGradient(0, 520, 0, 580); gr.addColorStop(0, "#9a6a3c"); gr.addColorStop(1, "#7a5230"); g.fillStyle = gr; g.fillRect(40, 524, 348, 16); g.fillStyle = "#c08a55"; g.fillRect(40, 520, 348, 6);
    g.fillStyle = "#6d4726"; g.fillRect(70, 540, 290, 44); g.strokeStyle = "#3b2512"; g.strokeRect(78, 546, 130, 32); g.strokeRect(222, 546, 130, 32); g.fillStyle = "#d8b060"; g.fillRect(138, 558, 16, 5); g.fillRect(282, 558, 16, 5);
    g.fillStyle = "#00000030"; g.fillRect(72, 584, 286, 26);
    [["#7a2b2b", 0], ["#2b4f7a", 1], ["#d9d3c0", 2]].forEach(([c, i]) => { g.fillStyle = c; g.fillRect(60, 508 - i * 12, 74, 12); g.fillStyle = "#00000030"; g.fillRect(60, 518 - i * 12, 74, 2); });
    // globe on desk
    g.fillStyle = "#3a3a3a"; g.fillRect(150, 506, 4, 12); g.fillRect(138, 516, 28, 5); gr = g.createRadialGradient(142, 480, 4, 148, 486, 28); gr.addColorStop(0, "#7fb4e0"); gr.addColorStop(1, "#2a5a8a"); g.fillStyle = gr; g.beginPath(); g.arc(152, 488, 26, 0, 7); g.fill(); g.fillStyle = "#5a9a5a"; g.beginPath(); g.ellipse(145, 482, 9, 12, .4, 0, 7); g.ellipse(163, 496, 8, 6, -.2, 0, 7); g.fill();
    this.bg = bg;
    // foreground (depth: dark desks, vignette)
    const fg = mk(), f = fg.getContext("2d"); f.filter = "blur(2.5px)";
    const deskFG = (x, w) => { f.fillStyle = "#0a0806f2"; f.fillRect(x, 676, w, 60); f.fillStyle = "#1a1410"; f.fillRect(x - 6, 668, w + 12, 12); f.fillStyle = "#0a0806f0"; f.fillRect(x + 16, 560, 18, 130); f.fillRect(x + w - 40, 560, 18, 130); };
    deskFG(-60, 330); deskFG(980, 400); f.filter = "none";
    gr = f.createRadialGradient(W / 2, H * .48, H * .45, W / 2, H * .5, H * .95); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,.5)"); f.fillStyle = gr; f.fillRect(0, 0, W, H);
    this.fg = fg;
  }

  /* ----- update ----- */
  update(dt, t) {
    const T = this.T;
    T.nextBlink -= dt; if (T.nextBlink < 0) { T.blink = .15; T.nextBlink = 2 + Math.random() * 3.5; } if (T.blink > 0) T.blink -= dt;
    if (T.walking) { T.walk += dt * 8.5; if (Math.floor(T.walk / Math.PI) !== Math.floor((T.walk - dt * 8.5) / Math.PI)) window.SFX && SFX.step(); }
    // lip-sync from the real audio level (or boundary pulses for device voice)
    if (T.talking) { const lv = V.voice.level(); T.mouth += (Math.min(1, lv * 1.5) - T.mouth) * Math.min(1, dt * 24); T.wide += (V.voice.shape() - T.wide) * Math.min(1, dt * 12); }
    else if (T.laugh <= 0) T.mouth += (0 - T.mouth) * Math.min(1, dt * 14);
    if (T.laugh > 0) { T.laugh -= dt; T.bounce = Math.sin(t * 26) * 3; T.mouth = .7 + .3 * Math.sin(t * 22); T.tilt = lerp(T.tilt, -.1, dt * 8); } else { T.bounce = lerp(T.bounce, 0, dt * 8); T.tilt = lerp(T.tilt, 0, dt * 6); }
    if (T.cough > 0) { T.cough -= dt; T.bounce = Math.sin(t * 38) * 3; }
    T.smile = lerp(T.smile, T.talking ? .5 : .35, dt * 4); T.brow = lerp(T.brow, 0, dt * 2.5);
    // gestures while talking (hands move naturally unless an action holds them)
    if (T.gesture && T.talking && !this.writing && T.turn < .3) { if (!T.lockR) T.Rt = {x: 74 + Math.sin(t * 2.1) * 20, y: -205 + Math.cos(t * 1.7) * 18 - (Math.sin(t * .9) > .6 ? 26 : 0)}; if (!T.lockL) T.Lt = {x: -74 + Math.sin(t * 1.8 + 1) * 16, y: -200 + Math.cos(t * 2.3) * 14}; }
    else if (!T.lockR && !T.lockL && !this.writing && !T.walking) this.idleHands(t);
    const k = clamp(dt * 11, 0, 1); for (const h of ["R", "L"]) { T[h].x = lerp(T[h].x, T[h + "t"].x, k); T[h].y = lerp(T[h].y, T[h + "t"].y, k); }
    // gaze: look at the audience, drift slightly
    T.look.x = Math.sin(t * .6) * 1.2; T.look.y = Math.cos(t * .5) * .6;
    if (this._door && this.doorOpen >= 0 && this.doorOpen <= 1) this.doorOpen = clamp(this.doorOpen + this._door * dt * 1.5, 0, 1);
    this.cup.steam += dt;
    this.dust.forEach(d => { d.y -= d.v * dt * 30; d.a += dt * .6; d.x += Math.sin(d.a) * .15; if (d.y < 130) { d.y = 660; d.x = 210 + Math.random() * 330; } });
    const w = this.writing;
    if (w) { w.acc += dt * w.speed; const n = Math.min(w.item.text.length, Math.floor(w.acc)); if (n !== w.item.shown) { w.item.shown = n; if (n % 2 === 0) window.SFX && SFX.marker(); }
      if (n >= w.item.text.length) { w.done(); this.writing = null; } else if (this.cursor) { const target = clamp(this.cursor.x - 128, 430, 1120); T.x += (target - T.x) * Math.min(1, dt * 3); } }
  }
  idleHands(t = performance.now() / 1000) { const T = this.T, g = Math.sin(t * 1.4) * 3; T.Rt = {x: 56, y: -176 + g}; T.Lt = {x: -56, y: -176 - g}; }

  /* ----- actions ----- */
  async walkTo(x, y, s, dur = 1.6) {
    const T = this.T, x0 = T.x, y0 = T.y, s0 = T.s, st = performance.now(); T.walking = true; T.gesture = false; this.idleHands();
    await new Promise(res => { const f = () => { const p = clamp((performance.now() - st) / (dur * 1000), 0, 1), e = ease(p); T.x = lerp(x0, x, e); T.y = lerp(y0, y, e); T.s = lerp(s0, s, e); if (p < 1 && !this.cancelled) requestAnimationFrame(f); else res(); }; f(); });
    T.walking = false; T.walk = 0; T.gesture = true;
  }
  async turn(to, dur = .45) { const T = this.T, a = T.turn, st = performance.now(); await new Promise(res => { const f = () => { const p = clamp((performance.now() - st) / (dur * 1000), 0, 1); T.turn = lerp(a, to, ease(p)); if (p < 1) requestAnimationFrame(f); else res(); }; f(); }); }
  async enter() {
    const T = this.T; T.vis = 0; T.x = 150; T.y = 470; T.s = .46; T.hasPen = false; this.cup.onTable = false; this.case_.onTable = false; T.held = "cup"; T.turn = 0;
    this._door = 1; this.doorOpen = .02; window.SFX && SFX.door(); await sleep(650); T.vis = 1; this.idleHands();
    await this.walkTo(440, FLOOR - 8, 1.16, 2.8);
    await this.placeCup(); await this.placeCase(); T.held = null; this._door = -1; window.SFX && SFX.door();
    await this.takePen("black"); this.idleHands();
  }
  async reach(h, x, y, ms = 420) { const T = this.T; T["lock" + h] = true; T[h + "t"] = {x, y}; await sleep(ms); }
  release() { this.T.lockR = false; this.T.lockL = false; }
  tableLocal(px, py) { const T = this.T; return {x: (px - T.x) / T.s, y: (py - T.y) / T.s}; }
  async placeCup() { const T = this.T, p = this.tableLocal(this.cup.x, this.cup.y - 8); await this.reach("R", p.x, p.y, 560); this.cup.onTable = true; T.held = null; window.SFX && SFX.place(); await this.reach("R", 62, -190, 300); this.release(); }
  async placeCase() { const T = this.T; T.held = "case"; await this.reach("R", 90, -210, 320); const p = this.tableLocal(this.case_.x, this.case_.y - 8); await this.reach("R", p.x, p.y, 560); this.case_.onTable = true; T.held = null; window.SFX && SFX.place(); await this.reach("R", 62, -190, 300); this.release(); }
  async takePen(color) { const T = this.T; if (Math.abs(T.x - 440) > 40) await this.walkTo(440, FLOOR - 8, 1.16, 1.1); const p = this.tableLocal(this.case_.x, this.case_.y - 14); await this.reach("R", p.x, p.y, 520); T.penColor = color; T.hasPen = true; window.SFX && SFX.place(); await this.reach("R", 66, -200, 300); this.release(); }
  async changePen(color) { if (color === this.T.penColor) return; this.T.hasPen = false; await this.walkTo(440, FLOOR - 8, 1.16, 1.0); await this.takePen(color); }
  async sip() { const T = this.T; if (!this.cup.onTable) return; await this.walkTo(440, FLOOR - 8, 1.16, 1.0); await this.turn(0, .2); const p = this.tableLocal(this.cup.x, this.cup.y - 26); await this.reach("R", p.x, p.y, 520); this.cup.onTable = false; T.held = "cup"; await this.reach("R", 8, -338, 700); window.SFX && SFX.sip(); await sleep(1100); await this.reach("R", p.x, p.y, 700); this.cup.onTable = true; T.held = null; window.SFX && SFX.place(); await this.reach("R", 62, -190, 260); this.release(); }
  async cough() { const T = this.T; await this.reach("R", 6, -336, 380); T.cough = .9; window.SFX && SFX.cough(); await sleep(1000); this.release(); await sleep(150); }
  async laugh() { this.T.laugh = 1.1; window.SFX && SFX.laugh(); await sleep(1250); }
  async ahem() { window.SFX && SFX.ahem(); await this.reach("R", 6, -330, 300); await sleep(500); this.release(); }
  async goBoard() { await this.walkTo(520, FLOOR - 8, 1.16, 1.4); }
  clearBoard() { this.board = []; }
  async eraseBoard() { this.eraser = 0; const st = performance.now(); window.SFX && SFX.place(); await new Promise(res => { const f = () => { const p = clamp((performance.now() - st) / 800, 0, 1); this.eraser = p; if (p < 1) requestAnimationFrame(f); else res(); }; f(); }); this.board = []; this.eraser = 0; }
  boardLine(text, color = "black") { const item = {text: String(text), color: PEN[color] || color, y: 224 + this.board.length * 48, shown: 0}; this.board.push(item); return item; }
  async write(text, color = "black") {
    const T = this.T; if (this.board.length >= 5) await this.eraseBoard();
    if (T.penColor !== color && PEN[color]) await this.changePen(color);
    if (T.turn < .9) { await this.goBoard(); await this.turn(1, .5); }
    const item = this.boardLine(text, color); T.gesture = false; T.lockR = false;
    await new Promise(res => { this.writing = {item, acc: 0, speed: 13, done: res}; }); await sleep(120);
  }
  async faceClass() { await this.turn(0, .45); this.T.gesture = true; this.release(); this.idleHands(); }

  /* ----- speech ----- */
  async say(text) {
    const T = this.T; T.talking = true; T.gesture = true; this.idleHands();
    await V.voice.speak(text, this.teacher, {onChunk: c => this.hooks.subtitle && this.hooks.subtitle(c)});
    T.talking = false; if (this.hooks.subtitle && !this.cancelled) this.hooks.subtitle("");
  }
  stopSpeech() { this.cancelled = true; V.voice.stop(); }
  pause(on) { this.paused = on; V.voice.pause(on); }
  resetCancel() { this.cancelled = false; }

  /* ----- draw ----- */
  draw(t) {
    const g = this.g, c = this.cv; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height);
    const sc = Math.min(c.width / W, c.height / H), ox = (c.width - W * sc) / 2, oy = (c.height - H * sc) / 2;
    g.setTransform(sc, 0, 0, sc, ox, oy); g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
    g.drawImage(this.bg, 0, 0); this.drawDoor(g); this.drawClock(g, t); this.drawDust(g); this.drawBoard(g, t); this.drawItems(g, t);
    this.drawTeacher(g, t); g.drawImage(this.fg, 0, 0); g.restore();
  }
  drawDoor(g) {
    const d = this.doorOpen; g.fillStyle = "#4b3322"; g.fillRect(34, 296, 124, 256); g.fillStyle = "#14120f"; g.fillRect(44, 306, 104, 242);
    if (d > .02) { const gr = g.createLinearGradient(44, 306, 148, 306); gr.addColorStop(0, "#3a352c"); gr.addColorStop(1, "#6b645a"); g.fillStyle = gr; g.fillRect(44, 306, 104, 242); }
    g.save(); g.translate(44, 0); g.transform(1 - d * .82, 0, 0, 1, 0, 0); let gr = g.createLinearGradient(0, 0, 104, 0); gr.addColorStop(0, "#8a5c38"); gr.addColorStop(1, "#6e4528"); g.fillStyle = gr; g.fillRect(0, 306, 104, 242); g.strokeStyle = "#00000030"; g.strokeRect(10, 322, 84, 90); g.strokeRect(10, 428, 84, 100); g.fillStyle = "#d8b060"; g.beginPath(); g.arc(90, 436, 5, 0, 7); g.fill(); g.restore();
  }
  drawClock(g, t) { const cx = 104, cy = 215, r = 34; g.fillStyle = "#222"; g.beginPath(); g.arc(cx, cy, r + 4, 0, 7); g.fill(); g.fillStyle = "#faf8f0"; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.strokeStyle = "#222"; g.lineWidth = 2; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(cx + Math.sin(a) * (r - 6), cy - Math.cos(a) * (r - 6)); g.lineTo(cx + Math.sin(a) * (r - 2), cy - Math.cos(a) * (r - 2)); g.stroke(); }
    const d = new Date(), hh = (d.getHours() % 12 + d.getMinutes() / 60) / 12 * 6.283, mm = (d.getMinutes() + d.getSeconds() / 60) / 60 * 6.283, ss = d.getSeconds() / 60 * 6.283;
    g.lineCap = "round"; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(hh) * 16, cy - Math.cos(hh) * 16); g.stroke(); g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(mm) * 25, cy - Math.cos(mm) * 25); g.stroke(); g.strokeStyle = "#c81e1e"; g.lineWidth = 1; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(ss) * 28, cy - Math.cos(ss) * 28); g.stroke(); }
  drawDust(g) { g.save(); g.globalCompositeOperation = "lighter"; this.dust.forEach(d => { const a = clamp((d.y - 130) / 200, 0, 1) * clamp((660 - d.y) / 160, 0, 1) * .5; g.fillStyle = `rgba(255,248,220,${a})`; g.beginPath(); g.arc(d.x + (d.y - 130) * .5, d.y, d.r, 0, 7); g.fill(); }); g.restore(); }
  drawBoard(g, t) {
    const x = 430, y = 104, w = 800, h = 340; g.textAlign = V.lang === "en" ? "left" : "right"; g.direction = V.lang === "en" ? "ltr" : "rtl";
    g.font = `700 33px "Segoe Print","Bradley Hand","Noto Sans Arabic","Comic Sans MS",cursive,sans-serif`; this.cursor = null;
    for (const it of this.board) { g.fillStyle = it.color; const s = it.text.slice(0, it.shown); const px = V.lang === "en" ? x + 28 : x + w - 28; g.fillText(s, px, it.y);
      if (this.writing && it === this.writing.item) { const m = g.measureText(s).width; this.cursor = {x: V.lang === "en" ? px + m : px - m, y: it.y}; } }
    if (this.eraser > 0) { const ex = x + w - this.eraser * w; g.fillStyle = "#f6f6f6"; g.fillRect(ex, y, w - (ex - x), h); g.fillStyle = "#3a3d44"; g.beginPath(); g.roundRect(ex - 8, y + 80, 44, 78, 6); g.fill(); }
    g.direction = "ltr";
  }
  drawItems(g, t) {
    if (this.cup.onTable) this.drawCup(g, this.cup.x, this.cup.y + 12, 1);
    if (this.case_.onTable) this.drawCase(g, this.case_.x, this.case_.y + 8);
  }
  drawCup(g, x, y, s = 1) {
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = "#00000030"; g.beginPath(); g.ellipse(2, 1, 17, 4, 0, 0, 7); g.fill();
    let gr = g.createLinearGradient(-17, 0, 17, 0); gr.addColorStop(0, "#f4f4f0"); gr.addColorStop(.6, "#fff"); gr.addColorStop(1, "#cfcfc8"); g.fillStyle = gr; g.beginPath(); g.moveTo(-17, -34); g.lineTo(17, -34); g.lineTo(13, 0); g.lineTo(-13, 0); g.closePath(); g.fill();
    g.fillStyle = "#1f1f24"; g.fillRect(-16, -20, 32, 6); g.strokeStyle = "#e8e8e2"; g.lineWidth = 5; g.beginPath(); g.arc(19, -19, 9, -1.4, 1.4); g.stroke();
    g.fillStyle = "#5a3a22"; g.beginPath(); g.ellipse(0, -34, 16, 3.6, 0, 0, 7); g.fill();
    g.strokeStyle = "#ffffff99"; g.lineWidth = 3; g.lineCap = "round"; for (let i = 0; i < 2; i++) { const o = (this.cup.steam * 1.2 + i * 1.3) % 3; g.globalAlpha = (1 - o / 3) * .7; g.beginPath(); g.moveTo(-5 + i * 11, -40); g.quadraticCurveTo(-11 + i * 11 + Math.sin(o * 3) * 5, -52 - o * 5, -5 + i * 11, -66 - o * 5); g.stroke(); } g.restore();
  }
  drawCase(g, x, y) {
    g.save(); g.translate(x, y); g.fillStyle = "#00000030"; g.beginPath(); g.ellipse(0, 6, 40, 4, 0, 0, 7); g.fill(); let gr = g.createLinearGradient(0, -20, 0, 6); gr.addColorStop(0, "#35507a"); gr.addColorStop(1, "#1f3250"); g.fillStyle = gr; g.beginPath(); g.roundRect(-38, -18, 76, 24, 8); g.fill(); g.fillStyle = "#ffffff22"; g.fillRect(-34, -16, 68, 4); g.fillStyle = "#c9a24a"; g.fillRect(-5, -10, 10, 8);
    ["#15151a", "#c81e1e", "#14803c", "#6d2ec7"].forEach((c, i) => { g.fillStyle = c; g.save(); g.translate(-22 + i * 13, -18); g.rotate(-.35 + i * .2); g.fillRect(-2, -15, 5, 17); g.restore(); }); g.restore();
  }

  /* ----- teacher ----- */
  drawTeacher(g, t) {
    const T = this.T, L = this.look; if (!T.vis) return;
    const F = !!L.female, back = T.turn > .5, bw = L.build || 1, s = T.s, sx = T.x, sy = T.y + T.bounce * s;
    const swing = T.walking ? Math.sin(T.walk) : 0, bob = T.walking ? Math.abs(Math.cos(T.walk)) * 7 : Math.sin(t * 1.8) * 1.4;
    g.save(); g.translate(sx, sy); g.scale(s, s);
    // floor shadow
    g.fillStyle = "#00000050"; g.beginPath(); g.ellipse(0, 6, 80 * bw, 14, 0, 0, 7); g.fill();
    // legs
    const legCol = F && L.skirt ? "#2c2330" : L.pants;
    const leg = (dx, ph) => { g.save(); g.translate(dx * bw, -192); g.rotate(ph * .38); let gr = g.createLinearGradient(-18, 0, 18, 0); gr.addColorStop(0, lt(legCol, .08)); gr.addColorStop(.6, legCol); gr.addColorStop(1, dk(legCol, .3)); g.fillStyle = gr; g.beginPath(); g.moveTo(-19, 0); g.lineTo(19, 0); g.lineTo(15, 176); g.lineTo(-15, 176); g.closePath(); g.fill();
      g.fillStyle = L.shoes; g.beginPath(); g.moveTo(-16, 172); g.quadraticCurveTo(-18, 192, 4, 194); g.lineTo(30, 194); g.quadraticCurveTo(36, 186, 24, 178); g.lineTo(16, 172); g.closePath(); g.fill(); g.fillStyle = "#ffffff30"; g.fillRect(-10, 182, 30, 3); g.restore(); };
    leg(-26, swing); leg(26, -swing);
    if (F && L.skirt) { const sw = swing * 12; let gr = g.createLinearGradient(-80, 0, 80, 0); gr.addColorStop(0, lt(L.skirt, .05)); gr.addColorStop(1, dk(L.skirt, .35)); g.fillStyle = gr; g.beginPath(); g.moveTo(-50 * bw, -196); g.lineTo(50 * bw, -196); g.lineTo(78 * bw + sw, -34); g.quadraticCurveTo(0, -20, -78 * bw + sw, -34); g.closePath(); g.fill(); g.strokeStyle = "#00000028"; g.lineWidth = 2; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * 14 * bw, -190); g.lineTo(i * 22 * bw + sw * .5, -40); g.stroke(); } }
    g.translate(0, -bob);
    const squash = lerp(1, .78, T.turn) * bw; this.drawTorso(g, L, back, squash, t);
    // neck
    let gr = g.createLinearGradient(0, -352, 0, -318); gr.addColorStop(0, L.skin2); gr.addColorStop(1, dk(L.skin2, .35)); g.fillStyle = gr; g.fillRect(-13, -352, 26, 38);
    if (!back && L.style === "hijab") { g.fillStyle = L.hijab; g.beginPath(); g.moveTo(-50, -330); g.quadraticCurveTo(0, -296, 50, -330); g.lineTo(60, -262); g.quadraticCurveTo(0, -238, -60, -262); g.closePath(); g.fill(); g.strokeStyle = dk(L.hijab, .3); g.lineWidth = 2; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 16, -322); g.quadraticCurveTo(i * 20, -285, i * 26, -250); g.stroke(); } }
    this.drawHead(g, 0, -364, T, back, t, L);
    // arms (back arm first for depth: left then right)
    this.drawArm(g, -1, L, back, squash, t); this.drawArm(g, 1, L, back, squash, t);
    g.restore();
  }
  drawTorso(g, L, back, squash, t) {
    const F = !!L.female, jacket = L.jacket, base = jacket ? L.shirt : L.shirt, top = back ? dk(L.jacket || L.shirt, .15) : (L.jacket || L.shirt), bot = back ? dk(L.jacket || L.shirt2 || L.shirt, .3) : dk(L.jacket || L.shirt2 || L.shirt, .22);
    g.save(); g.scale(squash, 1); const sh = F ? 50 : 58, wst = F ? 38 : 44;
    let gr = g.createLinearGradient(-sh, 0, sh, 0); gr.addColorStop(0, lt(top, .06)); gr.addColorStop(.55, top); gr.addColorStop(1, bot);
    g.fillStyle = gr; g.beginPath(); g.moveTo(-sh, -316); g.quadraticCurveTo(0, -334, sh, -316); g.lineTo(sh + 2, -268); g.quadraticCurveTo(wst + 8, -228, wst, -192); g.lineTo(-wst, -192); g.quadraticCurveTo(-wst - 8, -228, -sh - 2, -268); g.closePath(); g.fill();
    // folds
    g.strokeStyle = "#00000022"; g.lineWidth = 2; g.beginPath(); g.moveTo(-18, -250); g.quadraticCurveTo(-10, -226, -22, -200); g.moveTo(22, -258); g.quadraticCurveTo(30, -232, 20, -204); g.stroke();
    if (!F) { g.fillStyle = "#1c1c20"; g.fillRect(-wst, -198, wst * 2, 8); g.fillStyle = "#c9a24a"; g.fillRect(-7, -197, 14, 6); }
    if (!back) this.drawCollar(g, L);
    g.restore();
  }
  drawCollar(g, L) {
    const c = L.collar || (L.jacket ? "jacket" : "tie");
    if (L.jacket) { // shirt visible between lapels + tie
      g.fillStyle = L.shirt; g.beginPath(); g.moveTo(-16, -330); g.lineTo(0, -262); g.lineTo(16, -330); g.lineTo(9, -334); g.lineTo(0, -318); g.lineTo(-9, -334); g.closePath(); g.fill();
      if (L.tie) { g.fillStyle = L.tie; g.beginPath(); g.moveTo(-5, -314); g.lineTo(5, -314); g.lineTo(8, -236); g.lineTo(0, -226); g.lineTo(-8, -236); g.closePath(); g.fill(); g.fillStyle = "#ffffff1c"; g.fillRect(-1, -312, 2, 80); }
      g.fillStyle = dk(L.jacket, .35); g.beginPath(); g.moveTo(-16, -330); g.lineTo(-3, -226); g.lineTo(-30, -216); g.lineTo(-52, -300); g.closePath(); g.fill(); g.beginPath(); g.moveTo(16, -330); g.lineTo(3, -226); g.lineTo(30, -216); g.lineTo(52, -300); g.closePath(); g.fill(); g.fillStyle = "#c9a24a"; g.beginPath(); g.arc(0, -212, 3, 0, 7); g.fill(); return;
    }
    if (c === "polo") { g.fillStyle = dk(L.shirt2, .22); g.beginPath(); g.moveTo(-22, -334); g.lineTo(-3, -308); g.lineTo(-18, -300); g.lineTo(-32, -322); g.fill(); g.beginPath(); g.moveTo(22, -334); g.lineTo(3, -308); g.lineTo(18, -300); g.lineTo(32, -322); g.fill(); g.fillStyle = "#f0ead8"; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, -298 + i * 18, 2.6, 0, 7); g.fill(); } }
    else if (c === "tee") { g.fillStyle = "#00000038"; g.beginPath(); g.ellipse(0, -328, 20, 10, 0, 0, Math.PI); g.fill(); g.fillStyle = "#ffffff30"; g.fillRect(-44, -270, 88, 10); g.fillStyle = "#ffffff1a"; g.fillRect(-44, -254, 88, 4); }
    else if (c === "blouse") { g.fillStyle = "#00000028"; g.beginPath(); g.ellipse(0, -330, 20, 11, 0, 0, Math.PI); g.fill(); g.strokeStyle = lt(L.shirt, .45); g.lineWidth = 2; g.beginPath(); g.moveTo(-14, -326); g.quadraticCurveTo(0, -302, 14, -326); g.stroke(); g.fillStyle = "#e9d28a"; g.beginPath(); g.arc(0, -292, 4, 0, 7); g.fill(); }
    else if (c === "cardigan") { g.fillStyle = "#f3ead8"; g.beginPath(); g.moveTo(-17, -330); g.lineTo(0, -292); g.lineTo(17, -330); g.lineTo(0, -318); g.fill(); g.strokeStyle = dk(L.shirt, .35); g.lineWidth = 3; g.beginPath(); g.moveTo(-14, -328); g.lineTo(-6, -200); g.moveTo(14, -328); g.lineTo(6, -200); g.stroke(); g.fillStyle = dk(L.shirt, .35); for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(0, -286 + i * 24, 3, 0, 7); g.fill(); } }
  }
  drawArm(g, side, L, back, squash, t) {
    const T = this.T, F = !!L.female, shd = {x: side * (F ? 46 : 54) * squash, y: -312}, h = T[side > 0 ? "R" : "L"]; let hx = h.x, hy = h.y;
    if (side > 0 && this.writing && this.cursor) { const lx = (this.cursor.x - T.x) / T.s + (V.lang === "en" ? 0 : 6), ly = (this.cursor.y - 14 - T.y) / T.s + Math.sin(t * 30) * 2.4; hx = lx; hy = ly; T.Rt = {x: lx, y: ly}; T.R = {x: hx, y: hy}; }
    const l1 = 80, l2 = 74; let dx = hx - shd.x, dy = hy - shd.y, d = Math.hypot(dx, dy); d = Math.min(d, l1 + l2 - 2); const a = Math.atan2(dy, dx);
    const ang = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), e1 = a + ang, e2 = a - ang;
    const sc1 = Math.sin(e1) + .8 * side * Math.cos(e1), sc2 = Math.sin(e2) + .8 * side * Math.cos(e2), e = sc1 >= sc2 ? e1 : e2;
    const ex = shd.x + l1 * Math.cos(e), ey = shd.y + l1 * Math.sin(e), px = shd.x + d * Math.cos(a), py = shd.y + d * Math.sin(a);
    const sleeve = back ? dk(L.jacket || L.shirt, .18) : (L.jacket || L.shirt), sleeve2 = back ? dk(L.jacket || L.shirt2 || L.shirt, .25) : (L.jacket ? L.jacket : (L.shirt2 || L.shirt));
    g.lineCap = "round"; g.strokeStyle = dk(sleeve, .1); g.lineWidth = F ? 25 : 29; g.beginPath(); g.moveTo(shd.x, shd.y); g.lineTo(ex, ey); g.stroke(); g.strokeStyle = sleeve; g.lineWidth = F ? 22 : 26; g.beginPath(); g.moveTo(shd.x, shd.y); g.lineTo(ex, ey); g.stroke();
    g.strokeStyle = sleeve2; g.lineWidth = F ? 21 : 24; g.beginPath(); g.moveTo(ex, ey); g.lineTo(px - (px - ex) * .18, py - (py - ey) * .18); g.stroke();
    if (L.jacket && !back) { g.strokeStyle = L.shirt; g.lineWidth = 15; g.beginPath(); g.moveTo(px - (px - ex) * .24, py - (py - ey) * .24); g.lineTo(px - (px - ex) * .1, py - (py - ey) * .1); g.stroke(); }
    this.drawHand(g, px, py, side, L, a);
    if (side > 0) { if (T.held === "cup") this.drawCup(g, px + 4, py + 28, .95); if (T.hasPen && !T.held) { g.save(); g.translate(px, py); g.rotate(-.75); g.fillStyle = "#eceae4"; g.fillRect(-2.6, -2, 6, 28); g.fillStyle = PEN[T.penColor]; g.fillRect(-2.6, 24, 6, 9); g.fillStyle = "#00000030"; g.fillRect(1, -2, 2, 28); g.restore(); } if (T.held === "case") this.drawCase(g, px, py + 20); }
  }
  drawHand(g, x, y, side, L, ang) {
    g.save(); g.translate(x, y); g.rotate(ang - Math.PI / 2 + (side > 0 ? .1 : -.1)); const sk = L.skin2; let gr = g.createRadialGradient(-2, 4, 2, 0, 8, 14); gr.addColorStop(0, lt(sk, .12)); gr.addColorStop(1, sk);
    g.fillStyle = gr; g.beginPath(); g.ellipse(0, 9, 9.5, 12, 0, 0, 7); g.fill(); g.strokeStyle = sk; g.lineWidth = 5; g.lineCap = "round"; for (let i = -1; i <= 2; i++) { g.beginPath(); g.moveTo(i * 4.2 - .8, 16); g.lineTo(i * 4.4 - .8 + side * .6, 24 + (i === 0 || i === 1 ? 2 : 0)); g.stroke(); }
    g.beginPath(); g.moveTo(side * -8, 8); g.lineTo(side * -13, 16); g.stroke(); g.strokeStyle = "#00000022"; g.lineWidth = 1; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * 4.2 + 2.6, 14); g.lineTo(i * 4.4 + 2.6, 22); g.stroke(); } g.restore();
  }
  drawHead(g, x, y, T, back, t, L) {
    L = L || this.look; const F = !!L.female, hs = L.style, seed = (L.skin || "").charCodeAt(2) || 7;
    g.save(); g.translate(x, y); g.rotate(T.tilt + (T.talking ? Math.sin(t * 2.6) * .018 : Math.sin(t * .8) * .006));
    const faceShape = () => { g.beginPath(); g.moveTo(0, -38); g.bezierCurveTo(24, -38, 31, -20, 30, -4); g.bezierCurveTo(29, 14, 20, 30, 9, 37); g.quadraticCurveTo(0, 41, -9, 37); g.bezierCurveTo(-20, 30, -29, 14, -30, -4); g.bezierCurveTo(-31, -20, -24, -38, 0, -38); g.closePath(); };
    // hair/scarf behind
    if (hs === "long") { g.fillStyle = dk(L.hair, 0); g.beginPath(); g.moveTo(-36, -22); g.quadraticCurveTo(-48, 52, -34, 100); g.lineTo(34, 100); g.quadraticCurveTo(48, 52, 36, -22); g.quadraticCurveTo(0, -62, -36, -22); g.fill(); }
    if (hs === "ponytail") { g.fillStyle = L.hair; g.beginPath(); g.moveTo(26, -30); g.quadraticCurveTo(80, -22, 62, 50); g.quadraticCurveTo(52, 16, 28, 4); g.fill(); g.fillStyle = "#e0485c"; g.beginPath(); g.arc(30, -26, 5, 0, 7); g.fill(); }
    if (hs === "hijab") { let gr = g.createRadialGradient(-10, -20, 10, 0, 6, 62); gr.addColorStop(0, lt(L.hijab, .08)); gr.addColorStop(1, dk(L.hijab, .25)); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 4, 47, 58, 0, 0, 7); g.fill(); }
    // ears
    if (hs !== "hijab") { g.fillStyle = L.skin2; g.beginPath(); g.ellipse(-30, -1, 4.5, 8, 0, 0, 7); g.ellipse(30, -1, 4.5, 8, 0, 0, 7); g.fill(); g.fillStyle = dk(L.skin2, .25); g.beginPath(); g.ellipse(-30, 0, 2, 4.5, 0, 0, 7); g.ellipse(30, 0, 2, 4.5, 0, 0, 7); g.fill(); }
    // face
    let fg = g.createRadialGradient(-9, -14, 5, 0, 2, 46); fg.addColorStop(0, lt(L.skin, .06)); fg.addColorStop(.7, L.skin); fg.addColorStop(1, L.skin2); g.fillStyle = fg; faceShape(); g.fill();
    if (back) { g.fillStyle = hs === "hijab" ? L.hijab : (hs === "bald" ? L.skin : L.hair); g.beginPath(); g.ellipse(0, -1, 31, 39, 0, 0, 7); g.fill(); if (hs === "bald") { g.fillStyle = L.hair; g.fillRect(-31, -2, 7, 14); g.fillRect(24, -2, 7, 14); } g.restore(); return; }
    // face volume shading (clipped)
    g.save(); faceShape(); g.clip(); let sg = g.createLinearGradient(-30, 0, 30, 0); sg.addColorStop(0, "rgba(0,0,0,0)"); sg.addColorStop(.55, "rgba(0,0,0,0)"); sg.addColorStop(1, "rgba(60,30,10,.22)"); g.fillStyle = sg; g.fillRect(-32, -40, 64, 82);
    let jg = g.createLinearGradient(0, 14, 0, 40); jg.addColorStop(0, "rgba(60,30,10,0)"); jg.addColorStop(1, "rgba(60,30,10,.2)"); g.fillStyle = jg; g.fillRect(-32, 14, 64, 28); g.restore();
    // hair front
    const hairFill = hs === "white" ? "#dedcd6" : L.hair; g.fillStyle = hairFill;
    if (hs === "short" || hs === "white") { g.beginPath(); g.moveTo(-31, -6); g.bezierCurveTo(-36, -44, -14, -50, 4, -48); g.bezierCurveTo(26, -48, 36, -34, 31, -6); g.bezierCurveTo(28, -26, 14, -33, -2, -31); g.bezierCurveTo(-18, -30, -28, -22, -31, -6); g.closePath(); g.fill(); g.strokeStyle = hs === "white" ? "#ffffff80" : "#ffffff20"; g.lineWidth = 1.2; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(-22 + i * 7, -42); g.quadraticCurveTo(-18 + i * 7, -36, -14 + i * 7, -32); g.stroke(); } }
    else if (hs === "spiky") { g.beginPath(); g.moveTo(-31, -4); for (let i = 0; i < 7; i++) { const px = -31 + i * 9; g.lineTo(px + 3, -50 - (i % 2) * 10); g.lineTo(px + 8, -30); } g.lineTo(31, -4); g.bezierCurveTo(30, -26, 12, -30, 0, -30); g.bezierCurveTo(-14, -30, -30, -24, -31, -4); g.fill(); }
    else if (hs === "bald") { g.fillRect(-32, -4, 5, 14); g.fillRect(27, -4, 5, 14); g.fillStyle = "#ffffff26"; g.beginPath(); g.ellipse(-9, -34, 12, 5, -.4, 0, 7); g.fill(); }
    else if (hs === "long") { g.beginPath(); g.moveTo(-32, 6); g.bezierCurveTo(-38, -46, -10, -52, 2, -50); g.bezierCurveTo(26, -50, 38, -36, 32, 6); g.bezierCurveTo(30, -20, 14, -32, 4, -31); g.bezierCurveTo(-12, -30, -28, -20, -32, 6); g.fill(); }
    else if (hs === "ponytail") { g.beginPath(); g.moveTo(-31, -4); g.bezierCurveTo(-36, -46, -10, -50, 2, -48); g.bezierCurveTo(26, -48, 36, -36, 31, -4); g.bezierCurveTo(24, -24, 8, -30, -4, -28); g.bezierCurveTo(-18, -26, -27, -18, -31, -4); g.fill(); }
    else if (hs === "hijab") { let gr = g.createLinearGradient(-40, -40, 40, 10); gr.addColorStop(0, lt(L.hijab, .06)); gr.addColorStop(1, dk(L.hijab, .2)); g.fillStyle = gr; g.beginPath(); g.moveTo(-40, 14); g.bezierCurveTo(-46, -52, -14, -58, 2, -56); g.bezierCurveTo(30, -56, 46, -44, 40, 14); g.bezierCurveTo(33, -22, 16, -34, 0, -33); g.bezierCurveTo(-18, -33, -34, -20, -40, 14); g.fill(); g.strokeStyle = dk(L.hijab, .35); g.lineWidth = 1.6; g.beginPath(); g.moveTo(-30, -16); g.quadraticCurveTo(0, -42, 32, -14); g.stroke(); }
    // brows
    const br = T.brow * -6; g.fillStyle = hs === "white" ? "#bdbab2" : (hs === "hijab" ? "#2f2016" : L.hair); [[-12, 1], [12, -1]].forEach(([bx, sd]) => { g.beginPath(); g.moveTo(bx - 9 * sd * -1 - 0, -16 + br); g.moveTo(bx - 8, -15 + br + (sd > 0 ? 0 : 0)); g.quadraticCurveTo(bx, -20 + br - (sd < 0 ? 0 : 0), bx + 8, -15 + br); g.quadraticCurveTo(bx, -17.5 + br, bx - 8, -13.5 + br); g.closePath(); g.fill(); });
    // eyes
    const bl = T.blink > 0 ? 1 : 0, laugh = T.laugh > 0;
    [-12, 12].forEach(ex => { const lx = ex + T.look.x, ly = -6 + T.look.y;
      if (laugh) { g.strokeStyle = "#2b1d14"; g.lineWidth = 2.4; g.beginPath(); g.arc(ex, -4, 5.5, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); return; }
      g.fillStyle = "#f6f3ee"; g.beginPath(); g.ellipse(ex, -6, 7.2, 4.4 * (1 - bl * .9), 0, 0, 7); g.fill();
      if (!bl) { let ig = g.createRadialGradient(lx - .8, ly - .8, .5, lx, ly, 3.8); ig.addColorStop(0, L.eyes || "#7a5230"); ig.addColorStop(1, dk(L.eyes || "#7a5230", .6)); g.fillStyle = ig; g.beginPath(); g.arc(lx, ly, 3.6, 0, 7); g.fill(); g.fillStyle = "#050505"; g.beginPath(); g.arc(lx, ly, 1.7, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(lx + 1.2, ly - 1.2, 1, 0, 7); g.fill(); }
      g.strokeStyle = "#2a1c14"; g.lineWidth = F ? 2.2 : 1.8; g.beginPath(); g.ellipse(ex, -6, 7.4, 4.5 * (1 - bl * .9), 0, Math.PI * 1.04, Math.PI * 1.96); g.stroke();
      g.strokeStyle = dk(L.skin2, .2); g.lineWidth = 1; g.beginPath(); g.ellipse(ex, -7.6, 8, 4.2, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
      if (F) { g.strokeStyle = "#1a1210"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(ex - 7, -8); g.lineTo(ex - 10, -11); g.moveTo(ex + 7, -8); g.lineTo(ex + 10, -11); g.moveTo(ex, -10.5); g.lineTo(ex, -13.5); g.stroke(); } });
    // glasses
    if (L.glasses) { g.strokeStyle = L.glasses; g.lineWidth = 1.9; g.beginPath(); g.roundRect(-21, -13, 17, 14, F ? 6 : 3); g.roundRect(4, -13, 17, 14, F ? 6 : 3); g.moveTo(-4, -7); g.lineTo(4, -7); g.moveTo(-21, -8); g.lineTo(-30, -9); g.moveTo(21, -8); g.lineTo(30, -9); g.stroke(); g.fillStyle = "#d8ecff22"; g.fillRect(-20, -12, 15, 12); g.fillRect(5, -12, 15, 12); g.strokeStyle = "#ffffff77"; g.lineWidth = 1; g.beginPath(); g.moveTo(-18, -10); g.lineTo(-13, -3); g.moveTo(7, -10); g.lineTo(12, -3); g.stroke(); }
    // nose
    g.strokeStyle = dk(L.skin2, .18); g.lineWidth = 1.5; g.beginPath(); g.moveTo(-2.5, -4); g.quadraticCurveTo(-4.5, 8, -5, 11); g.stroke(); g.fillStyle = dk(L.skin2, .12); g.beginPath(); g.ellipse(0, 11, 5.4, 3.6, 0, 0, 7); g.fill(); g.fillStyle = "#3a1c1066"; g.beginPath(); g.ellipse(-2.6, 12, 1.5, 1, 0, 0, 7); g.ellipse(2.6, 12, 1.5, 1, 0, 0, 7); g.fill(); g.fillStyle = "#ffffff30"; g.beginPath(); g.ellipse(-1, 8, 1.2, 3, 0, 0, 7); g.fill();
    if (F) { g.fillStyle = "#e8737f1f"; g.beginPath(); g.ellipse(-19, 12, 8, 5, 0, 0, 7); g.ellipse(19, 12, 8, 5, 0, 0, 7); g.fill(); }
    // stubble / beard
    if (L.stubble) { const r = rng(seed); g.fillStyle = "#2a1a1018"; for (let i = 0; i < 180; i++) { const a = r() * 6.28, rr = 12 + r() * 20, px = Math.cos(a) * rr * .95, py = 14 + Math.abs(Math.sin(a)) * rr * .62; if (py > 12 && py < 38) g.fillRect(px, py, 1, 1); } }
    if (L.beard) { g.save(); faceShape(); g.clip(); g.fillStyle = L.beard; g.beginPath(); g.moveTo(-31, 2); g.quadraticCurveTo(-26, 16, -17, 22); g.quadraticCurveTo(0, 17, 17, 22); g.quadraticCurveTo(26, 16, 31, 2); g.lineTo(32, 46); g.lineTo(-32, 46); g.closePath(); g.fill(); const r = rng(seed + 3); g.fillStyle = "#ffffff10"; for (let i = 0; i < 90; i++) g.fillRect(-26 + r() * 52, 22 + r() * 20, 1, 3); g.restore(); }
    // mouth
    const m = clamp(T.mouth, 0, 1), wide = T.wide, my = 23, mw = 8 + wide * 4 - (m > .5 ? (1 - wide) * 2 : 0);
    if (m < .07) { g.strokeStyle = F ? "#b5495c" : "#8a4a42"; g.lineWidth = F ? 3.4 : 2.6; g.lineCap = "round"; g.beginPath(); g.moveTo(-mw, my); g.quadraticCurveTo(0, my + 1.5 + T.smile * 7, mw, my); g.stroke(); if (F) { g.strokeStyle = "#d8707f"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-mw + 2, my + 1); g.quadraticCurveTo(0, my + 3 + T.smile * 7, mw - 2, my + 1); g.stroke(); } }
    else { const oh = 2 + m * 10; g.fillStyle = "#4a1212"; g.beginPath(); g.ellipse(0, my + oh * .45, mw * (1 - m * .12), oh * .55 + 1, 0, 0, 7); g.fill(); g.save(); g.beginPath(); g.ellipse(0, my + oh * .45, mw * (1 - m * .12), oh * .55 + 1, 0, 0, 7); g.clip(); g.fillStyle = "#f4f1ea"; g.fillRect(-mw, my - 1, mw * 2, 3.4 + m * 1.5); g.fillStyle = "#cf5a66"; g.beginPath(); g.ellipse(0, my + oh * .95, mw * .55, oh * .3, 0, 0, 7); g.fill(); g.restore(); g.strokeStyle = F ? "#b5495c" : "#8a4a42"; g.lineWidth = F ? 2.6 : 2; g.beginPath(); g.ellipse(0, my + oh * .45, mw * (1 - m * .12) + 1, oh * .55 + 2, 0, 0, 7); g.stroke(); }
    // mustache
    if (L.mustache) { g.fillStyle = L.mustache; g.beginPath(); g.moveTo(0, 16); g.quadraticCurveTo(-14, 13, -17, 22); g.quadraticCurveTo(-8, 19, 0, 19.5); g.quadraticCurveTo(8, 19, 17, 22); g.quadraticCurveTo(14, 13, 0, 16); g.fill(); }
    g.restore();
  }
}
V.Classroom = Classroom;
V.previewTeacher = (cv, id) => {
  const tch = V.TEACHERS.find(t => t.id === id) || V.TEACHERS[0], g = cv.getContext("2d"), w = cv.width, h = cv.height; g.setTransform(1, 0, 0, 1, 0, 0);
  let gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#2a2a2a"); gr.addColorStop(1, "#0b0b0b"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const stub = Object.create(Classroom.prototype); stub._look = tch.look; stub.look = tch.look; stub.teacher = tch;
  stub.T = {x: 0, y: 0, s: 1, turn: 0, vis: 1, walk: 0, walking: false, mouth: .12, wide: .5, talking: false, blink: 0, brow: 0, smile: .55, laugh: 0, tilt: 0, bounce: 0, R: {x: 66, y: -200}, L: {x: -60, y: -176}, Rt: {x: 0, y: 0}, Lt: {x: 0, y: 0}, held: null, penColor: "black", hasPen: false, look: {x: 0, y: 0}};
  stub.writing = null; stub.cursor = null; stub.cup = {onTable: false, steam: 0}; stub.case_ = {onTable: false};
  g.save(); const sc = h / 330; g.translate(w / 2, h + 118 * sc); g.scale(sc, sc);
  const rl = g.createRadialGradient(-30, -420, 10, 0, -380, 220); rl.addColorStop(0, "rgba(255,255,255,.22)"); rl.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = rl; g.fillRect(-w, -600, w * 2, 700);
  stub.drawTeacher(g, 1.2); g.restore();
};
})();
