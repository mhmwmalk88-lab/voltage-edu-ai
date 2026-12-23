/* VOLTAGE EDU AI v4.0 — First-Person POV Scientific Games (Offline Pure Canvas + Audio) */
(function(){
  const V = window.V;
  const h = V.h || ((t, p, ...c) => {
    const e = document.createElement(t);
    if (p) for (const k in p) {
      if (k === "style" && typeof p[k] === "object") Object.assign(e.style, p[k]);
      else if (k.startsWith("on") && typeof p[k] === "function") e.addEventListener(k.slice(2), p[k]);
      else if (p[k] !== false && p[k] != null) e.setAttribute(k, p[k] === true ? "" : p[k]);
    }
    c.flat().forEach(x => { if (x != null && x !== false) e.append(x.nodeType ? x : document.createTextNode(String(x))); });
    return e;
  });

  function playTone(freq, dur = 0.14, type = "sine", vol = 0.08){
    try {
      const ctx = playTone._ctx || (playTone._ctx = new (window.AudioContext || window.webkitAudioContext)());
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + dur);
    } catch(_){}
  }

  function okSfx(){ playTone(523, 0.1, "triangle"); setTimeout(()=>playTone(659, 0.12, "triangle"), 90); setTimeout(()=>playTone(784, 0.18, "triangle"), 180); }
  function badSfx(){ playTone(210, 0.18, "sawtooth", 0.07); setTimeout(()=>playTone(150, 0.24, "sawtooth", 0.07), 120); }

  function awardXP(n, label){
    try { if (typeof V.addXP === "function") V.addXP(n, label); } catch(_){}
  }

  function speakShort(txt){
    try {
<<<<<<< HEAD
      if (V.voice && V.voice.speak) V.voice.speak(txt, { rate: 1.08 });
=======
      if (V.voice && V.voice.say) V.voice.say(txt, { rate: 1.02 });
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
    } catch(_){}
  }

  function fullscreenToggle(el){
    if (!document.fullscreenElement) el.requestFullscreen?.().catch(()=>{});
    else document.exitFullscreen?.().catch(()=>{});
  }

  /* ═══════════════════════════════════════════════════
     1) POV SPACE PILOT — 3D Warp Gate Physics Game
  ═══════════════════════════════════════════════════ */
  const SPACE_QS = [
    { q: "أي كوكب يُلقب بالكوكب الأحمر؟", opts: ["المريخ", "الزهرة", "عطارد"], a: 0, tip: "لأن تربته غنية بأكسيد الحديد." },
    { q: "سرعة الضوء في الفراغ تساوي تقريباً:", opts: ["300 ألف كم/ث", "30 ألف كم/ث", "3 آلاف كم/ث"], a: 0, tip: "حوالي 3×10^8 م/ث." },
    { q: "القوة التي تُبقي الكواكب في مداراتها:", opts: ["الجاذبية", "الاحتكاك", "الكهرباء الساكنة"], a: 0, tip: "اكتشف قانونها نيوتن." },
    { q: "أقرب كوكب للشمس هو:", opts: ["زحل", "عطارد", "نبتون"], a: 1, tip: "يكمل دورته في 88 يوماً." },
    { q: "وحدة قياس القوة هي:", opts: ["الجول", "النيوتن", "الواط"], a: 1, tip: "القوة = الكتلة × العجلة." },
    { q: "أكبر كواكب المجموعة الشمسية:", opts: ["الأرض", "أورانوس", "المشتري"], a: 2, tip: "كوكب غازي عملاق." },
    { q: "الصوت لا ينتقل في:", opts: ["الماء", "الفراغ", "الحديد"], a: 1, tip: "لأنه موجة ميكانيكية تحتاج وسطاً." },
    { q: "السنة الضوئية وحدة قياس:", opts: ["الزمن", "المسافة", "السرعة"], a: 1, tip: "المسافة التي يقطعها الضوء في سنة." },
    { q: "تسارع الجاذبية الأرضية تقريباً:", opts: ["9.8 م/ث²", "3.2 م/ث²", "25 م/ث²"], a: 0, tip: "غالباً يُقرب إلى 10 م/ث²." },
    { q: "إذا زادت الكتلة للضعف مع ثبات القوة، العجلة:", opts: ["تتضاعف", "تقل للنصف", "لا تتغير"], a: 1, tip: "طبقاً لقانون نيوتن الثاني a = F/m." }
  ];

  function openSpacePilot(){
    let raf = 0, running = true, lane = 1, score = 0, lives = 3, qIdx = 0, gateZ = 0, speed = 0.008;
    let feedback = "", fbColor = "#4df0ff", fbTimer = 0, shake = 0;
    const stars = Array.from({length: 140}, () => ({
      x: (Math.random() - 0.5) * 2.4,
      y: (Math.random() - 0.5) * 2.0,
      z: Math.random()
    }));
    const qs = SPACE_QS.slice().sort(() => Math.random() - 0.5);

    const hudQ = h("div", { class: "fp-qbox" }, qs[0].q);
    const hudScore = h("span", { class: "fp-pill" }, "⭐ 0");
    const hudLives = h("span", { class: "fp-pill" }, "❤️❤️❤️");
    const cvs = h("canvas", { class: "fp-canvas" });
    const wrap = h("div", { class: "fp-wrap fp-space" },
      h("div", { class: "fp-top" },
        h("button", { class: "fp-btn", onclick: cleanupBack }, "← رجوع"),
        h("div", { class: "fp-stats" }, hudScore, hudLives),
        h("button", { class: "fp-btn", onclick: () => fullscreenToggle(wrap) }, "⛶ تكبير")
      ),
      hudQ,
      cvs,
      h("div", { class: "fp-controls" },
        h("button", { class: "fp-pad", onclick: () => moveLane(-1) }, "◀ يسار"),
        h("button", { class: "fp-pad fp-mid", onclick: () => { gateZ = Math.max(gateZ, 0.92); } }, "⚡ انطلاق"),
        h("button", { class: "fp-pad", onclick: () => moveLane(1) }, "يمين ▶")
      )
    );

    function moveLane(d){
      lane = Math.max(0, Math.min(2, lane + d));
      playTone(360 + lane * 90, 0.06, "sine", 0.05);
    }

    function onKey(e){
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") moveLane(-1);
      else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") moveLane(1);
      else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W" || e.key === " ") gateZ = Math.max(gateZ, 0.92);
    }
    window.addEventListener("keydown", onKey);

    function cleanupBack(){
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
      if (V.mods && V.mods.games && V.mods.games.open) V.mods.games.open();
      else V.home?.();
    }

    const ctx = cvs.getContext("2d");
    function resize(){
      const dpr = 1;
      const r = cvs.getBoundingClientRect();
      cvs.width = Math.max(300, Math.floor(r.width * dpr));
      cvs.height = Math.max(260, Math.floor(r.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function nextQ(correct){
      const cur = qs[qIdx % qs.length];
      if (correct) {
        score += 100;
        speed = Math.min(0.017, speed + 0.0008);
        feedback = "✔ ممتاز! " + cur.tip;
        fbColor = "#38f59a";
        okSfx();
        awardXP(15, "طيار الفضاء 3D");
      } else {
        lives--;
        shake = 14;
        feedback = "✖ الإجابة: " + cur.opts[cur.a];
        fbColor = "#ff5b7f";
        badSfx();
      }
      fbTimer = 85;
      hudScore.textContent = "⭐ " + score;
      hudLives.textContent = lives > 0 ? "❤️".repeat(lives) : "💥";
      if (lives <= 0) {
        running = false;
        hudQ.innerHTML = "";
        hudQ.append(
          h("div", {}, "انتهت المهمة! نتيجتك: " + score + " نقطة 🚀"),
          h("button", { class: "fp-btn fp-restart", onclick: openSpacePilot }, "↻ إلعب تاني")
        );
        return;
      }
      qIdx++;
      gateZ = 0;
      hudQ.textContent = qs[qIdx % qs.length].q;
    }

    function loop(){
      if (!running) return;
      resize();
      const w = cvs.clientWidth || 360, hh = cvs.clientHeight || 360;
      const cx = w / 2 + (shake > 0 ? (Math.random() - 0.5) * shake : 0);
      const cy = hh * 0.43 + (shake > 0 ? (Math.random() - 0.5) * shake : 0);
      if (shake > 0) shake *= 0.85;

      // Space background
      const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(w, hh));
      bg.addColorStop(0, "#10234d");
      bg.addColorStop(0.55, "#060b1d");
      bg.addColorStop(1, "#020309");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, hh);

      // Stars rushing toward player POV
      for (const s of stars) {
        s.z -= speed * 1.9;
        if (s.z <= 0.02) { s.x = (Math.random() - 0.5) * 2.4; s.y = (Math.random() - 0.5) * 2.0; s.z = 1; }
        const sx = cx + (s.x / s.z) * w * 0.48;
        const sy = cy + (s.y / s.z) * hh * 0.45;
        const sz = Math.max(0.8, (1 - s.z) * 3.5);
        ctx.fillStyle = `rgba(210,235,255,${Math.min(1, (1 - s.z) * 1.3)})`;
        ctx.beginPath(); ctx.arc(sx, sy, sz, 0, Math.PI * 2); ctx.fill();
      }

      // 3 Warp Gates approaching
      gateZ += speed;
      const cur = qs[qIdx % qs.length];
      const scale = 0.22 + gateZ * 1.15;
      const spacing = w * 0.29 * scale;
      const gw = Math.min(w * 0.28, 76 * scale + 28);
      const gh = 54 * scale + 24;
      const gy = cy + (gateZ - 0.1) * hh * 0.26;

      for (let i = 0; i < 3; i++) {
        const gx = cx + (i - 1) * spacing;
        const isSel = i === lane;
        ctx.save();
        ctx.strokeStyle = isSel ? "#4df0ff" : "rgba(155,135,255,0.65)";
        ctx.lineWidth = isSel ? 4 : 2;
        ctx.shadowColor = isSel ? "#4df0ff" : "#7c5cff";
        ctx.shadowBlur = isSel ? 22 : 10;
        ctx.fillStyle = isSel ? "rgba(77,240,255,0.18)" : "rgba(18,28,64,0.65)";
        ctx.beginPath();
        ctx.roundRect(gx - gw / 2, gy - gh / 2, gw, gh, 14);
        ctx.fill(); ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.fillStyle = "#fff";
        ctx.font = `700 ${Math.max(11, Math.min(18, 10 + gateZ * 9))}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(cur.opts[i], gx, gy);
        ctx.restore();
      }

      // Check collision
      if (gateZ >= 0.96) {
        nextQ(lane === cur.a);
      }

      // First-person cockpit HUD & nose
      const shipX = cx + (lane - 1) * w * 0.27;
      ctx.save();
      ctx.strokeStyle = "rgba(77,240,255,0.4)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, hh); ctx.lineTo(w * 0.16, hh - 38); ctx.lineTo(w * 0.84, hh - 38); ctx.lineTo(w, hh);
      ctx.fillStyle = "rgba(7,14,34,0.82)"; ctx.fill(); ctx.stroke();

      // Target reticle for current lane
      ctx.strokeStyle = "#38f59a";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(shipX, hh - 52, 14, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(shipX - 22, hh - 52); ctx.lineTo(shipX + 22, hh - 52); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(shipX, hh - 70); ctx.lineTo(shipX, hh - 34); ctx.stroke();

      // Glowing twin cannon / cockpit nose
      ctx.fillStyle = "#4df0ff";
      ctx.beginPath(); ctx.moveTo(shipX, hh - 46); ctx.lineTo(shipX - 18, hh); ctx.lineTo(shipX + 18, hh); ctx.closePath(); ctx.fill();
      ctx.restore();

      if (fbTimer > 0) {
        fbTimer--;
        ctx.save();
        ctx.fillStyle = "rgba(5,10,25,0.82)";
        ctx.beginPath(); ctx.roundRect(cx - 140, 14, 280, 38, 12); ctx.fill();
        ctx.fillStyle = fbColor;
        ctx.font = "700 14px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(feedback, cx, 33);
        ctx.restore();
      }

      raf = requestAnimationFrame(loop);
    }

<<<<<<< HEAD
    V.render(page => {
      page.appendChild(wrap);
      V.onBack = () => { cleanupBack(); return true; };
      requestAnimationFrame(() => { if (running) raf = requestAnimationFrame(loop); });
      speakShort("مرحباً كابتن! استخدم الأزرار للعبور من بوابة الإجابة الصحيحة.");
    });
=======
    V.render(wrap);
    speakShort("مرحباً كابتن! استخدم الأزرار للعبور من بوابة الإجابة الصحيحة.");
    raf = requestAnimationFrame(loop);
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
  }

  /* ═══════════════════════════════════════════════════
     2) POV CHEMISTRY LAB BENCH — First-Person Flask Mixing
  ═══════════════════════════════════════════════════ */
  const CHEM_MISSIONS = [
    { target: "ماء (H₂O)", need: ["H₂", "O₂"], color: "#38bdf8", eq: "2H₂ + O₂ → 2H₂O", info: "اتحاد الهيدروجين والأكسجين يُكوّن الماء النقي!" },
    { target: "ملح الطعام (NaCl)", need: ["Na", "Cl₂"], color: "#e2e8f0", eq: "2Na + Cl₂ → 2NaCl", info: "تفاعل الصوديوم مع الكلور يعطي كلوريد الصوديوم!" },
    { target: "ثاني أكسيد الكربون (CO₂)", need: ["C", "O₂"], color: "#94a3b8", eq: "C + O₂ → CO₂", info: "احتراق الكربون في الأكسجين ينتج CO₂!" },
    { target: "كلوريد الهيدروجين (HCl)", need: ["H₂", "Cl₂"], color: "#a3e635", eq: "H₂ + Cl₂ → 2HCl", info: "يتكون غاز كلوريد الهيدروجين الذي يذوب في الماء ليعطي حمض الهيدروكلوريك!" },
    { target: "النشادر / الأمونيا (NH₃)", need: ["N₂", "H₂"], color: "#c084fc", eq: "N₂ + 3H₂ → 2NH₃", info: "طريقة هابر لإنتاج الأمونيا المستخدمة في الأسمدة!" },
    { target: "أكسيد الكالسيوم (CaO)", need: ["Ca", "O₂"], color: "#fde047", eq: "2Ca + O₂ → 2CaO", info: "أكسدة الكالسيوم تعطي الجير الحي!" }
  ];
  const REAGENTS = [
    { sym: "H₂", name: "هيدروجين", color: "#38bdf8" },
    { sym: "O₂", name: "أكسجين", color: "#fb7185" },
    { sym: "Na", name: "صوديوم", color: "#f59e0b" },
    { sym: "Cl₂", name: "كلور", color: "#a3e635" },
    { sym: "C", name: "كربون", color: "#64748b" },
    { sym: "N₂", name: "نيتروجين", color: "#a78bfa" },
    { sym: "Ca", name: "كالسيوم", color: "#fde047" }
  ];

  function openChemLab(){
    let idx = 0, picked = [], score = 0, flaskColor = "rgba(120,210,255,0.28)", bubbles = [], flash = 0, running = true, raf = 0;
    const status = h("div", { class: "fp-qbox" });
    const scoreEl = h("span", { class: "fp-pill" }, "🧪 0");
    const cvs = h("canvas", { class: "fp-canvas" });

    function updateHud(){
      const m = CHEM_MISSIONS[idx % CHEM_MISSIONS.length];
      status.textContent = `اصنع: ${m.target} — اختر مادتين (المختار: ${picked.join(" + ") || "لا يوجد"})`;
      scoreEl.textContent = "🧪 " + score;
    }

    function addReagent(r){
      if (picked.includes(r.sym) || picked.length >= 2) return;
      picked.push(r.sym);
      flaskColor = r.color;
      playTone(420 + picked.length * 140, 0.12, "sine", 0.08);
      for (let i = 0; i < 20; i++) bubbles.push({ x: (Math.random() - 0.5) * 60, y: 0, vy: -1.5 - Math.random() * 2.5, r: 2 + Math.random() * 5, c: r.color });
      updateHud();

      if (picked.length === 2) {
        const m = CHEM_MISSIONS[idx % CHEM_MISSIONS.length];
        const ok = m.need.every(x => picked.includes(x));
        if (ok) {
          score += 120;
          flaskColor = m.color;
          flash = 25;
          okSfx();
          awardXP(20, "معمل الكيمياء POV");
          status.textContent = `✔ نجاح! ${m.eq} — ${m.info}`;
          speakShort("رائع! " + m.info);
          for (let i = 0; i < 55; i++) bubbles.push({ x: (Math.random() - 0.5) * 90, y: 0, vy: -2 - Math.random() * 4.5, r: 3 + Math.random() * 6, c: m.color });
          setTimeout(() => { idx++; picked = []; flaskColor = "rgba(120,210,255,0.28)"; updateHud(); }, 2200);
        } else {
          badSfx();
          status.textContent = `✖ تفاعل خاطئ! المطلوب لـ ${m.target}: ${m.need.join(" + ")}`;
          setTimeout(() => { picked = []; flaskColor = "rgba(120,210,255,0.28)"; updateHud(); }, 1600);
        }
      }
    }

    const wrap = h("div", { class: "fp-wrap fp-chem" },
      h("div", { class: "fp-top" },
        h("button", { class: "fp-btn", onclick: () => { running = false; cancelAnimationFrame(raf); V.mods?.games?.open ? V.mods.games.open() : V.home?.(); } }, "← رجوع"),
        h("div", { class: "fp-stats" }, scoreEl),
        h("button", { class: "fp-btn", onclick: () => fullscreenToggle(wrap) }, "⛶ تكبير")
      ),
      status,
      cvs,
      h("div", { class: "fp-reagents" },
        REAGENTS.map(r => h("button", {
          class: "fp-bottle",
          style: { borderColor: r.color, boxShadow: `0 0 12px ${r.color}44` },
          onclick: () => addReagent(r)
        }, h("strong", { style: { color: r.color } }, r.sym), h("small", {}, r.name)))
      )
    );

    const ctx = cvs.getContext("2d");
    function loop(){
      if (!running) return;
      const dpr = 1;
      const rc = cvs.getBoundingClientRect();
      cvs.width = Math.max(300, Math.floor(rc.width * dpr));
      cvs.height = Math.max(220, Math.floor(rc.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = rc.width || 360, hh = rc.height || 260, cx = w / 2;

      // Lab wall + perspective bench
      const wall = ctx.createLinearGradient(0, 0, 0, hh);
      wall.addColorStop(0, "#0b172c"); wall.addColorStop(0.68, "#162d4a"); wall.addColorStop(1, "#0d1b2a");
      ctx.fillStyle = wall; ctx.fillRect(0, 0, w, hh);

      // Grid shelf glow
      ctx.fillStyle = "rgba(56,189,248,0.08)";
      ctx.fillRect(0, hh * 0.18, w, 12);

      // Bench surface
      ctx.fillStyle = "#1e293b";
      ctx.beginPath(); ctx.moveTo(0, hh * 0.68); ctx.lineTo(w, hh * 0.68); ctx.lineTo(w, hh); ctx.lineTo(0, hh); ctx.fill();
      ctx.strokeStyle = "rgba(77,240,255,0.35)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, hh * 0.68); ctx.lineTo(w, hh * 0.68); ctx.stroke();

      if (flash > 0) {
        ctx.fillStyle = `rgba(255,255,255,${flash * 0.018})`;
        ctx.fillRect(0, 0, w, hh);
        flash--;
      }

      // Central Erlenmeyer flask
      const fy = hh * 0.72;
      ctx.save();
      ctx.shadowColor = flaskColor; ctx.shadowBlur = 26;
      ctx.fillStyle = flaskColor;
      ctx.beginPath();
      ctx.moveTo(cx - 24, fy - 72);
      ctx.lineTo(cx + 24, fy - 72);
      ctx.lineTo(cx + 76, fy + 24);
      ctx.quadraticCurveTo(cx, fy + 38, cx - 76, fy + 24);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Glass outline
      ctx.strokeStyle = "rgba(226,245,255,0.85)"; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 20, fy - 125); ctx.lineTo(cx - 20, fy - 78);
      ctx.lineTo(cx - 80, fy + 24);
      ctx.quadraticCurveTo(cx, fy + 40, cx + 80, fy + 24);
      ctx.lineTo(cx + 20, fy - 78); ctx.lineTo(cx + 20, fy - 125);
      ctx.stroke();

      // Bubbles rising
      bubbles = bubbles.filter(b => b.y > -160);
      for (const b of bubbles) {
        b.y += b.vy;
        b.x += Math.sin(Date.now() * 0.01 + b.r) * 0.5;
        ctx.fillStyle = b.c;
        ctx.globalAlpha = 0.72;
        ctx.beginPath(); ctx.arc(cx + b.x, fy + b.y, b.r, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }

      raf = requestAnimationFrame(loop);
    }

    updateHud();
<<<<<<< HEAD
    V.render(page => {
      page.appendChild(wrap);
      V.onBack = () => { running = false; cancelAnimationFrame(raf); V.onBack = null; V.mods?.games?.open ? V.mods.games.open() : V.home?.(); return true; };
      requestAnimationFrame(() => { if (running) raf = requestAnimationFrame(loop); });
      speakShort("أهلاً في معمل الكيمياء! اختر العنصرين المناسبين لتكوين المركب.");
    });
=======
    V.render(wrap);
    speakShort("أهلاً في معمل الكيمياء! اختر العنصرين المناسبين لتكوين المركب.");
    raf = requestAnimationFrame(loop);
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
  }

  /* ═══════════════════════════════════════════════════
     3) 3D QUANTUM HIGHWAY — First-Person Physics Runner
  ═══════════════════════════════════════════════════ */
  const PHYS_QS = [
    { q: "قانون أوم: الجهد V يساوي:", opts: ["I × R", "I / R", "R / I"], a: 0 },
    { q: "الطاقة الحركية KE تساوي:", opts: ["mgh", "½mv²", "F×d"], a: 1 },
    { q: "وحدة قياس المقاومة الكهربائية:", opts: ["الأوم Ω", "الفولت V", "الأمبير A"], a: 0 },
    { q: "تردد الموجة = السرعة مقسومة على:", opts: ["الزمن", "الطول الموجي", "السعة"], a: 1 },
    { q: "الموجات الكهرومغناطيسية تتحرك بسرعة:", opts: ["الصوت", "الضوء", "الرياح"], a: 1 },
    { q: "في التوصيل على التوالي، يظل ثابتاً:", opts: ["التيار I", "الجهد V", "المقاومة"], a: 0 },
    { q: "انعكاس الضوء يتحقق عندما:", opts: ["زاوية السقوط = الانعكاس", "يتكسر الضوء", "يمتص الضوء"], a: 0 }
  ];

  function openQuantumHighway(){
    let lane = 1, z = 0, qIdx = 0, score = 0, running = true, raf = 0, gridOff = 0, msg = "", msgT = 0, msgCol = "#38f59a";
    const qs = PHYS_QS.slice().sort(() => Math.random() - 0.5);
    const hudQ = h("div", { class: "fp-qbox" }, qs[0].q);
    const scoreEl = h("span", { class: "fp-pill" }, "⚡ 0");
    const cvs = h("canvas", { class: "fp-canvas" });

    const setLane = d => { lane = Math.max(0, Math.min(2, lane + d)); playTone(320 + lane * 110, 0.06, "triangle", 0.06); };
    const onKey = e => {
      if (e.key === "ArrowLeft" || e.key === "a") setLane(-1);
      else if (e.key === "ArrowRight" || e.key === "d") setLane(1);
    };
    window.addEventListener("keydown", onKey);

    const wrap = h("div", { class: "fp-wrap fp-quantum" },
      h("div", { class: "fp-top" },
        h("button", { class: "fp-btn", onclick: () => { running = false; cancelAnimationFrame(raf); window.removeEventListener("keydown", onKey); V.mods?.games?.open ? V.mods.games.open() : V.home?.(); } }, "← رجوع"),
        h("div", { class: "fp-stats" }, scoreEl),
        h("button", { class: "fp-btn", onclick: () => fullscreenToggle(wrap) }, "⛶ تكبير")
      ),
      hudQ,
      cvs,
      h("div", { class: "fp-controls" },
        h("button", { class: "fp-pad", onclick: () => setLane(-1) }, "◀ حارة يسار"),
        h("button", { class: "fp-pad fp-mid", onclick: () => z = Math.max(z, 0.94) }, "⚡ تيربو"),
        h("button", { class: "fp-pad", onclick: () => setLane(1) }, "حارة يمين ▶")
      )
    );

    const ctx = cvs.getContext("2d");
    function loop(){
      if (!running) return;
      const dpr = 1;
      const rc = cvs.getBoundingClientRect();
      cvs.width = Math.max(300, Math.floor(rc.width * dpr));
      cvs.height = Math.max(260, Math.floor(rc.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = rc.width || 360, hh = rc.height || 320, cx = w / 2, hz = hh * 0.34;

      // Synthwave horizon sky
      const sky = ctx.createLinearGradient(0, 0, 0, hh);
      sky.addColorStop(0, "#0b0724"); sky.addColorStop(0.35, "#3b1768"); sky.addColorStop(0.36, "#090418"); sky.addColorStop(1, "#02010a");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, hh);

      // Sun
      const sunG = ctx.createLinearGradient(cx, hz - 52, cx, hz);
      sunG.addColorStop(0, "#ffe066"); sunG.addColorStop(1, "#ff2d95");
      ctx.fillStyle = sunG; ctx.beginPath(); ctx.arc(cx, hz, 50, Math.PI, 0); ctx.fill();

      // Perspective highway lines
      gridOff = (gridOff + 0.04) % 1;
      ctx.strokeStyle = "rgba(0,245,212,0.45)"; ctx.lineWidth = 2;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath(); ctx.moveTo(cx + i * 24, hz); ctx.lineTo(cx + i * w * 0.25, hh); ctx.stroke();
      }
      for (let r = 0; r < 10; r++) {
        const t = ((r / 10) + gridOff * 0.1) % 1;
        const y = hz + Math.pow(t, 2.2) * (hh - hz);
        ctx.strokeStyle = `rgba(255,45,149,${0.25 + t * 0.55})`;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }

      // Approaching answer gates
      z += 0.0085;
      const cur = qs[qIdx % qs.length];
      const t = Math.pow(Math.min(1, z), 1.8);
      const y = hz + t * (hh * 0.52);
      const spread = 42 + t * w * 0.28;
      const bw = 54 + t * 56, bh = 32 + t * 34;

      for (let i = 0; i < 3; i++) {
        const gx = cx + (i - 1) * spread;
        const sel = i === lane;
        ctx.fillStyle = sel ? "rgba(0,245,212,0.28)" : "rgba(18,10,48,0.82)";
        ctx.strokeStyle = sel ? "#00f5d4" : "#ff2d95";
        ctx.lineWidth = sel ? 3.5 : 2;
        ctx.beginPath(); ctx.roundRect(gx - bw / 2, y - bh / 2, bw, bh, 10); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.font = `700 ${Math.max(11, 10 + t * 6)}px sans-serif`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(cur.opts[i], gx, y);
      }

      // First-person neon hover hood
      const px = cx + (lane - 1) * w * 0.26;
      ctx.fillStyle = "#00f5d4";
      ctx.beginPath(); ctx.moveTo(px, hh - 52); ctx.lineTo(px - 22, hh - 4); ctx.lineTo(px + 22, hh - 4); ctx.closePath(); ctx.fill();

      if (z >= 0.98) {
        if (lane === cur.a) {
          score += 100; msg = "✔ صح! +100"; msgCol = "#38f59a"; okSfx(); awardXP(15, "طريق الكم 3D");
        } else {
          msg = "✖ خطأ! " + cur.opts[cur.a]; msgCol = "#ff5b7f"; badSfx();
        }
        scoreEl.textContent = "⚡ " + score;
        msgT = 65; z = 0; qIdx++; hudQ.textContent = qs[qIdx % qs.length].q;
      }

      if (msgT > 0) {
        msgT--;
        ctx.fillStyle = msgCol; ctx.font = "800 18px sans-serif"; ctx.textAlign = "center";
        ctx.fillText(msg, cx, 32);
      }

      raf = requestAnimationFrame(loop);
    }

<<<<<<< HEAD
    V.render(page => {
      page.appendChild(wrap);
      V.onBack = () => { running = false; cancelAnimationFrame(raf); window.removeEventListener("keydown", onKey); V.onBack = null; V.mods?.games?.open ? V.mods.games.open() : V.home?.(); return true; };
      requestAnimationFrame(() => { if (running) raf = requestAnimationFrame(loop); });
    });
=======
    V.render(wrap);
    raf = requestAnimationFrame(loop);
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
  }

  V.fpGames = [
    { id: "fp_space", icon: "🚀", name: "طيار الفضاء 3D (POV)", desc: "قُد سفينتك بمنظور اللاعب واختر بوابة الإجابة الفيزيائية!", tag: "جديد 3D", run: openSpacePilot },
    { id: "fp_chem", icon: "🧪", name: "معمل الكيمياء POV", desc: "منظور المعمل أمامك — اخلط العناصر وشاهد التفاعل الحي!", tag: "جديد 3D", run: openChemLab },
    { id: "fp_quantum", icon: "⚡", name: "طريق الكم السريع 3D", desc: "سباق فيزياء بمنظور اللاعب عبر بوابات القوانين العلمية!", tag: "جديد 3D", run: openQuantumHighway }
  ];
})();
