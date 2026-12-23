/* VOLTAGE EDU AI 5.0 — animated classroom + teacher (Canvas 2D). */
(() => {
const W = 1280, H = 720;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const PEN = {black:"#111", blue:"#1d4ed8", red:"#dc2626", green:"#16a34a", purple:"#7c3aed", orange:"#ea580c"};

/* ---------- sound effects (WebAudio synth, no files needed) ---------- */
let AC = null;
function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === "suspended") AC.resume(); return AC; }
function noise(dur, f0, f1, gain = .25, q = 1.2, type = "bandpass") {
  const c = ac(); if (!c) return; const n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = c.createBufferSource(); s.buffer = buf; const f = c.createBiquadFilter(); f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, c.currentTime); f.frequency.linearRampToValueAtTime(f1, c.currentTime + dur);
  const g = c.createGain(); g.gain.value = gain; s.connect(f); f.connect(g); g.connect(c.destination); s.start();
}
function tone(freq, dur, gain = .12, type = "sine", f1) {
  const c = ac(); if (!c) return; const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(freq, c.currentTime);
  if (f1) o.frequency.linearRampToValueAtTime(f1, c.currentTime + dur);
  g.gain.setValueAtTime(gain, c.currentTime); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + dur); o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + dur);
}
const SFX = {
  step: () => tone(70 + Math.random() * 20, .09, .22, "triangle"),
  sip: () => { noise(.55, 500, 1800, .3, 3); setTimeout(() => noise(.25, 900, 400, .22, 2), 520); },
  cough: () => { noise(.12, 700, 300, .5, .8); setTimeout(() => noise(.14, 650, 280, .45, .8), 190); setTimeout(() => tone(140, .2, .1, "sawtooth", 110), 80); },
  ahem: () => { tone(120, .35, .12, "sawtooth", 170); noise(.25, 500, 900, .15, 1); },
  marker: () => tone(1800 + Math.random() * 400, .05, .035, "square"),
  place: () => { tone(220, .08, .2, "triangle"); noise(.05, 1200, 800, .2); },
  door: () => { tone(150, .5, .1, "sawtooth", 90); },
  laugh: () => { for (let i = 0; i < 4; i++) setTimeout(() => tone(240 + i * 20, .1, .09, "square", 200), i * 120); },
  ding: () => { tone(880, .25, .15); setTimeout(() => tone(1320, .3, .13), 110); },
  oops: () => { tone(300, .25, .14, "sawtooth", 180); }
};

/* ---------- speech wrapper ---------- */
function pickVoice(persona) {
  const vs = (window.speechSynthesis && speechSynthesis.getVoices && speechSynthesis.getVoices()) || [];
  const ar = vs.filter(v => /^ar/i.test(v.lang));
  if (!ar.length) return null;
  const want = persona && persona.gender === "f" ? /female|woman|salma|laila|hoda|zira|ar-?eg.*f|شكري|سلمى/i : /male|man|naayf|shakir|maged|hamed|ar-?eg.*m|مجد|شاكر/i;
  const eg = ar.filter(v => /EG/i.test(v.lang));
  return (eg.find(v => want.test(v.name)) || eg[0] || ar.find(v => want.test(v.name)) || ar[0]);
}
function splitSpeech(text) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  const parts = clean.match(/[^.!؟?\n،]+[.!؟?،]?/g) || [clean];
  const out = []; let cur = "";
  for (const p of parts) { if ((cur + p).length > 150 && cur) { out.push(cur); cur = p; } else cur += p; }
  if (cur.trim()) out.push(cur); return out.filter(s => s.trim());
}
const MOUTH = {"ا":.95,"أ":.95,"آ":.95,"و":.55,"ع":.9,"ي":.45,"ى":.5,"ه":.8,"ح":.85,"م":.05,"ب":.05,"ف":.2,"ث":.25,"س":.3,"ش":.3,"ص":.3,"ز":.3,"ت":.4,"د":.45,"ن":.4,"ل":.5,"ر":.5,"ك":.6,"ق":.6,"خ":.7,"غ":.7,"ط":.5,"ظ":.5,"ض":.55,"ذ":.35,"ج":.5,"ة":.4,"ئ":.4,"ء":.5,"ؤ":.55};

