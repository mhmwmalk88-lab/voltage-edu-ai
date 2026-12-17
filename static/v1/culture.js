/* VOLTAGE EDU AI 4.0 — First-Person 3D Cultural Education & Tourism Walkthrough */
(() => {
const {$, $$, L, esc} = V;

const SCENES = {
  EG: {
    sky: ["#1a1433", "#8b3a4a", "#f5a65b"], ground: "#c89b62", accent: "#ffd166",
    facts: [
      "أهلاً بيك في مصر! قدامك أهرامات الجيزة وأبو الهول، اللي بناهم المصريون القدماء من أكتر من 4500 سنة.",
      "الهرم الأكبر (خوفو) كان أطول مبنى في العالم لأكتر من 3800 سنة، واتبنى بحوالي 2.3 مليون حجر!",
      "تمثال أبو الهول حارس الهضبة: جسم أسد بيرمز للقوة ووش إنسان بيرمز للحكمة."
    ],
    kind: "pyramids"
  },
  FR: {
    sky: ["#132347", "#3b6ea5", "#e8b4a0"], ground: "#4a5d4e", accent: "#818cf8",
    facts: [
      "Bienvenue en France! قدامك برج إيفل في باريس، أيقونة الهندسة العالمية بارتفاع 330 متر.",
      "اتصمم البرج سنة 1889 لمعرض باريس العالمي، وبيتألف من أكتر من 18 ألف قطعة حديد!",
      "في الليل، البرج بيلمع بـ 20 ألف مصباح ذهبي كل ساعة."
    ],
    kind: "eiffel"
  },
  JP: {
    sky: ["#1d2b53", "#644d8f", "#ffb3c6"], ground: "#3b5249", accent: "#ff66c4",
    facts: [
      "ようこそ日本へ! إنت دلوقتي قدام بوابة توري الحمراء وخلفها جبل فوجي المقدس مع أزهار الساكورا.",
      "جبل فوجي بركان خامد ارتفاعه 3776 متر، ويُعد من أشهر رموز الثقافة والجمال في اليابان.",
      "بوابات التوري بتفصل بين العالم اليومي وساحات الهدوء والتأمل التقليدية."
    ],
    kind: "japan"
  },
  AE: {
    sky: ["#0a1931", "#185adb", "#4fd1c5"], ground: "#2c3545", accent: "#00f0ff",
    facts: [
      "أهلاً بيك في الإمارات! قدامك برج خليفة أطول مبنى في العالم بارتفاع 828 متر.",
      "يضم البرج أكثر من 160 طابق وتصاميمه مستوحاة من زهرة الصحراء المحلية.",
      "إلى جانبه يقع متحف المستقبل الذي يمثل أيقونة العمارة والذكاء الاصطناعي."
    ],
    kind: "tower"
  },
  SA: {
    sky: ["#1c1936", "#9a4c3e", "#f4b976"], ground: "#b87f4f", accent: "#22f5a0",
    facts: [
      "حياك الله في المملكة العربية السعودية! قدامك روعة صحراء العُلا والصخور المنحوتة من آلاف السنين.",
      "العُلا تضم مواقع تاريخية مبهرة زي مدائن صالح المسجلة في اليونسكو.",
      "وتجمع السعودية بين التراث العريق ومشاريع المستقبل مثل نيوم والدرعية."
    ],
    kind: "desert"
  },
  IT: {
    sky: ["#1d3557", "#457b9d", "#f1c27d"], ground: "#6f685a", accent: "#34d399",
    facts: [
      "Benvenuto in Italia! قدامك مدرّج الكولوسيوم العظيم في روما، أضخم مدرّج روماني قديم.",
      "اتسع المدرّج لأكتر من 50 ألف متفرج وبُني سنة 80 ميلادية!",
      "يُعد اليوم واحد من عجائب الدنيا السبع الجديدة."
    ],
    kind: "colosseum"
  },
  IN: {
    sky: ["#2b1e3e", "#c06c84", "#f8b195"], ground: "#5c7a67", accent: "#fb923c",
    facts: [
      "नमस्ते भारत! قدامك تاج محل المصنوع من الرخام الأبيض في مدينة أغرا.",
      "بُني في القرن السابع عشر ويُعتبر من أعظم روائع العمارة الإسلامية والعالمية.",
      "يتغير لون رخامه حسب ضوء الشمس: وردي عند الفجر وأبيض في الظهيرة وذهبي عند الغروب!"
    ],
    kind: "dome"
  },
  TR: {
    sky: ["#1b263b", "#415a77", "#e07a5f"], ground: "#525e66", accent: "#ef4444",
    facts: [
      "Türkiye'ye hoş geldin! قدامك آيا صوفيا الرائعة في قلب إسطنبول.",
      "قبتها الضخمة ومآذنها بتروي أكتر من 1500 سنة من التاريخ والعمارة.",
      "إسطنبول هي المدينة الوحيدة في العالم اللي بتجمع بين قارتي آسيا وأوروبا."
    ],
    kind: "dome"
  }
};

function getScene(w) {
  if (SCENES[w.id]) return SCENES[w.id];
  return {
    sky: ["#0b132b", "#1c2541", w.col || "#00f0ff"],
    ground: "#334155",
    accent: w.col || "#00f0ff",
    kind: "monument",
    facts: [
      `${w.flag} أهلاً بيك في ${w.ar}! قدامك أشهر معالمها: ${w.landmark}.`,
      `دولة ${w.ar} تتميز بثقافة غنية وتاريخ فريد. تقدر تقرب أكتر من المعلم باستخدام أسهم الحركة.`,
      `اضغط «ادخل المعلم» عشان تستكشف تفاصيله وتسمع شرح المستر!`
    ]
  };
}

V.mods.culture = {
  open(countryObj, skipPicker = false) {
    if (!countryObj) return V.openGlobe({mode: "culture"});
    const w = V.WORLD.find(x => x.id === countryObj.id) || countryObj;
    const sc = getScene(w);
    let teacher = V.TEACHERS.find(t => t.id === V.store.get("v_teacher", "m1")) || V.TEACHERS[0];

    // Step 1: Choose the teacher companion who walks with you hand-in-hand!
    if (!skipPicker) {
      V.render(page => {
        V.setTitle(`${w.flag} ${L("اختار مدرسك", "Choose Guide")}`);
        page.innerHTML = `
          ${V.head(`${w.flag} ${esc(V.lang === "en" ? w.en : w.ar)}`, L("اختار المدرس اللي هياخد بإيدك في الجولة", "Pick Your Guide Teacher"), L(`جولة 3D تفاعلية في ${w.landmark} — المدرس هيمشي معاك ويكلمك ويشرحلك خطوة بخطوة!`, `Interactive 3D tour at ${w.lmEn} — your teacher walks and explains with you!`))}
          <div class="ct-pick-grid" id="ctPickGrid">
            ${V.TEACHERS.map(t => `
              <button class="ct-tcard ${t.id === teacher.id ? "on" : ""}" data-tid="${t.id}">
                <canvas class="ct-port" data-pid="${t.id}" width="110" height="120" style="width:86px;height:94px;border-radius:14px;display:block;margin:0 auto 6px;background:#0a1226"></canvas>
                <b>${esc(V.lang === "en" ? t.en : t.ar)}</b>
                <small>${esc(t.gender === "f" ? L("مُدرّسة مرافقة", "Female Guide") : L("مُدرّس مرافق", "Male Guide"))}</small>
              </button>
            `).join("")}
          </div>
          <div class="row mid" style="gap:10px;margin-top:14px">
            <button class="btn block" id="ctStartWalk">🚶 ${L("ابدأ الجولة مع المستر", "Start 3D Tour")}</button>
            <button class="btn line" id="ctChangeCountry">🌍 ${L("تغيير الدولة", "Change Country")}</button>
          </div>
        `;
        // Render real copy-paste classroom teacher portraits (zero emojis!)
        $$(".ct-port", page).forEach(pcv => {
          try { if (V.previewTeacher) V.previewTeacher(pcv, pcv.dataset.pid); } catch(e){}
        });
        $$(".ct-tcard", page).forEach(b => b.onclick = () => {
          teacher = V.TEACHERS.find(x => x.id === b.dataset.tid) || teacher;
          V.store.set("v_teacher", teacher.id);
          $$(".ct-tcard", page).forEach(x => x.classList.toggle("on", x === b));
          V.voice.unlock();
          V.voice.speak(L(`أهلاً بيك! أنا ${teacher.ar} وهنتمشى سوا في ${w.landmark}!`, `Hi! I'm ${teacher.en} and we'll explore ${w.lmEn} together!`), teacher);
        });
        $("#ctStartWalk", page).onclick = () => V.mods.culture.open(w, true);
        $("#ctChangeCountry", page).onclick = () => V.openGlobe({mode: "culture"});
      });
      return;
    }

    V.render(page => {
      V.setTitle(`${w.flag} ${V.lang === "en" ? w.en : w.ar}`);
      let alive = true, px = 0, pz = 0, yaw = 0, inside = false, factIdx = 0, isFull = false;
      const move = {f: 0, b: 0, l: 0, r: 0};

      page.classList.add("cult-page");
      page.innerHTML = `
        <div class="cult-root" id="cultRoot">
          <canvas id="cultCv"></canvas>

          <div class="cult-hud-top">
            <button class="cult-pill" id="ctBack">← ${L("الكوكب", "Globe")}</button>
            <div class="cult-badge">${w.flag} <b>${esc(V.lang === "en" ? w.en : w.ar)}</b> · ${esc(V.lang === "en" ? w.lmEn : w.landmark)}</div>
            <button class="cult-pill" id="ctFull" title="Fullscreen">${V.ico("expand", 16)}</button>
          </div>

          <div class="cult-guide" id="ctGuide">
            <div class="cg-ava">🎙️</div>
            <div class="cg-body">
              <div class="cg-name">${esc(V.lang === "en" ? teacher.en : teacher.ar)}</div>
              <div class="cg-text" id="ctSub">${esc(sc.facts[0])}</div>
            </div>
            <button class="cg-next" id="ctSpeak">🔊</button>
          </div>

          <div class="cult-controls">
            <div class="cult-dpad">
              <button class="dp-btn up" data-m="f">▲</button>
              <button class="dp-btn left" data-m="l">◀</button>
              <button class="dp-btn mid" id="ctEnter">${inside ? "🚪" : "🏛️"}</button>
              <button class="dp-btn right" data-m="r">▶</button>
              <button class="dp-btn down" data-m="b">▼</button>
            </div>
            <div class="cult-side-btns">
              <button class="cult-act" id="ctInfo">💬 ${L("اشرح أكتر", "Explain More")}</button>
              <button class="cult-act" id="ctInside">🚪 ${L("ادخل المعلم", "Enter")}</button>
              <select class="cult-voice" id="ctVoice">
                ${V.TEACHERS.map(t => `<option value="${t.id}" ${t.id === teacher.id ? "selected" : ""}>${esc(V.lang === "en" ? t.en : t.ar)}</option>`).join("")}
              </select>
            </div>
          </div>
        </div>
      `;

      const root = $("#cultRoot", page);
      const cv = $("#cultCv", page);
      const g = cv.getContext("2d");
      const sub = $("#ctSub", page);

      const resize = () => {
        const r = root.getBoundingClientRect();
        const d = 1;
        cv.width = Math.max(320, Math.round(r.width * d));
        cv.height = Math.max(320, Math.round(r.height * d));
      };
      resize();
      const onResize = () => resize();
      window.addEventListener("resize", onResize);

      const speakFact = i => {
        factIdx = i % sc.facts.length;
        const txt = sc.facts[factIdx];
        sub.textContent = txt;
        V.voice.unlock();
        V.voice.speak(txt, teacher);
      };

      // Greet immediately on arrival!
      setTimeout(() => { if (alive) speakFact(0); }, 350);

      $("#ctBack", page).onclick = () => { close(); V.openGlobe({mode: "culture"}); };
      $("#ctSpeak", page).onclick = () => speakFact(factIdx);
      $("#ctInfo", page).onclick = () => {
        V.xp && V.xp.add(10, L("جولة ثقافية", "Cultural Tour"));
        speakFact(factIdx + 1);
      };
      $("#ctVoice", page).onchange = e => {
        teacher = V.TEACHERS.find(t => t.id === e.target.value) || teacher;
        V.store.set("v_teacher", teacher.id);
        speakFact(factIdx);
      };
      const toggleInside = () => {
        inside = !inside;
        $("#ctInside", page).textContent = inside ? `🚶 ${L("اخرج للخارج", "Exit")}` : `🚪 ${L("ادخل المعلم", "Enter")}`;
        $("#ctEnter", page).textContent = inside ? "🚶" : "🏛️";
        if (inside) {
          V.xp && V.xp.add(20, L("استكشاف معلم", "Landmark Explored"));
          const msg = L(`إنت دلوقتي جوه ${w.landmark}! لف بصرك وشوف التفاصيل المعمارية المذهلة.`, `You are now inside ${w.lmEn}! Look around at the incredible architecture.`);
          sub.textContent = msg;
          V.voice.speak(msg, teacher);
        } else {
          speakFact(0);
        }
      };
      $("#ctInside", page).onclick = toggleInside;
      $("#ctEnter", page).onclick = toggleInside;

      $("#ctFull", page).onclick = () => {
        isFull = !isFull;
        root.classList.toggle("cult-full", isFull);
        try {
          if (isFull && root.requestFullscreen) root.requestFullscreen().catch(() => {});
          else if (!isFull && document.fullscreenElement) document.exitFullscreen().catch(() => {});
        } catch (e) {}
        setTimeout(resize, 120);
      };

      
      /* REAL PHYSICS: Tap/touch anywhere on the landmark stone -> sand & pebbles crumble and fall! */
      window._sandParts = window._sandParts || [];
      const playSandSfx = () => {
        try {
          const ac = playSandSfx._c || (playSandSfx._c = new (window.AudioContext || window.webkitAudioContext)());
          const len = Math.floor(ac.sampleRate * 0.22);
          const buf = ac.createBuffer(1, len, ac.sampleRate);
          const data = buf.getChannelData(0);
          for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
          const src = ac.createBufferSource(); src.buffer = buf;
          const flt = ac.createBiquadFilter(); flt.type = "bandpass"; flt.frequency.value = 1100;
          const gn = ac.createGain(); gn.gain.value = 0.09;
          src.connect(flt); flt.connect(gn); gn.connect(ac.destination);
          src.start();
        } catch(e){}
      };
      cv.addEventListener("pointerdown", e => {
        const r = cv.getBoundingClientRect();
        const x = (e.clientX - r.left) * (cv.width / r.width);
        const y = (e.clientY - r.top) * (cv.height / r.height);
        const cols = sc.kind === "pyramids" ? ["#e6c07b", "#c99752", "#9c6b30", "#f4d799"]
                   : sc.kind === "japan" ? ["#ffb7c5", "#ff8fab", "#cbd5e1", "#e11d48"]
                   : sc.kind === "eiffel" ? ["#94a3b8", "#64748b", "#cbd5e1", "#fbbf24"]
                   : ["#d6bfa0", "#b89f7d", "#e2e8f0", sc.accent];
        for (let i = 0; i < 28; i++) {
          window._sandParts.push({
            x: x + (Math.random() - 0.5) * 18,
            y: y + (Math.random() - 0.5) * 12,
            vx: (Math.random() - 0.5) * 4.2,
            vy: -1.5 - Math.random() * 2.5,
            r: 1.5 + Math.random() * 3.8,
            c: cols[Math.floor(Math.random() * cols.length)],
            life: 0.75 + Math.random() * 0.5
          });
        }
        playSandSfx();
      });

      /* Touch/Pointer movement buttons */
      $$("[data-m]", page).forEach(b => {
        const k = b.dataset.m;
        const on = e => { e.preventDefault(); move[k] = 1; };
        const off = () => { move[k] = 0; };
        b.addEventListener("pointerdown", on);
        b.addEventListener("pointerup", off);
        b.addEventListener("pointerleave", off);
        b.addEventListener("pointercancel", off);
      });

      /* Keyboard WASD/Arrow support */
      const onKey = (e, val) => {
        if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") move.f = val;
        if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") move.b = val;
        if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") move.l = val;
        if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") move.r = val;
      };
      const kd = e => onKey(e, 1), ku = e => onKey(e, 0);
      window.addEventListener("keydown", kd);
      window.addEventListener("keyup", ku);

      /* Drag to look around (yaw) */
      let dragging = false, lx = 0;
      cv.addEventListener("pointerdown", e => { dragging = true; lx = e.clientX; });
      window.addEventListener("pointermove", e => {
        if (!dragging || !alive) return;
        yaw += (e.clientX - lx) * 0.0055;
        lx = e.clientX;
      });
      window.addEventListener("pointerup", () => { dragging = false; });

      /* Floating particles (sakura / dust / sparkles) */
      const parts = Array.from({length: 36}, () => ({x: Math.random(), y: Math.random(), v: 0.02 + Math.random() * 0.05, r: 1.5 + Math.random() * 3}));

      const drawLandmark = (W, H, t) => {
        const hz = H * 0.56;
        const scale = 1 + Math.max(-0.35, Math.min(1.6, pz * 0.012));
        const cx = W * 0.5 + Math.sin(yaw) * W * 0.45 - px * 2.5;
        g.save();
        g.translate(cx, hz);
        g.scale(scale, scale);

        if (inside) {
          // Grand Interior Hall perspective
          g.fillStyle = "rgba(12,16,32,.92)";
          g.fillRect(-W, -H, W * 2, H * 2);
          g.strokeStyle = sc.accent;
          g.lineWidth = 3;
          for (let i = -4; i <= 4; i++) {
            const x = i * 95;
            g.fillStyle = "rgba(255,255,255,.06)";
            g.fillRect(x - 16, -260, 32, 290);
            g.strokeRect(x - 16, -260, 32, 290);
          }
          g.fillStyle = sc.accent;
          g.globalAlpha = 0.25;
          g.beginPath(); g.arc(0, -140, 120, Math.PI, 0); g.fill();
          g.globalAlpha = 1;
          g.fillStyle = "#fff";
          g.font = "bold 22px 'Cairo', sans-serif";
          g.textAlign = "center";
          g.fillText(`${w.flag} ${V.lang === "en" ? w.lmEn : w.landmark}`, 0, -180);
          g.restore();
          return;
        }

        if (sc.kind === "pyramids") {
          // realistic stone courses & sunlit face
          // Great Pyramids + Sun
          const sun = g.createRadialGradient(140, -180, 10, 140, -180, 120);
          sun.addColorStop(0, "#fff5cc"); sun.addColorStop(1, "rgba(255,180,70,0)");
          g.fillStyle = sun; g.beginPath(); g.arc(140, -180, 120, 0, 7); g.fill();
          // Back pyramid
          g.fillStyle = "#8f6532"; g.beginPath(); g.moveTo(-240, 0); g.lineTo(-100, -165); g.lineTo(40, 0); g.fill();
          g.fillStyle = "#c99754"; g.beginPath(); g.moveTo(-100, -165); g.lineTo(40, 0); g.lineTo(-15, 0); g.fill();
          // Main Great Pyramid
          g.fillStyle = "#a37338"; g.beginPath(); g.moveTo(-120, 10); g.lineTo(65, -220); g.lineTo(250, 10); g.fill();
          g.fillStyle = "#e0ad66"; g.beginPath(); g.moveTo(65, -220); g.lineTo(250, 10); g.lineTo(135, 10); g.fill();
          // Sphinx silhouette
          g.fillStyle = "#7a5429"; g.fillRect(-190, -28, 86, 34);
          g.beginPath(); g.arc(-185, -34, 18, 0, 7); g.fill();
        } else if (sc.kind === "eiffel") {
          g.strokeStyle = "#d4d8f0"; g.lineWidth = 4;
          g.fillStyle = "rgba(30,41,68,.9)";
          g.beginPath(); g.moveTo(-95, 10); g.quadraticCurveTo(-24, -100, -10, -270); g.lineTo(10, -270); g.quadraticCurveTo(24, -100, 95, 10); g.closePath(); g.fill(); g.stroke();
          g.fillStyle = "#0b132b"; g.beginPath(); g.arc(0, 10, 44, Math.PI, 0); g.fill();
          g.fillStyle = "#ffd166"; g.shadowColor = "#ffd166"; g.shadowBlur = 18;
          g.fillRect(-42, -92, 84, 8); g.fillRect(-26, -172, 52, 7);
          g.shadowBlur = 0;
        } else if (sc.kind === "japan") {
          // Mt. Fuji
          g.fillStyle = "#334155"; g.beginPath(); g.moveTo(-290, 10); g.lineTo(-45, -210); g.lineTo(45, -210); g.lineTo(290, 10); g.fill();
          g.fillStyle = "#f8fafc"; g.beginPath(); g.moveTo(-88, -172); g.lineTo(-45, -210); g.lineTo(45, -210); g.lineTo(88, -172); g.lineTo(40, -155); g.lineTo(0, -175); g.lineTo(-40, -155); g.fill();
          // Torii Gate
          g.fillStyle = "#e11d48";
          g.fillRect(-85, -135, 18, 145); g.fillRect(67, -135, 18, 145);
          g.fillRect(-115, -152, 230, 20); g.fillRect(-100, -110, 200, 14);
        } else if (sc.kind === "colosseum") {
          g.fillStyle = "#b08d63"; g.fillRect(-170, -130, 340, 140);
          g.fillStyle = "#1c2541";
          for (let r = 0; r < 3; r++) {
            for (let c = -5; c <= 5; c++) {
              g.beginPath(); g.arc(c * 28, -100 + r * 38, 9, Math.PI, 0); g.fillRect(c * 28 - 9, -100 + r * 38, 18, 18); g.fill();
            }
          }
        } else if (sc.kind === "dome") {
          g.fillStyle = "#f1f5f9";
          g.fillRect(-120, -90, 240, 100);
          g.beginPath(); g.arc(0, -95, 72, Math.PI, 0); g.fill();
          g.fillRect(-155, -170, 18, 180); g.fillRect(137, -170, 18, 180);
          g.fillStyle = "#1e293b"; g.beginPath(); g.arc(0, -25, 32, Math.PI, 0); g.fillRect(-32, -25, 64, 35); g.fill();
        } else {
          // Futuristic Tower / Burj Khalifa / Monument
          const gr = g.createLinearGradient(0, -280, 0, 10);
          gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.5, sc.accent); gr.addColorStop(1, "#0f172a");
          g.fillStyle = gr;
          g.beginPath(); g.moveTo(-48, 10); g.lineTo(-16, -220); g.lineTo(0, -285); g.lineTo(16, -220); g.lineTo(48, 10); g.closePath(); g.fill();
          g.fillStyle = "rgba(255,255,255,.35)";
          for (let y = -200; y < 0; y += 26) g.fillRect(-10 - (y + 200) * 0.08, y, 20 + (y + 200) * 0.16, 4);
        }

        g.restore();
      };

      const loop = t => {
        if (!alive || !document.body.contains(cv)) return;
        const W = cv.width, H = cv.height;
        const hz = H * 0.56;

        // Movement physics
        const spd = 1.8;
        if (move.f) pz += spd;
        if (move.b) pz -= spd;
        if (move.l) px -= spd;
        if (move.r) px += spd;
        pz = Math.max(-20, Math.min(95, pz));
        px = Math.max(-80, Math.min(80, px));

        // Sky gradient
        const sky = g.createLinearGradient(0, 0, 0, hz);
        sky.addColorStop(0, sc.sky[0]);
        sky.addColorStop(0.6, sc.sky[1]);
        sky.addColorStop(1, sc.sky[2]);
        g.fillStyle = sky; g.fillRect(0, 0, W, hz);

        // Ground perspective grid
        const grd = g.createLinearGradient(0, hz, 0, H);
        grd.addColorStop(0, sc.ground);
        grd.addColorStop(1, "#070b14");
        g.fillStyle = grd; g.fillRect(0, hz, W, H - hz);

        // Subtle moving perspective lines for real walking sensation
        g.strokeStyle = "rgba(255,255,255,.12)";
        g.lineWidth = 1.5;
        for (let i = -8; i <= 8; i++) {
          g.beginPath();
          g.moveTo(W * 0.5 + i * 24 - px * 0.5, hz);
          g.lineTo(W * 0.5 + i * 190 - px * 4, H);
          g.stroke();
        }
        const zOff = (pz * 4) % 40;
        for (let y = zOff; y < H - hz; y += 36) {
          g.beginPath(); g.moveTo(0, hz + y); g.lineTo(W, hz + y); g.stroke();
        }

        // Landmark
        drawLandmark(W, H, t);

        // EXACT copy-paste Classroom Teacher Companion walking beside you (NO EMOJI!)
        if (V.Classroom) {
          const isWalking = !!(move.f || move.b || move.l || move.r);
          const bob = isWalking ? Math.abs(Math.sin(t * 0.011)) * 10 : Math.sin(t * 0.0025) * 2.5;
          const stub = Object.create(V.Classroom.prototype);
          stub._look = teacher.look;
          stub.look = teacher.look;
          stub.teacher = teacher;
          const vLvl = (V.voice && V.voice.level) ? V.voice.level() : 0;
          const talking = (V.voice && V.voice.isPlaying && V.voice.isPlaying()) || vLvl > 0.08;
          stub.T = {
            x: 0, y: 0, s: 1, turn: 0.14, vis: 1,
            walk: isWalking ? (t * 0.01) : 0, walking: isWalking,
            mouth: talking ? (0.15 + vLvl * 0.72) : 0.08,
            wide: 0.55, talking,
            blink: (Math.sin(t * 0.0022) > 0.985) ? 1 : 0,
            brow: talking ? 0.25 : 0,
            smile: 0.52, laugh: 0, tilt: talking ? Math.sin(t * 0.004) * 0.04 : 0,
            bounce: bob,
            R: { x: 64, y: -206 + Math.sin(t * 0.006) * 8 },
            L: { x: -62, y: -178 - Math.sin(t * 0.006) * 6 },
            Rt: { x: 0, y: 0 }, Lt: { x: 0, y: 0 },
            held: null, penColor: "black", hasPen: false,
            look: { x: -0.25, y: 0 }
          };
          stub.writing = null; stub.cursor = null;
          stub.cup = { onTable: false, steam: 0 }; stub.case_ = { onTable: false };

          const scT = Math.min(0.62, H / 720);
          const tx = W * 0.8;
          const ty = H * 0.94 - bob;
          g.save();
          // Ground contact shadow
          g.fillStyle = "rgba(0,0,0,0.4)";
          g.beginPath(); g.ellipse(tx, H * 0.95, 42 * scT, 11 * scT, 0, 0, 6.283); g.fill();
          g.translate(tx, ty);
          g.scale(scT, scT);
          try { stub.drawTeacher(g, t * 0.001); } catch(e){}
          g.restore();

          // Small sleek name tag below feet
          g.save();
          g.fillStyle = "rgba(6,14,34,0.82)";
          g.beginPath(); g.roundRect(tx - 52, Math.min(H - 28, ty - 2), 104, 22, 10); g.fill();
          g.fillStyle = "#7ef9ff"; g.font = "700 11px sans-serif";
          g.textAlign = "center"; g.textBaseline = "middle";
          g.fillText(V.lang === "en" ? teacher.en : teacher.ar, tx, Math.min(H - 17, ty + 9));
          g.restore();
        }

        // Interactive Falling Sand / Stone Crumble Physics Particles
        if (window._sandParts && window._sandParts.length) {
          for (let i = window._sandParts.length - 1; i >= 0; i--) {
            const sp = window._sandParts[i];
            sp.vy += 0.28; // gravity
            sp.x += sp.vx;
            sp.y += sp.vy;
            sp.life -= 0.016;
            if (sp.life <= 0 || sp.y > H + 10) { window._sandParts.splice(i, 1); continue; }
            g.globalAlpha = Math.max(0, sp.life);
            g.fillStyle = sp.c;
            g.beginPath(); g.arc(sp.x, sp.y, sp.r, 0, 6.283); g.fill();
          }
          g.globalAlpha = 1;
        }

        // Floating atmospheric particles (sakura / dust / sparkles)
        g.fillStyle = sc.kind === "japan" ? "rgba(255,180,210,.85)" : "rgba(255,255,255,.45)";
        for (const p of parts) {
          p.y = (p.y + p.v * 0.08) % 1;
          p.x = (p.x + Math.sin(t * 0.001 + p.r) * 0.0006 + 1) % 1;
          g.beginPath(); g.arc(p.x * W, p.y * H, p.r, 0, 7); g.fill();
        }

        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);

      const close = () => {
        alive = false;
        V.voice.stop();
        window.removeEventListener("resize", onResize);
        window.removeEventListener("keydown", kd);
        window.removeEventListener("keyup", ku);
        try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
      };
      V.onBack = () => { close(); V.openGlobe({mode: "culture"}); return true; };
    });
  }
};
})();
