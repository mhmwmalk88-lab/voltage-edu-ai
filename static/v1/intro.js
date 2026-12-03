/* VOLTAGE EDU AI 1.0 — cinematic intro */
(() => {
V.playIntro = () => new Promise(resolve => {
  const root = V.$("#intro"), cv = V.$("#introCv"), skip = V.$("#introSkip"); const g = cv.getContext("2d");
  let W = 0, H = 0, dpr = Math.min(2, window.devicePixelRatio || 1);
  const size = () => { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); }; size(); addEventListener("resize", size);
  const logo = new Image(); logo.src = "/static/v1/logo-mark.png";
  const tinted = {};
  const tint = (c) => { // pre-tinted copies for chromatic aberration
    if (tinted[c]) return tinted[c]; const o = document.createElement("canvas"); o.width = logo.naturalWidth || 512; o.height = logo.naturalHeight || 512; const x = o.getContext("2d");
    x.drawImage(logo, 0, 0, o.width, o.height); x.globalCompositeOperation = "source-in"; x.fillStyle = c; x.fillRect(0, 0, o.width, o.height); return (tinted[c] = o);
  };
  /* ---- sound (synth) ---- */
  let ac = null, master = null;
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = .55; master.connect(ac.destination); const resume = () => { if (ac && ac.state === "suspended") ac.resume(); }; resume(); addEventListener("pointerdown", resume, {once: true}); } catch (e) { ac = null; }
  const noise = (dur, f0, f1, gain, q = .8, type = "bandpass", when = 0) => { if (!ac) return; const t = ac.currentTime + when, n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    const s = ac.createBufferSource(); s.buffer = b; const f = ac.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur); const gn = ac.createGain(); gn.gain.value = gain; s.connect(f); f.connect(gn); gn.connect(master); s.start(t); };
  const tone = (f0, f1, dur, gain, type = "sine", when = 0) => { if (!ac) return; const t = ac.currentTime + when, o = ac.createOscillator(), gn = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); gn.gain.setValueAtTime(.0001, t); gn.gain.exponentialRampToValueAtTime(gain, t + Math.min(.25, dur / 3)); gn.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(gn); gn.connect(master); o.start(t); o.stop(t + dur + .05); };
  const sound = {
    drone() { tone(38, 52, 2.8, .5, "sine"); tone(76, 104, 2.8, .12, "triangle"); },
    crackle(w) { noise(.08, 3500, 900, .5, 1.5, "bandpass", w); noise(.18, 1800, 300, .25, .6, "bandpass", w + .03); },
    boom() { tone(110, 32, 1.4, .95, "sine"); noise(.9, 1200, 60, .6, .5, "lowpass"); },
    shimmer() { tone(520, 2100, 1.6, .06, "sine"); tone(780, 3100, 1.6, .04, "sine", .08); },
    tick() { tone(1900, 1500, .04, .03, "square"); }
  };

  /* ---- bolts ---- */
  const bolts = [];
  const mk = (x0, y0, x1, y1, disp, depth) => { if (depth === 0) return [[x0, y0], [x1, y1]]; const mx = (x0 + x1) / 2 + (Math.random() - .5) * disp, my = (y0 + y1) / 2 + (Math.random() - .5) * disp; return mk(x0, y0, mx, my, disp / 2, depth - 1).concat(mk(mx, my, x1, y1, disp / 2, depth - 1).slice(1)); };
  const spawn = (t) => {
    const cx = W / 2, cy = H * .46, side = Math.random(); let sx, sy;
    if (side < .4) { sx = Math.random() * W; sy = -20; } else if (side < .7) { sx = -20; sy = Math.random() * H * .8; } else { sx = W + 20; sy = Math.random() * H * .8; }
    const tx = cx + (Math.random() - .5) * W * .16, ty = cy + (Math.random() - .5) * H * .12, pts = mk(sx, sy, tx, ty, Math.hypot(tx - sx, ty - sy) * .45, 6);
    bolts.push({pts, born: t, life: .16 + Math.random() * .12, w: 1.2 + Math.random() * 2.2});
    if (Math.random() < .6) { const i = Math.floor(pts.length * (.3 + Math.random() * .4)), [bx, by] = pts[i]; const ex = bx + (Math.random() - .5) * W * .5, ey = by + Math.random() * H * .3; bolts.push({pts: mk(bx, by, ex, ey, Math.hypot(ex - bx, ey - by) * .4, 5), born: t, life: .12 + Math.random() * .1, w: .8 + Math.random()}); }
    sound.crackle(0);
  };
  const drawBolt = (b, a) => { g.lineJoin = "round"; g.lineCap = "round"; const path = () => { g.beginPath(); b.pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); };
    g.globalCompositeOperation = "lighter";
    g.strokeStyle = `rgba(255,255,255,${.10 * a})`; g.lineWidth = b.w * 9; path(); g.stroke();
    g.strokeStyle = `rgba(255,255,255,${.28 * a})`; g.lineWidth = b.w * 4; path(); g.stroke();
    g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = b.w; path(); g.stroke(); g.globalCompositeOperation = "source-over"; };

  /* ---- timeline ---- */
  const T_FLASH = 2.7, T_END = 7.2; let t0 = performance.now(), done = false, nextBolt = .35, flashed = false, drone = false, shimmered = false, grainSeed = 0; let lastTick = 0;
  const title = "VOLTAGE EDU AI", sub = V.L("تعلّم بلا حدود", "LEARN WITHOUT LIMITS");
  const ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
  const finish = () => { if (done) return; done = true; try { if (ac) { master.gain.setTargetAtTime(0, ac.currentTime, .15); setTimeout(() => ac.close(), 600); } } catch (e) {} root.style.transition = "opacity .5s"; root.style.opacity = 0; setTimeout(() => { root.remove(); removeEventListener("resize", size); resolve(); }, 520); };
  skip.onclick = finish; V.updateBar();

  function frame(now) {
    if (done) return; const t = (now - t0) / 1000; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H * .46, L = Math.min(W * .62, H * .42);
    // sound cues
    if (!drone && t > .2) { drone = true; sound.drone(); }
    // camera shake ramps up until the flash
    const shake = t < T_FLASH ? Math.min(1, t / T_FLASH) * 4 : Math.max(0, 1 - (t - T_FLASH) * 2) * 8;
    g.save(); g.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
    // ambient vignette glow behind the logo as tension builds
    if (t < T_FLASH + 4) { const k = t < T_FLASH ? t / T_FLASH : 1; const r = Math.max(W, H) * (.25 + .4 * k); const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, `rgba(255,255,255,${.05 + .12 * k})`); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    // expanding rings
    if (t > .6 && t < T_FLASH) { for (let i = 0; i < 3; i++) { const p = ((t * .5 + i / 3) % 1); g.strokeStyle = `rgba(255,255,255,${.18 * (1 - p)})`; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, p * Math.max(W, H) * .6, 0, 7); g.stroke(); } }
    // bolts
    if (t < T_FLASH) { while (t > nextBolt) { spawn(t); nextBolt += Math.max(.07, .5 - t * .17) * (.5 + Math.random()); } }
    for (let i = bolts.length - 1; i >= 0; i--) { const b = bolts[i], a = 1 - (t - b.born) / b.life; if (a <= 0) { bolts.splice(i, 1); continue; } drawBolt(b, Math.min(1, a * (Math.random() < .25 ? .4 : 1))); }
    // logo
    if (t >= T_FLASH - .02 && logo.complete) {
      const p = ease((t - T_FLASH) / 1.2), sc = 1.22 - .22 * p, a = Math.min(1, p * 1.4), w = L * sc, h = L * sc; const x = cx - w / 2, y = cy - h / 2;
      const split = Math.max(0, 1 - (t - T_FLASH) / 0.9) * 14;
      g.globalAlpha = a; g.globalCompositeOperation = "lighter";
      if (split > .5) { g.drawImage(tint("#ff2a2a"), x - split, y, w, h); g.drawImage(tint("#2aa8ff"), x + split, y, w, h); g.globalAlpha = a * .8; }
      g.drawImage(logo, x, y, w, h); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
      // light sweep clipped to the logo
      const sp = (t - T_FLASH - .9) / 1.1;
      if (sp > 0 && sp < 1) { const off = document.createElement("canvas"); off.width = Math.ceil(w); off.height = Math.ceil(h); const o = off.getContext("2d"); o.drawImage(logo, 0, 0, w, h); o.globalCompositeOperation = "source-in"; const px = -w * .4 + sp * w * 1.8; const lg = o.createLinearGradient(px - 60, 0, px + 60, h * .4); lg.addColorStop(0, "rgba(255,255,255,0)"); lg.addColorStop(.5, "rgba(255,255,255,1)"); lg.addColorStop(1, "rgba(255,255,255,0)"); o.fillStyle = lg; o.fillRect(0, 0, w, h); g.globalCompositeOperation = "lighter"; g.drawImage(off, x, y); g.globalCompositeOperation = "source-over"; }
    }
    // title letter-by-letter
    const tt = t - (T_FLASH + 1.1);
    if (tt > 0) {
      const chars = Math.min(title.length, Math.floor(tt * 14)); let fs = Math.min(W * .075, 40); const setF = () => { g.font = `800 ${fs}px system-ui,-apple-system,Segoe UI,Roboto,sans-serif`; };
      g.textBaseline = "middle"; g.textAlign = "left"; setF(); let spacing = fs * .42, total = 0; for (const ch of title) total += g.measureText(ch).width + spacing; total -= spacing;
      if (total > W * .84) { fs *= (W * .84) / total; setF(); spacing = fs * .42; total = 0; for (const ch of title) total += g.measureText(ch).width + spacing; total -= spacing; } let x = cx - total / 2; const y = cy + L / 2 + fs * 1.5;
      for (let i = 0; i < title.length; i++) { const ch = title[i], w = g.measureText(ch).width; if (i < chars) { const age = Math.min(1, (tt * 14 - i) / 3); g.fillStyle = `rgba(255,255,255,${age})`; g.fillText(ch, x, y + (1 - age) * 8); if (i === chars - 1 && t - lastTick > .05) { lastTick = t; sound.tick(); } } x += w + spacing; }
      // rule
      const rp = ease((tt - .9) / .8); g.strokeStyle = "#fff"; g.lineWidth = 1; g.beginPath(); g.moveTo(cx - total / 2 * rp, y + fs * .85); g.lineTo(cx + total / 2 * rp, y + fs * .85); g.stroke();
      const sp2 = ease((tt - 1.3) / .8); if (sp2 > 0) { g.globalAlpha = sp2; g.textAlign = "center"; g.font = `500 ${Math.max(13, fs * .42)}px system-ui,"Noto Sans Arabic",sans-serif`; g.fillStyle = "#bdbdbd"; g.fillText(sub, cx, y + fs * 1.7); g.font = `700 ${Math.max(11, fs * .3)}px system-ui,sans-serif`; g.fillStyle = "#fff"; g.fillText("1.0", cx, y + fs * 2.6); g.globalAlpha = 1; }
    }
    g.restore();
    // flash
    if (t >= T_FLASH && t < T_FLASH + .7) { if (!flashed) { flashed = true; sound.boom(); bolts.length = 0; } g.fillStyle = `rgba(255,255,255,${Math.pow(1 - (t - T_FLASH) / .7, 2)})`; g.fillRect(0, 0, W, H); }
    if (t > T_FLASH + .9 && !shimmered) { shimmered = true; sound.shimmer(); }
    // cinematic letterbox bars + film grain
    const bar = Math.min(1, t / .9) * H * .085; g.fillStyle = "#000"; g.fillRect(0, 0, W, bar); g.fillRect(0, H - bar, W, bar);
    g.globalAlpha = .05; for (let i = 0; i < 160; i++) { g.fillStyle = Math.random() < .5 ? "#fff" : "#888"; g.fillRect(Math.random() * W, Math.random() * H, 1.4, 1.4); } g.globalAlpha = 1;
    // fade-out
    if (t > T_END - .8) { g.fillStyle = `rgba(0,0,0,${Math.min(1, (t - (T_END - .8)) / .8)})`; g.fillRect(0, 0, W, H); }
    if (t >= T_END) return finish();
    requestAnimationFrame(frame);
  }
  const start = () => requestAnimationFrame(frame);
  if (logo.complete) start(); else { logo.onload = start; logo.onerror = start; }
});
})();