class Classroom {
  constructor(canvas, hooks = {}) {
    this.cv = canvas; this.g = canvas.getContext("2d"); this.hooks = hooks; this.t0 = performance.now(); this.running = false;
    this.persona = null; this.studentName = ""; this.paused = false;
    this.T = {x: 150, y: 560, s: .62, turn: 0, vis: 0, walk: 0, walking: false, mouth: 0, mouthTarget: 0, talking: false, pulse: 0, shape: .5,
      blink: 0, nextBlink: 2, brow: 0, smile: .5, laugh: 0, tilt: 0, cough: 0, bounce: 0,
      R: {x: 58, y: -150}, L: {x: -58, y: -150}, Rt: {x: 58, y: -150}, Lt: {x: -58, y: -150}, held: null, penColor: "black", hasPen: false, hasCase: true, cupFull: true};
    this.doorOpen = 0; this.cup = {x: 168, y: 548, onTable: false, steam: 0}; this.case_ = {x: 262, y: 552, onTable: false};
    this.board = []; this.writing = null; this.cursor = null; this.eraser = 0; this.wiggle = 0;
    this.resize();
  }
  resize() { const r = this.cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); this.cv.width = Math.max(320, r.width * d); this.cv.height = Math.max(180, r.height * d); }
  start() { if (this.running) return; this.running = true; this.last = performance.now(); const loop = n => { if (!this.running) return; const dt = Math.min(.05, (n - this.last) / 1000); this.last = n; if (!this.paused) this.update(dt, n / 1000); this.draw(n / 1000); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
<<<<<<< HEAD
  stop() { this.running = false; if (this._curAudio) { try { this._curAudio.pause(); this._curAudio = null; } catch (e) {} } }
=======
  stop() { this.running = false; try { speechSynthesis.cancel(); } catch (e) {} }
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
  setPersona(p) { this.persona = p; }

  /* ---- update ---- */
  update(dt, t) {
    const T = this.T;
    T.nextBlink -= dt; if (T.nextBlink < 0) { T.blink = .16; T.nextBlink = 2 + Math.random() * 3; } if (T.blink > 0) T.blink -= dt;
    if (T.walking) { T.walk += dt * 9; if (Math.floor(T.walk / Math.PI) !== Math.floor((T.walk - dt * 9) / Math.PI)) SFX.step(); }
    // mouth lip-sync
    if (T.talking) { T.pulse = Math.max(0, T.pulse - dt * 3.2); const osc = .5 + .5 * Math.sin(t * 22 + Math.sin(t * 7) * 2); T.mouthTarget = clamp(T.shape * (.35 + .65 * osc) + T.pulse * .35, 0, 1); }
    else if (T.laugh <= 0) T.mouthTarget = 0;
    T.mouth = lerp(T.mouth, T.mouthTarget, clamp(dt * 20, 0, 1));
    if (T.laugh > 0) { T.laugh -= dt; T.bounce = Math.sin(t * 28) * 3; T.mouthTarget = .75 + .25 * Math.sin(t * 24); T.tilt = lerp(T.tilt, -.12, dt * 8); } else { T.bounce = lerp(T.bounce, 0, dt * 8); T.tilt = lerp(T.tilt, 0, dt * 6); }
    if (T.cough > 0) { T.cough -= dt; T.bounce = Math.sin(t * 40) * 3.5; }
    T.smile = lerp(T.smile, T.talking ? .6 : .5, dt * 4); T.brow = lerp(T.brow, 0, dt * 2.5);
    const k = clamp(dt * 11, 0, 1);
    for (const h of ["R", "L"]) { T[h].x = lerp(T[h].x, T[h + "t"].x, k); T[h].y = lerp(T[h].y, T[h + "t"].y, k); }
    if (this.doorOpen > 0 && this.doorOpen < 1 && this._door) this.doorOpen = clamp(this.doorOpen + this._door * dt * 1.6, 0, 1);
    this.cup.steam += dt;
    // writing reveal
    const w = this.writing;
    if (w) {
      w.acc += dt * w.speed; const n = Math.min(w.item.text.length, Math.floor(w.acc));
      if (n !== w.item.shown) { w.item.shown = n; if (n % 2 === 0) SFX.marker(); }
      if (n >= w.item.text.length) { w.done(); this.writing = null; }
    }
  }
  idleHands() { const T = this.T, g = Math.sin(performance.now() / 700) * 6; T.Rt = {x: 62, y: -150 + g}; T.Lt = {x: -62, y: -150 - g * .5}; }

  /* ---- actions ---- */
  async walkTo(x, y, s, dur = 1.6) {
    const T = this.T, x0 = T.x, y0 = T.y, s0 = T.s, st = performance.now(); T.walking = true; this.idleHands();
    await new Promise(res => { const f = () => { const p = clamp((performance.now() - st) / (dur * 1000), 0, 1), e = ease(p); T.x = lerp(x0, x, e); T.y = lerp(y0, y, e); T.s = lerp(s0, s, e); if (p < 1) requestAnimationFrame(f); else res(); }; f(); });
    T.walking = false; T.walk = 0;
  }
  async turn(to, dur = .45) { const T = this.T, a = T.turn, st = performance.now(); await new Promise(res => { const f = () => { const p = clamp((performance.now() - st) / (dur * 1000), 0, 1); T.turn = lerp(a, to, ease(p)); if (p < 1) requestAnimationFrame(f); else res(); }; f(); }); }
  async enter() {
    const T = this.T; T.vis = 0; T.x = 150; T.y = 468; T.s = .5; T.hasPen = false; this.cup.onTable = false; this.case_.onTable = false; T.held = "cup"; T.turn = 0;
    this._door = 1; this.doorOpen = .01; SFX.door(); await sleep(700); T.vis = 1;
    this.idleHands();
    await this.walkTo(360, 690, 1.15, 2.6);               // walks in from the back of the room toward the table
    this.hooks.subtitle && this.hooks.subtitle("");
    await this.placeCup(); await this.placeCase(); T.held = null;
    this._door = -1; SFX.door();
    await this.takePen("black"); this.idleHands();
  }
  async reach(h, x, y, ms = 420) { const T = this.T; T[h + "t"] = {x, y}; await sleep(ms); }
  tableLocal(px, py) { const T = this.T; return {x: (px - T.x) / T.s, y: (py - T.y) / T.s}; }
  async placeCup() { const T = this.T, p = this.tableLocal(this.cup.x, this.cup.y - 6); await this.reach("R", p.x, p.y, 520); this.cup.onTable = true; T.held = null; SFX.place(); await this.reach("R", 62, -150, 300); }
  async placeCase() { const T = this.T; T.held = "case"; await this.reach("R", 80, -170, 300); const p = this.tableLocal(this.case_.x, this.case_.y - 6); await this.reach("R", p.x, p.y, 520); this.case_.onTable = true; T.held = null; SFX.place(); await this.reach("R", 62, -150, 300); }
  async takePen(color) { const T = this.T; if (Math.abs(T.x - 330) > 40) await this.walkTo(330, 690, 1.15, 1.1); const p = this.tableLocal(this.case_.x, this.case_.y - 10); await this.reach("R", p.x, p.y, 500); T.penColor = color; T.hasPen = true; SFX.place(); await this.reach("R", 62, -170, 300); this.idleHands(); }
  async changePen(color) { if (color === this.T.penColor) return; this.T.hasPen = false; await this.walkTo(330, 690, 1.15, 1.0); await this.takePen(color); }
  async sip() { const T = this.T; if (!this.cup.onTable) return; await this.walkTo(330, 690, 1.15, 1.0); await this.turn(0, .2); const p = this.tableLocal(this.cup.x, this.cup.y - 22); await this.reach("R", p.x, p.y, 480); this.cup.onTable = false; T.held = "cup"; await this.reach("R", 6, -268, 650); SFX.sip(); await sleep(1100); await this.reach("R", p.x, p.y, 650); this.cup.onTable = true; T.held = null; SFX.place(); await this.reach("R", 62, -150, 260); this.idleHands(); }
  async cough() { const T = this.T; await this.reach("R", 4, -268, 380); T.cough = .9; SFX.cough(); await sleep(1000); this.idleHands(); await sleep(150); }
  async laugh() { this.T.laugh = 1.1; SFX.laugh(); await sleep(1250); }
  async ahem() { SFX.ahem(); await this.reach("R", 4, -262, 300); await sleep(500); this.idleHands(); }
  async goBoard(side = "left") { await this.walkTo(side === "left" ? 330 : 420, 700, 1.15, 1.4); }
  async goCenter() { await this.turn(0); await this.walkTo(640, 700, 1.1, 1.3); this.idleHands(); }
  clearBoard() { this.board = []; }
  async eraseBoard() { this.eraser = 0; const st = performance.now(); SFX.place(); await new Promise(res => { const f = () => { const p = clamp((performance.now() - st) / 800, 0, 1); this.eraser = p; if (p < 1) requestAnimationFrame(f); else res(); }; f(); }); this.board = []; this.eraser = 0; }
  boardLine(text, color = "black", big = false) {
    const y = 215 + this.board.length * 50; const item = {text: String(text), color: PEN[color] || color, y, shown: 0, big};
    this.board.push(item); return item;
  }
  async write(text, color = "black") {
    const T = this.T; if (this.board.length >= 6) await this.eraseBoard();
    if (T.penColor !== color && PEN[color]) await this.changePen(color);
    if (T.turn < .9) { await this.goBoard("left"); await this.turn(1, .5); }
    const item = this.boardLine(text, color);
    await new Promise(res => { this.writing = {item, acc: 0, speed: 13, done: res}; });
    await sleep(120);
  }
  async writeLines(lines, color = "black") { for (const l of lines) { await this.write(l, color); } }
  async faceClass() { await this.turn(0, .45); this.idleHands(); }

  /* ---- speech with lip-sync ---- */
  async say(text, opts = {}) {
    const T = this.T, chunks = splitSpeech(text); T.talking = true; T.shape = .6; this.idleHands();
    for (const chunk of chunks) {
      if (this.cancelled) break;
      this.hooks.subtitle && this.hooks.subtitle(chunk.trim());
      await this._speakOne(chunk);
    }
    T.talking = false; T.pulse = 0; T.mouthTarget = 0;
  }
  _speakOne(text) {
    const T = this.T, p = this.persona || {pitch: 1, rate: 1};
<<<<<<< HEAD
    return new Promise(async resolve => {
      let done = false; const fin = () => { if (!done) { done = true; clearTimeout(guard); resolve(); } };
      const est = Math.max(900, text.length * 78); const guard = setTimeout(fin, est + 8000);
      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, teacher_id: p.id || "", speed: Math.max(0.75, Math.min(1.2, Number(p.rate) || 1.08)), lang: "ar" })
        });
        if (!res.ok) throw 0;
        const blob = await res.blob();
        if (!blob || blob.size < 256) throw 0;
        const url = URL.createObjectURL(blob);
        if (this._curAudio) { try { this._curAudio.pause(); } catch (e) {} }
        const a = new Audio(url);
        this._curAudio = a;
        let wi = 0; const words = String(text).split(/\s+/);
        const timer = setInterval(() => {
          if (done || this.paused) return;
          const w = words[wi % Math.max(1, words.length)] || "ا";
          T.pulse = 1; T.shape = MOUTH[w[0]] !== undefined ? clamp(MOUTH[w[0]] + .25, .25, 1) : .6;
          wi++;
        }, 210);
        const cleanFin = () => { clearInterval(timer); try { URL.revokeObjectURL(url); } catch (e) {} if (this._curAudio === a) this._curAudio = null; fin(); };
        a.onended = cleanFin; a.onerror = cleanFin;
        a.play().catch(cleanFin);
=======
    return new Promise(resolve => {
      let done = false; const fin = () => { if (!done) { done = true; clearTimeout(guard); resolve(); } };
      const est = Math.max(900, text.length * 78); const guard = setTimeout(fin, est + 6000);
      try {
        if (!window.speechSynthesis) throw 0;
        const u = new SpeechSynthesisUtterance(text); u.lang = "ar-EG"; u.pitch = p.pitch; u.rate = p.rate;
        const v = pickVoice(p); if (v) u.voice = v;
        u.onboundary = e => { T.pulse = 1; const ch = text[(e.charIndex || 0) + 1] || text[e.charIndex || 0] || "ا"; T.shape = MOUTH[ch] !== undefined ? clamp(MOUTH[ch] + .25, .25, 1) : .6; };
        u.onend = fin; u.onerror = () => { this._fakeTalk(text).then(fin); };
        speechSynthesis.cancel(); speechSynthesis.speak(u);
        setTimeout(() => { if (!done && !speechSynthesis.speaking && !window.__voltageNativeSpeaking && !this.paused) { this._fakeTalk(text).then(fin); } }, 1800);
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
      } catch (e) { this._fakeTalk(text).then(fin); }
    });
  }
  async _fakeTalk(text) { const T = this.T, words = text.split(/\s+/); for (const w of words) { T.pulse = 1; T.shape = MOUTH[w[0]] !== undefined ? clamp(MOUTH[w[0]] + .25, .25, 1) : .6; await sleep(260 + w.length * 22); } }
<<<<<<< HEAD
  stopSpeech() { this.cancelled = true; if (this._curAudio) { try { this._curAudio.pause(); this._curAudio = null; } catch (e) {} } }
  pause(on) { this.paused = on; if (this._curAudio) { try { on ? this._curAudio.pause() : this._curAudio.play().catch(() => {}); } catch (e) {} } }
=======
  stopSpeech() { this.cancelled = true; try { speechSynthesis.cancel(); } catch (e) {} }
  pause(on) { this.paused = on; try { on ? speechSynthesis.pause() : speechSynthesis.resume(); } catch (e) {} }
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
  resetCancel() { this.cancelled = false; }

  /* ---- drawing ---- */
  draw(t) {
    const g = this.g, c = this.cv; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
    const sc = Math.min(c.width / W, c.height / H), ox = (c.width - W * sc) / 2, oy = (c.height - H * sc) / 2;
    g.setTransform(sc, 0, 0, sc, ox, oy); g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
    this.drawRoom(g, t); this.drawBoard(g, t); this.drawTableBack(g, t); this.drawTeacher(g, t); this.drawTableFront(g, t); g.restore();
  }
  drawRoom(g, t) {
    // ceiling
    let gr = g.createLinearGradient(0, 0, 0, 90); gr.addColorStop(0, "#e9edf3"); gr.addColorStop(1, "#cfd6e0"); g.fillStyle = gr; g.fillRect(0, 0, W, 90);
    for (let i = 0; i < 4; i++) { const x = 140 + i * 300; g.fillStyle = "#fffbe8"; g.fillRect(x, 18, 190, 26); g.fillStyle = "#fff9c433"; g.fillRect(x - 20, 44, 230, 40); }
    g.fillStyle = "#b9c2d0"; g.fillRect(0, 86, W, 8);
    // wall
    gr = g.createLinearGradient(0, 94, 0, 540); gr.addColorStop(0, "#f5ecd7"); gr.addColorStop(1, "#e6d8b8"); g.fillStyle = gr; g.fillRect(0, 94, W, 450);
    g.fillStyle = "#6faf9a"; g.fillRect(0, 440, W, 110); g.fillStyle = "#58957f"; g.fillRect(0, 436, W, 8); // lower wall band
    // window right
    g.fillStyle = "#cfe9ff"; g.fillRect(1090, 130, 150, 190); g.strokeStyle = "#fff"; g.lineWidth = 8; g.strokeRect(1090, 130, 150, 190); g.beginPath(); g.moveTo(1165, 130); g.lineTo(1165, 320); g.moveTo(1090, 225); g.lineTo(1240, 225); g.stroke();
    g.fillStyle = "#ffffffaa"; g.beginPath(); g.arc(1130, 170, 16, 0, 7); g.arc(1150, 168, 22, 0, 7); g.fill();
    // posters
    g.fillStyle = "#ff8a65"; g.fillRect(60, 135, 120, 90); g.fillStyle = "#fff"; g.font = "bold 20px sans-serif"; g.textAlign = "center"; g.fillText("ABC  123", 120, 190);
    g.fillStyle = "#5c6bc0"; g.fillRect(200, 150, 78, 60); g.fillStyle = "#ffeb3b"; g.beginPath(); g.arc(239, 180, 16, 0, 7); g.fill();
    // door (back of room) at left
    const d = this.doorOpen; g.fillStyle = "#5a3d2b"; g.fillRect(36, 300, 120, 245); g.fillStyle = "#101828"; g.fillRect(44, 308, 104, 237 * 1);
    g.fillStyle = "#7a4f33"; g.save(); g.translate(44, 0); g.transform(1 - d * .75, 0, 0, 1, 0, 0); g.fillRect(0, 308, 104, 237); g.fillStyle = "#e0b04c"; g.beginPath(); g.arc(90, 430, 6, 0, 7); g.fill(); g.restore();
    // floor
    gr = g.createLinearGradient(0, 540, 0, H); gr.addColorStop(0, "#b98a5a"); gr.addColorStop(1, "#8d6238"); g.fillStyle = gr; g.fillRect(0, 540, W, H - 540);
    g.strokeStyle = "#00000022"; g.lineWidth = 2; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(i * 130 - 200 + 0, H); g.lineTo(640 + (i - 6) * 70, 540); g.stroke(); }
    g.strokeStyle = "#0000001a"; for (let y = 560; y < H; y += 34) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.fillStyle = "#5b3d22"; g.fillRect(0, 534, W, 10);
  }
  drawBoard(g, t) {
    const x = 330, y = 120, w = 880, h = 340;
    g.fillStyle = "#00000033"; g.fillRect(x + 8, y + 12, w, h);
    gr = g.createLinearGradient(x, y, x, y + h); var gr; gr.addColorStop(0, "#9aa5b4"); gr.addColorStop(1, "#7b8798"); g.fillStyle = gr; g.fillRect(x - 14, y - 14, w + 28, h + 28);
    g.fillStyle = "#ffffff"; g.fillRect(x, y, w, h); g.fillStyle = "#f1f5f9"; g.fillRect(x, y, w, 8);
    g.fillStyle = "#ffffff55"; g.beginPath(); g.moveTo(x + 60, y); g.lineTo(x + 180, y); g.lineTo(x + 60, y + h); g.lineTo(x - 20, y + h); g.fill();
    g.fillStyle = "#8a96a6"; g.fillRect(x - 14, y + h + 14, w + 28, 12); // tray
    ["#111", "#1d4ed8", "#dc2626"].forEach((c, i) => { g.fillStyle = c; g.fillRect(x + 70 + i * 40, y + h + 8, 30, 8); });
    // text
    g.textAlign = "right"; g.direction = "rtl";
    for (const it of this.board) {
      g.font = `bold ${it.big ? 46 : 34}px "Segoe Print","Comic Sans MS","Cairo",cursive,sans-serif`; g.fillStyle = it.color; const s = it.text.slice(0, it.shown); g.fillText(s, x + w - 26, it.y);
      if (it === (this.writing && this.writing.item)) { const m = g.measureText(s).width; this.cursor = {x: x + w - 26 - m, y: it.y}; }
    }
    if (this.eraser > 0) { const ex = x + w - this.eraser * w; g.fillStyle = "#fff"; g.fillRect(ex, y, w - (ex - x), h); g.fillStyle = "#475569"; g.fillRect(ex - 6, y + 40, 40, 70); }
    g.direction = "ltr";
  }
  drawTableBack(g) {
    // table top and legs, behind the teacher? (teacher stands beside/behind table); drawn before teacher
    g.fillStyle = "#00000030"; g.beginPath(); g.ellipse(215, 700, 190, 20, 0, 0, 7); g.fill();
    g.fillStyle = "#7a4f2a"; g.fillRect(70, 585, 18, 112); g.fillRect(342, 585, 18, 112);
    g.fillStyle = "#9b6a3c"; g.fillRect(48, 562, 332, 26); g.fillStyle = "#b98652"; g.fillRect(48, 556, 332, 10); g.fillStyle = "#7e5430"; g.fillRect(60, 588, 308, 12);
  }
  drawTableFront(g, t) {
    const cx = this.cup.x, cy = this.cup.y;
    if (this.cup.onTable) this.drawCup(g, cx, cy + 12, 1, t);
    if (this.case_.onTable) this.drawCase(g, this.case_.x, this.case_.y + 8);
  }
  drawCup(g, x, y, s = 1, t = 0) {
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(-17, -34); g.lineTo(17, -34); g.lineTo(13, 0); g.lineTo(-13, 0); g.fill(); g.fillStyle = "#c0392b"; g.fillRect(-16, -22, 32, 8);
    g.strokeStyle = "#fff"; g.lineWidth = 5; g.beginPath(); g.arc(20, -20, 9, -1.4, 1.4); g.stroke(); g.fillStyle = "#6f4e37"; g.beginPath(); g.ellipse(0, -34, 17, 4, 0, 0, 7); g.fill();
    g.strokeStyle = "#ffffff99"; g.lineWidth = 3; g.lineCap = "round"; for (let i = 0; i < 2; i++) { const o = (this.cup.steam * 1.4 + i) % 3; g.beginPath(); g.moveTo(-6 + i * 12, -40); g.quadraticCurveTo(-12 + i * 12 + Math.sin(o * 3) * 5, -52 - o * 4, -6 + i * 12, -64 - o * 4); g.globalAlpha = 1 - o / 3; g.stroke(); } g.restore();
  }
  drawCase(g, x, y) {
    g.save(); g.translate(x, y); g.fillStyle = "#2563eb"; g.beginPath(); g.roundRect(-36, -18, 72, 24, 8); g.fill(); g.fillStyle = "#1e40af"; g.fillRect(-36, -8, 72, 3); g.fillStyle = "#facc15"; g.fillRect(-5, -10, 10, 8);
    ["#111", "#dc2626", "#16a34a", "#7c3aed"].forEach((c, i) => { g.fillStyle = c; g.save(); g.translate(-22 + i * 13, -18); g.rotate(-.35 + i * .2); g.fillRect(-2, -14, 5, 16); g.restore(); }); g.restore();
  }
  look() { return this._look || LOOKS.m1; }
  setLook(id) { this._look = LOOKS[id] || LOOKS.m1; }
  drawTeacher(g, t) {
    const T = this.T, L = this.look(); if (!T.vis) return;
    const sx = T.x, sy = T.y + T.bounce * (T.s), s = T.s, back = T.turn > .5, F = !!L.female;
    const swing = T.walking ? Math.sin(T.walk) : 0, bob = T.walking ? Math.abs(Math.cos(T.walk)) * 6 : Math.sin(t * 2) * 1.5;
    const bw = L.build || 1;
    g.save(); g.translate(sx, sy); g.scale(s, s);
    g.fillStyle = "#00000040"; g.beginPath(); g.ellipse(0, 4, 70 * bw, 12, 0, 0, 7); g.fill();
    // legs (trousers) — women with a long skirt get the skirt drawn over them
    const leg = (dx, ph) => { g.save(); g.translate(dx * bw, -150); g.rotate(ph * .42); g.fillStyle = F && L.skirt ? L.legs || "#3b2f3a" : L.pants; g.beginPath(); g.roundRect(-17, 0, 34, 138, 12); g.fill(); g.fillStyle = L.shoes || "#2b2118"; g.beginPath(); g.ellipse(back ? 0 : 6, 146, 28, 12, 0, 0, 7); g.fill(); g.restore(); };
    leg(-24, swing); leg(24, -swing);
    if (F && L.skirt) { const sw = swing * 10; g.fillStyle = L.skirt; g.beginPath(); g.moveTo(-58 * bw, -150); g.lineTo(58 * bw, -150); g.lineTo(78 * bw + sw, -34); g.quadraticCurveTo(0, -22, -78 * bw + sw, -34); g.closePath(); g.fill(); g.fillStyle = "#00000022"; g.fillRect(-58 * bw, -150, 116 * bw, 10); }
    g.translate(0, -bob);
    const squash = lerp(1, .8, T.turn) * bw;
    // torso
    g.save(); g.scale(squash, 1);
    const top = back ? dk(L.shirt, .15) : L.shirt, bot = back ? dk(L.shirt2, .15) : L.shirt2;
    let tg = g.createLinearGradient(-60, -250, 60, -150); tg.addColorStop(0, top); tg.addColorStop(1, bot);
    const sh = F ? 54 : 62;
    g.fillStyle = tg; g.beginPath(); g.moveTo(-sh, -246); g.quadraticCurveTo(0, -268, sh, -246); g.lineTo(F ? 50 : 54, -138); g.quadraticCurveTo(0, -128, F ? -50 : -54, -138); g.closePath(); g.fill();
    if (!F) { g.fillStyle = "#2b2f3a"; g.fillRect(-56, -146, 112, 14); g.fillStyle = "#d4af37"; g.fillRect(-9, -145, 18, 12); }
    if (!back) this.drawCollar(g, L);
    g.restore();
    // neck + head
    g.fillStyle = L.skin2; g.fillRect(-14, -276, 28, 30);
    if (!back && L.hairStyle === "hijab") { g.fillStyle = L.hijab; g.beginPath(); g.moveTo(-58, -258); g.quadraticCurveTo(0, -226, 58, -258); g.lineTo(66, -196); g.quadraticCurveTo(0, -176, -66, -196); g.closePath(); g.fill(); }
    this.drawHead(g, 0, -312, T, back, t, L);
    // arms
    const arm = (side) => {
      const shd = {x: side * (F ? 50 : 56) * squash, y: -240}, h = T[side > 0 ? "R" : "L"]; let hx = h.x, hy = h.y;
      if (side > 0 && this.writing && this.cursor) { const lx = (this.cursor.x - T.x) / T.s, ly = (this.cursor.y - 18 - T.y) / T.s + Math.sin(t * 30) * 3; hx = lx; hy = ly; T.Rt = {x: lx, y: ly}; T.R = {x: hx, y: hy}; }
      const l1 = 98, l2 = 96; let dx = hx - shd.x, dy = hy - shd.y; let d = Math.hypot(dx, dy); d = Math.min(d, l1 + l2 - 2); const a = Math.atan2(dy, dx);
      const ca = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), ang = Math.acos(ca), e1 = a + ang, e2 = a - ang;
      const sc1 = Math.sin(e1) + .7 * side * Math.cos(e1), sc2 = Math.sin(e2) + .7 * side * Math.cos(e2), e = sc1 >= sc2 ? e1 : e2;
      const ex = shd.x + l1 * Math.cos(e), ey = shd.y + l1 * Math.sin(e), px = shd.x + d * Math.cos(a), py = shd.y + d * Math.sin(a);
      g.lineCap = "round"; g.strokeStyle = back ? dk(L.sleeve || L.shirt, .15) : (L.sleeve || L.shirt); g.lineWidth = F ? 26 : 30; g.beginPath(); g.moveTo(shd.x, shd.y); g.lineTo(ex, ey); g.stroke();
      g.strokeStyle = back ? dk(L.sleeve2 || L.shirt2, .15) : (L.sleeve2 || L.shirt2); g.lineWidth = F ? 23 : 26; g.beginPath(); g.moveTo(ex, ey); g.lineTo(px, py); g.stroke();
      g.fillStyle = L.skin2; g.beginPath(); g.arc(px, py, F ? 12 : 14, 0, 7); g.fill();
      if (side > 0) { if (T.held === "cup") this.drawCup(g, px + 4, py + 26, .9, t); if (T.hasPen && !T.held) { g.save(); g.translate(px, py); g.rotate(-.7); g.fillStyle = "#e5e7eb"; g.fillRect(-3, -2, 7, 30); g.fillStyle = PEN[T.penColor]; g.fillRect(-3, 26, 7, 9); g.restore(); } if (T.held === "case") this.drawCase(g, px, py + 18); }
    };
    arm(-1); arm(1);
    g.restore();
  }
  drawCollar(g, L) {
    const c = L.collar || "tie";
    if (c === "tie") {
      g.fillStyle = "#fff"; g.beginPath(); g.moveTo(-14, -256); g.lineTo(0, -234); g.lineTo(14, -256); g.lineTo(8, -258); g.lineTo(0, -246); g.lineTo(-8, -258); g.fill();
      g.fillStyle = L.tie || "#b91c1c"; g.beginPath(); g.moveTo(-6, -242); g.lineTo(6, -242); g.lineTo(9, -150); g.lineTo(0, -140); g.lineTo(-9, -150); g.closePath(); g.fill();
      g.fillStyle = "#e5e7eb"; g.fillRect(-35, -200, 20, 22); g.fillStyle = "#2563eb"; g.fillRect(-33, -214, 3, 18);
    } else if (c === "polo") {
      g.fillStyle = dk(L.shirt2, .25); g.beginPath(); g.moveTo(-22, -262); g.lineTo(-4, -240); g.lineTo(-18, -234); g.lineTo(-30, -252); g.fill(); g.beginPath(); g.moveTo(22, -262); g.lineTo(4, -240); g.lineTo(18, -234); g.lineTo(30, -252); g.fill();
      g.fillStyle = "#fff"; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, -236 + i * 18, 3, 0, 7); g.fill(); }
    } else if (c === "tee") {
      g.fillStyle = "#00000030"; g.beginPath(); g.ellipse(0, -258, 20, 10, 0, 0, Math.PI); g.fill();
      g.fillStyle = "#ffffffcc"; g.fillRect(-46, -214, 92, 12); g.fillStyle = "#fbbf24"; g.fillRect(-46, -196, 92, 6);
    } else if (c === "jacket") {
      g.fillStyle = "#f3f4f6"; g.beginPath(); g.moveTo(-18, -258); g.lineTo(0, -222); g.lineTo(18, -258); g.lineTo(10, -262); g.lineTo(0, -250); g.lineTo(-10, -262); g.fill();
      g.fillStyle = dk(L.shirt, .3); g.beginPath(); g.moveTo(-18, -258); g.lineTo(-4, -150); g.lineTo(-30, -146); g.lineTo(-48, -240); g.closePath(); g.fill(); g.beginPath(); g.moveTo(18, -258); g.lineTo(4, -150); g.lineTo(30, -146); g.lineTo(48, -240); g.closePath(); g.fill();
      g.fillStyle = "#d4af37"; g.beginPath(); g.arc(0, -190, 3.5, 0, 7); g.arc(0, -168, 3.5, 0, 7); g.fill();
    } else if (c === "blouse") {
      g.fillStyle = "#00000024"; g.beginPath(); g.ellipse(0, -258, 22, 12, 0, 0, Math.PI); g.fill();
      g.fillStyle = L.accent || "#fbbf24"; g.beginPath(); g.arc(0, -236, 6, 0, 7); g.fill(); g.strokeStyle = L.accent || "#fbbf24"; g.lineWidth = 2; g.beginPath(); g.moveTo(-14, -258); g.quadraticCurveTo(0, -222, 14, -258); g.stroke();
    } else if (c === "cardigan") {
      g.fillStyle = "#ffffffd8"; g.beginPath(); g.moveTo(-16, -260); g.lineTo(0, -226); g.lineTo(16, -260); g.lineTo(0, -246); g.fill();
      g.strokeStyle = dk(L.shirt, .3); g.lineWidth = 4; g.beginPath(); g.moveTo(-14, -258); g.lineTo(-6, -140); g.moveTo(14, -258); g.lineTo(6, -140); g.stroke();
      g.fillStyle = dk(L.shirt, .3); for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, -214 + i * 24, 3.2, 0, 7); g.fill(); }
    }
  }
  drawHead(g, x, y, T, back, t, L) {
    L = L || this.look(); const F = !!L.female, hs = L.hairStyle;
    g.save(); g.translate(x, y); g.rotate(T.tilt + (T.talking ? Math.sin(t * 3) * .02 : 0));
    // hair/scarf behind the head
    if (hs === "long") { g.fillStyle = L.hair; g.beginPath(); g.moveTo(-54, -20); g.quadraticCurveTo(-66, 60, -48, 96); g.lineTo(48, 96); g.quadraticCurveTo(66, 60, 54, -20); g.quadraticCurveTo(0, -80, -54, -20); g.fill(); }
    if (hs === "ponytail") { g.fillStyle = L.hair; g.beginPath(); g.moveTo(40, -30); g.quadraticCurveTo(96, -20, 78, 56); g.quadraticCurveTo(64, 20, 38, 8); g.fill(); g.fillStyle = L.accent || "#f43f5e"; g.beginPath(); g.arc(44, -24, 6, 0, 7); g.fill(); }
    if (hs === "hijab") { g.fillStyle = L.hijab; g.beginPath(); g.ellipse(0, 6, 60, 74, 0, 0, 7); g.fill(); g.fillStyle = dk(L.hijab, .12); g.beginPath(); g.ellipse(0, 6, 60, 74, 0, 0, 7); g.globalAlpha = .25; g.fill(); g.globalAlpha = 1; }
    // ears
    if (hs !== "hijab") { g.fillStyle = L.skin2; g.beginPath(); g.ellipse(-50, 6, 9, 14, 0, 0, 7); g.ellipse(50, 6, 9, 14, 0, 0, 7); g.fill(); }
    // face
    let fg = g.createRadialGradient(-12, -14, 8, 0, 0, 66); fg.addColorStop(0, L.skin); fg.addColorStop(1, L.skin2); g.fillStyle = fg; g.beginPath(); g.ellipse(0, 4, F ? 46 : 48, F ? 58 : 60, 0, 0, 7); g.fill();
    if (back) { g.fillStyle = hs === "hijab" ? L.hijab : (hs === "bald" ? L.skin : L.hair); g.beginPath(); g.ellipse(0, 2, 49, 61, 0, 0, 7); g.fill(); if (hs === "bald") { g.fillStyle = L.hair; g.fillRect(-49, 0, 10, 18); g.fillRect(39, 0, 10, 18); } g.restore(); return; }
    // hair front
    g.fillStyle = L.hair;
    if (hs === "short" || hs === "white") { g.beginPath(); g.moveTo(-50, -10); g.quadraticCurveTo(-56, -66, 0, -66); g.quadraticCurveTo(56, -66, 50, -10); g.quadraticCurveTo(40, -42, 4, -42); g.quadraticCurveTo(-34, -40, -50, -10); g.fill(); }
    else if (hs === "spiky") { g.beginPath(); g.moveTo(-50, -8); for (let i = 0; i < 7; i++) { const px = -50 + i * 16.7; g.lineTo(px + 4, -60 - (i % 2) * 18); g.lineTo(px + 12, -38); } g.lineTo(50, -8); g.quadraticCurveTo(40, -40, 0, -40); g.quadraticCurveTo(-40, -40, -50, -8); g.fill(); }
    else if (hs === "bald") { g.fillRect(-52, -4, 8, 20); g.fillRect(44, -4, 8, 20); g.fillStyle = "#ffffff30"; g.beginPath(); g.ellipse(-12, -40, 18, 8, -.4, 0, 7); g.fill(); }
    else if (hs === "long") { g.beginPath(); g.moveTo(-50, 8); g.quadraticCurveTo(-58, -68, 0, -66); g.quadraticCurveTo(58, -68, 50, 8); g.quadraticCurveTo(46, -34, 8, -38); g.quadraticCurveTo(-30, -36, -50, 8); g.fill(); }
    else if (hs === "ponytail") { g.beginPath(); g.moveTo(-50, -4); g.quadraticCurveTo(-56, -66, 0, -66); g.quadraticCurveTo(56, -66, 50, -4); g.quadraticCurveTo(30, -36, -6, -34); g.quadraticCurveTo(-34, -32, -50, -4); g.fill(); }
    else if (hs === "hijab") { g.fillStyle = L.hijab; g.beginPath(); g.moveTo(-56, 8); g.quadraticCurveTo(-60, -70, 0, -70); g.quadraticCurveTo(60, -70, 56, 8); g.quadraticCurveTo(48, -34, 0, -36); g.quadraticCurveTo(-48, -34, -56, 8); g.fill(); g.strokeStyle = dk(L.hijab, .2); g.lineWidth = 3; g.beginPath(); g.moveTo(-48, -10); g.quadraticCurveTo(0, -50, 48, -10); g.stroke(); }
    // brows
    const br = T.brow * -9; g.strokeStyle = hs === "white" ? "#9ca3af" : (hs === "hijab" ? "#3b2a1e" : L.hair); g.lineWidth = F ? 4 : 5; g.lineCap = "round"; g.beginPath(); g.moveTo(-34, -20 + br); g.quadraticCurveTo(-22, -28 + br, -10, -20 + br); g.moveTo(10, -20 + br); g.quadraticCurveTo(22, -28 + br, 34, -20 + br); g.stroke();
    // eyes
    const bl = T.blink > 0 || T.laugh > 0;
    for (const ex of [-22, 22]) {
      if (bl) { g.strokeStyle = "#2b1d14"; g.lineWidth = 4; g.beginPath(); g.arc(ex, -6, 9, T.laugh > 0 ? Math.PI * 1.1 : 0.1, T.laugh > 0 ? Math.PI * 1.9 : Math.PI - .1, false); g.stroke(); }
      else { g.fillStyle = "#fff"; g.beginPath(); g.ellipse(ex, -6, 11, F ? 10 : 9, 0, 0, 7); g.fill(); g.fillStyle = L.eyes || "#3b2314"; g.beginPath(); g.arc(ex + Math.sin(t * .8) * 2, -5, 5.5, 0, 7); g.fill(); g.fillStyle = "#000"; g.beginPath(); g.arc(ex + Math.sin(t * .8) * 2, -5, 2.6, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(ex + 2, -8, 1.8, 0, 7); g.fill();
        if (F) { g.strokeStyle = "#1f1a17"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(ex - 11, -8); g.lineTo(ex - 15, -13); g.moveTo(ex + 11, -8); g.lineTo(ex + 15, -13); g.stroke(); } }
    }
    // glasses
    if (L.glasses) { g.strokeStyle = L.glasses; g.lineWidth = 4; g.beginPath(); g.roundRect(-36, -19, 28, 25, F ? 12 : 9); g.roundRect(8, -19, 28, 25, F ? 12 : 9); g.moveTo(-8, -8); g.lineTo(8, -8); g.stroke(); g.fillStyle = "#cfe8ff33"; g.fillRect(-35, -18, 26, 23); g.fillRect(9, -18, 26, 23); }
    // nose
    g.strokeStyle = dk(L.skin2, .12); g.lineWidth = 3; g.beginPath(); g.moveTo(-3, 4); g.quadraticCurveTo(-9, 18, 0, 20); g.quadraticCurveTo(6, 20, 4, 15); g.stroke();
    // cheeks
    g.fillStyle = F ? "#f4727f55" : "#e8896b44"; g.beginPath(); g.ellipse(-30, 22, 11, 7, 0, 0, 7); g.ellipse(30, 22, 11, 7, 0, 0, 7); g.fill();
    // beard (behind mouth)
    if (L.beard) { g.fillStyle = L.beard; g.beginPath(); g.moveTo(-47, 8); g.quadraticCurveTo(-44, 62, 0, 70); g.quadraticCurveTo(44, 62, 47, 8); g.quadraticCurveTo(36, 40, 22, 38); g.quadraticCurveTo(0, 46, -22, 38); g.quadraticCurveTo(-36, 40, -47, 8); g.fill(); }
    // mouth
    const m = T.mouth, my = 34;
    if (m < .08) { g.strokeStyle = F ? "#c2455a" : "#7a2f2f"; g.lineWidth = F ? 5 : 4; g.beginPath(); g.moveTo(-14, my); g.quadraticCurveTo(0, my + 5 + T.smile * 9, 14, my); g.stroke(); }
    else { g.fillStyle = "#5a1515"; g.beginPath(); g.ellipse(0, my + 4, 10 + m * 7, 3 + m * 13, 0, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.ellipse(0, my - 1, 9 + m * 5, 3, 0, Math.PI, 0); g.fill(); g.fillStyle = "#d9606b"; g.beginPath(); g.ellipse(0, my + 4 + m * 9, 6 + m * 3, 3 + m * 3, 0, 0, 7); g.fill(); if (F) { g.strokeStyle = "#c2455a"; g.lineWidth = 3; g.beginPath(); g.ellipse(0, my + 4, 11 + m * 7, 4 + m * 13, 0, 0, 7); g.stroke(); } }
    // mustache
    if (L.mustache) { g.fillStyle = L.mustache; g.beginPath(); g.moveTo(0, 24); g.quadraticCurveTo(-22, 20, -26, 33); g.quadraticCurveTo(-12, 28, 0, 29); g.quadraticCurveTo(12, 28, 26, 33); g.quadraticCurveTo(22, 20, 0, 24); g.fill(); }
    g.restore();
  }
  static preview(cv, id) {
    const L = LOOKS[id] || LOOKS.m1, g = cv.getContext("2d"), w = cv.width, h = cv.height;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
    const stub = Object.create(Classroom.prototype); stub._look = L;
    stub.T = {x: 0, y: 0, s: 1, turn: 0, vis: 1, walk: 0, walking: false, mouth: .12, talking: false, blink: 0, brow: 0, smile: .8, laugh: 0, tilt: 0, bounce: 0, R: {x: 70, y: -190}, L: {x: -62, y: -150}, Rt: {x: 0, y: 0}, Lt: {x: 0, y: 0}, held: null, penColor: "black", hasPen: false};
    stub.writing = null; stub.cursor = null; stub.cup = {onTable: false, steam: 0}; stub.case_ = {onTable: false};
    const sc = h / 300; g.save(); g.translate(w / 2, h + 100 * sc); g.scale(sc, sc); stub.drawTeacher(g, 1.2); g.restore();
  }
}
const dk = (hex, a) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.round(v * (1 - a))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
const LOOKS = {
  m1: {skin: "#f2c394", skin2: "#d9a373", hair: "#17120f", hairStyle: "short", glasses: "#1f2937", mustache: "#17120f", shirt: "#7bb3ea", shirt2: "#5f9bd6", tie: "#b91c1c", pants: "#37404f", collar: "tie", build: 1},
  m2: {skin: "#e0a878", skin2: "#c58b5c", hair: "#2a1d14", hairStyle: "bald", beard: "#2a1d14", mustache: "#2a1d14", shirt: "#e8923a", shirt2: "#c9701f", pants: "#4a3b2f", collar: "polo", build: 1.18},
  m3: {skin: "#f5cfa6", skin2: "#dcae82", hair: "#3b2314", hairStyle: "spiky", shirt: "#34c38f", shirt2: "#1f9d6f", pants: "#1f2a44", shoes: "#f3f4f6", collar: "tee", build: .95},
  m4: {skin: "#e6b98f", skin2: "#cc9b6c", hair: "#e5e7eb", hairStyle: "white", glasses: "#6b4a2b", mustache: "#e5e7eb", shirt: "#7a5a3c", shirt2: "#5e432b", pants: "#2e2a26", collar: "jacket", build: 1.08},
  f1: {skin: "#f3c9a0", skin2: "#dba980", hair: "#3b2314", hairStyle: "hijab", hijab: "#7c3aed", female: true, glasses: "#be185d", shirt: "#f472b6", shirt2: "#db2777", skirt: "#4c1d95", collar: "blouse", accent: "#fde68a", build: .94},
  f2: {skin: "#f6d3b0", skin2: "#e0b18a", hair: "#1c1410", hairStyle: "long", female: true, shirt: "#facc15", shirt2: "#eab308", pants: "#334155", collar: "blouse", accent: "#fff", build: .92},
  f3: {skin: "#e8b995", skin2: "#cf9a74", hair: "#3b2314", hairStyle: "hijab", hijab: "#0d9488", female: true, shirt: "#5eead4", shirt2: "#2dd4bf", skirt: "#134e4a", collar: "cardigan", build: 1.04},
  f4: {skin: "#f7d6b6", skin2: "#e2b38e", hair: "#7c3f1d", hairStyle: "ponytail", female: true, accent: "#f43f5e", shirt: "#fb923c", shirt2: "#ea580c", pants: "#1e293b", collar: "blouse", build: .93}
};
window.Classroom = Classroom; window.LOOKS = LOOKS; window.SFX = SFX; window.ac = ac; window.PENCOLORS = Object.keys(PEN);
})();
