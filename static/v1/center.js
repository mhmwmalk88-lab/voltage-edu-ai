/* VOLTAGE EDU AI v2.7 — Luxury Enclosed Neon Gypsum-Board Center
 * - Zero flat blocks: glossy perspective floor, acoustic wall panels, beveled desks, backlit smartboard
 * - Real copy-paste Classroom Teacher (Classroom.prototype.drawTeacher) who EXPLAINS the lesson
 * - Teacher sees your movement, hears what you say (Mic / Chat), & reacts to every action!
 * - Compact floating mini VOLTAGE calculator (not full screen!)
 * - Smooth multiplayer interpolation for friends in the same server + Landscape fullscreen button
 * - Ultra-fast pre-warmed edge-tts cache (ZERO notebook/copy-after-teacher nagging!)
 */
(function () {
  const V = window.V;
  const L = (a, b) => (V && V.lang === "en" ? b : a);
  const esc = s => String(s || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Preload Nano Banana wall posters
  const POSTERS = {};
  [
    ["center", "/static/art/voltage_center_hero.jpg"],
    ["arena", "/static/art/voltage_online_arena.jpg"],
    ["home", "/static/art/voltage_home_banner.jpg"],
  ].forEach(([k, src]) => { const im = new Image(); im.src = src; POSTERS[k] = im; });

  const ROOM = { minX: -6.1, maxX: 6.1, minZ: -5.5, maxZ: 7.8, doorZ: 4.0, doorHalfW: 1.38 };
  const DESKS = [];
  [-3.3, 0, 3.3].forEach(dx => [-1.95, 0.0, 1.95].forEach(dz => DESKS.push({ x: dx, z: dz, w: 1.5, d: 0.72, seatZ: dz + 0.66 })));

  // Subject explanation scripts so the teacher actually EXPLAINS the lesson!
  const EXPLAIN_MAP = {
    "عربي": [
      "النهاردة هنشرح الجملة الاسمية والفعلية ببساطة خالص.",
      "الجملة الاسمية بتبدأ باسم، وركنيها الأساسيين هما المبتدأ والخبر.",
      "المبتدأ والخبر دايماً مرفوعين؛ بالضمة للمفرد، وبالألف للمثنى، وبالواو لجمع المذكر.",
      "أما الجملة الفعلية فبتبدأ بفعل: ماضي أو مضارع أو أمر، وبيجي وراها فاعل.",
      "أي سؤال في النحو اسألني بالمايك أو اكتبلي وأنا هرد عليك فوراً!",
    ],
    "إنجليزي": [
      "Today we are mastering the Present Simple tense effortlessly.",
      "Use base verb for I, You, We, They — and add S or ES for He, She, It.",
      "For negatives and questions, use do or does plus the base verb.",
      "Signal words include always, usually, often, sometimes, and every day.",
      "Try making a sentence and say it out loud — I am listening!",
    ],
    "رياضيات": [
      "النهاردة هنراجع المعادلات الخطية بطريقة سريعة وسهلة.",
      "القاعدة الذهبية: اللي تعدّي بيه علامة يساوي، اعكس إشارته فوراً!",
      "لو عندك اتنين سين زائد أربعة يساوي عشرة، ودّي الأربعة الناحية التانية بالسالب.",
      "هيتبقى اتنين سين يساوي ستة، نقسم على اتنين تطلع سين بتساوي تلاتة.",
      "افتح الآلة المصغّرة لو حبيت تتأكد من أي حساب معايا!",
    ],
    "علوم": [
      "النهاردة هنتكلم عن الطاقة وتحوّلاتها حوالينا في الطبيعة.",
      "قانون بقاء الطاقة بيقول إن الطاقة لا تُفنى ولا تُستحدث من عدم، لكن تتحول من صورة لأخرى.",
      "في المروحة بتتحول الطاقة الكهربائية إلى طاقة حركية، وفي المصباح إلى ضوئية وحرارية.",
      "وفي الخلية الشمسية بنحوّل ضوء الشمس مباشرة لكهرباء نضيفة.",
      "اسألني أي سؤال في العلوم وهجاوبك فوراً!",
    ],
    "دراسات": [
      "النهاردة هنستكشف موقع مصر العبقري وأهميته للعالم.",
      "مصر بتقع في الركن الشمالي الشرقي من قارة أفريقيا وبتطل على البحرين الأحمر والمتوسط.",
      "قناة السويس هي أهم ممر ملاحي عالمي بيربط بين الشرق والغرب.",
      "ونهر النيل هو شريان الحياة اللي عملت عليه أعظم حضارة في التاريخ.",
      "لو عايز تسأل عن أي محافظة أو معلومة قولّي!",
    ],
    "تكنولوجيا": [
      "النهاردة هنتعرف على أساسيات التفكير البرمجي والذكاء الاصطناعي.",
      "الكمبيوتر بيفهم خطوات واضحة ومرتبة اسمها الخوارزمية أو Algorithm.",
      "الذكاء الاصطناعي بيتعلم من البيانات عشان يقدر يجاوب ويتوقع ويساعدنا.",
      "دايماً راجع أي معلومة وجرّب الكود بنفسك عشان تتعلم بسرعة.",
      "اسألني لو في أي مفهوم تقني عايز أبسطهولك!",
    ],
  };

  // Distinct voice profile for EVERY real teacher (m1..m4, f1..f4)
  const TEACHER_VOICES = {
    m1: { edge_voice: "ar-EG-ShakirNeural", pitch: "-4Hz", rate: "+4%", gender: "m" },   // الأستاذ سيد (هادئ وواثق)
    m2: { edge_voice: "ar-SA-HamedNeural",  pitch: "-18Hz", rate: "-2%", gender: "m" },  // أبو حميد (تقيل ودمه خفيف)
    m3: { edge_voice: "ar-EG-ShakirNeural", pitch: "+16Hz", rate: "+16%", gender: "m" }, // المستر شاكوش (شاب نشيط وسريع)
    m4: { edge_voice: "ar-JO-TaimNeural",   pitch: "-24Hz", rate: "-10%", gender: "m" }, // الحاج عزت (كبير ورزين)
    f1: { edge_voice: "ar-EG-SalmaNeural",  pitch: "-2Hz", rate: "+3%", gender: "f" },   // مس نجلاء (دافية ومشجعة)
    f2: { edge_voice: "ar-EG-SalmaNeural",  pitch: "+18Hz", rate: "+12%", gender: "f" }, // مس فيفي (خفيفة الدم)
    f3: { edge_voice: "ar-SA-ZariyahNeural",pitch: "-14Hz", rate: "-6%", gender: "f" },  // طنط سوسو (حنونة وهادية)
    f4: { edge_voice: "ar-AE-FatimaNeural", pitch: "+12Hz", rate: "+15%", gender: "f" }, // مس دودو (نشيطة ومتحمسة)
  };
  // Distinct student voice pool so YOU, your friend, and EVERY classmate sound completely different!
  const STUDENT_VOICES = [
    { edge_voice: "ar-AE-HamdanNeural", pitch: "+10Hz", rate: "+12%", gender: "m" },
    { edge_voice: "ar-LB-RamiNeural",   pitch: "+14Hz", rate: "+10%", gender: "m" },
    { edge_voice: "ar-JO-TaimNeural",   pitch: "+18Hz", rate: "+14%", gender: "m" },
    { edge_voice: "ar-SA-HamedNeural",  pitch: "+8Hz",  rate: "+13%", gender: "m" },
    { edge_voice: "ar-JO-SanaNeural",   pitch: "+6Hz",  rate: "+10%", gender: "f" },
    { edge_voice: "ar-LB-LaylaNeural",  pitch: "+8Hz",  rate: "+11%", gender: "f" },
    { edge_voice: "ar-AE-FatimaNeural", pitch: "-6Hz",  rate: "+8%",  gender: "f" },
    { edge_voice: "ar-EG-ShakirNeural", pitch: "+24Hz", rate: "+18%", gender: "m" },
    { edge_voice: "ar-EG-SalmaNeural",  pitch: "-12Hz", rate: "+6%",  gender: "f" },
    { edge_voice: "ar-SA-ZariyahNeural",pitch: "+14Hz", rate: "+10%", gender: "f" },
  ];
  function getTeacherVoice(tch) {
    if (tch && TEACHER_VOICES[tch.id]) return TEACHER_VOICES[tch.id];
    return (tch && tch.gender === "f") ? TEACHER_VOICES.f1 : TEACHER_VOICES.m1;
  }
  function getStudentVoice(userObj) {
    const seed = String((userObj && (userObj.user_id || userObj.id || userObj.username)) || "me");
    let h = 0;
    for (let i = 0; i < seed.length; i++) h = ((h * 31) + seed.charCodeAt(i)) >>> 0;
    return STUDENT_VOICES[h % STUDENT_VOICES.length];
  }

  // Ultra-fast in-memory audio cache
  const audioCache = new Map();
  let _centerAudio = null;

  async function fetchTtsUrl(text, voiceProfile = null) {
    const clean = String(text || "").trim().slice(0, 220);
    if (!clean) return null;
    const vp = voiceProfile || TEACHER_VOICES.m1;
    const lang = V.lang === "en" ? "en" : "ar";
    const key = `${vp.edge_voice}|${vp.rate}|${vp.pitch}|${lang}|${clean}`;
    if (audioCache.has(key)) return audioCache.get(key);
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 5000);
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ctrl.signal,
        body: JSON.stringify({
          text: clean,
          lang,
          gender: vp.gender || "m",
          edge_voice: vp.edge_voice,
          rate: vp.rate,
          pitch: vp.pitch,
        }),
      });
      clearTimeout(timer);
      if (!res.ok) return null;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      if (audioCache.size > 100) audioCache.delete(audioCache.keys().next().value);
      audioCache.set(key, url);
      return url;
    } catch (e) { return null; }
  }

  let _teacherAudio = null;
  function unlockAudio() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) { const ac = new AC(); ac.resume && ac.resume(); }
    } catch (e) {}
  }
  async function speakCenter(text, voiceProfile = null, onState = null, isTeacherCh = false) {
    const clean = String(text || "").trim().slice(0, 240);
    if (!clean) { if (onState) onState(false); return; }
    const url = await fetchTtsUrl(clean, voiceProfile);
    if (url) {
      if (isTeacherCh) {
        if (_teacherAudio) { try { _teacherAudio.pause(); } catch (e) {} }
      } else {
        if (_centerAudio) { try { _centerAudio.pause(); } catch (e) {} }
      if (_teacherAudio) { try { _teacherAudio.pause(); } catch (e) {} }
      }
      const a = new Audio(url);
      a.volume = 1.0;
      if (isTeacherCh) _teacherAudio = a; else _centerAudio = a;
      if (onState) onState(true);
      const done = () => {
        if (onState) onState(false);
        if (isTeacherCh && _teacherAudio === a) _teacherAudio = null;
        if (!isTeacherCh && _centerAudio === a) _centerAudio = null;
      };
      a.onended = done;
      a.onerror = () => { done(); fallbackWebSpeech(clean, voiceProfile); };
      a.play().catch(() => { done(); fallbackWebSpeech(clean, voiceProfile); });
      return;
    }
    fallbackWebSpeech(clean, voiceProfile, onState);
  }
  function fallbackWebSpeech(text, voiceProfile = null, onState = null) {
    try {
      if (!("speechSynthesis" in window)) { if (onState) onState(false); return; }
      const u = new SpeechSynthesisUtterance(text);
      u.lang = V.lang === "en" ? "en-US" : "ar-EG";
      u.rate = 1.0;
      u.onend = () => { if (onState) onState(false); };
      u.onerror = () => { if (onState) onState(false); };
      if (onState) onState(true);
      window.speechSynthesis.speak(u);
    } catch (e) { if (onState) onState(false); }
  }

  // Render the REAL classroom teacher from V.TEACHERS using Classroom.prototype.drawTeacher!
  function drawRealTeacher(ctx, sx, sy, scale, tchObj, state, t) {
    if (window.V && V.Classroom && V.Classroom.prototype.drawTeacher && tchObj) {
      const stub = Object.create(V.Classroom.prototype);
      stub._look = tchObj.look;
      stub.look = tchObj.look;
      stub.teacher = tchObj;
      stub.T = {
        x: 0, y: 0, s: 1,
        turn: state.turning ? 1 : 0, // 0 = facing students explaining, 1 = turned ONLY when writing!
        vis: 1, walk: 0, walking: false,
        mouth: state.talking ? (0.28 + Math.abs(Math.sin(t * 14)) * 0.48) : 0.08,
        wide: 0.52, talking: !!state.talking,
        blink: (Math.sin(t * 0.9) > 0.985) ? 1 : 0,
        brow: state.scolding ? -0.65 : 0.14,
        smile: state.scolding ? -0.35 : 0.62,
        laugh: 0, tilt: state.talking ? Math.sin(t * 3.1) * 0.045 : 0,
        bounce: state.talking ? Math.abs(Math.sin(t * 5.2)) * 2.2 : 0,
        R: { x: state.turning ? 78 : (state.talking ? 68 + Math.sin(t * 4) * 8 : 62), y: state.turning ? -245 : (state.talking ? -206 + Math.cos(t * 3.5) * 6 : -198) },
        L: { x: -58, y: state.talking ? -188 + Math.sin(t * 3) * 5 : -178 },
        Rt: { x: 0, y: 0 }, Lt: { x: 0, y: 0 },
        held: null, penColor: "cyan", hasPen: !!state.turning,
        look: { x: 0, y: 0 },
      };
      stub.writing = null; stub.cursor = null;
      stub.cup = { onTable: false, steam: 0 }; stub.case_ = { onTable: false };

      ctx.save();
      ctx.translate(sx, sy);
      // Soft floor ambient contact shadow
      const shg = ctx.createRadialGradient(0, 2, 4 * scale, 0, 2, 46 * scale);
      shg.addColorStop(0, "rgba(0,0,0,0.48)");
      shg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = shg;
      ctx.beginPath(); ctx.ellipse(0, 2, 46 * scale, 13 * scale, 0, 0, Math.PI * 2); ctx.fill();

      ctx.save();
      ctx.scale(scale * 0.44, scale * 0.44);
      stub.drawTeacher(ctx, t);
      ctx.restore();

      const label = `👨‍🏫 ${tchObj.ar || tchObj.name || "المستر"}`;
      ctx.font = `800 ${Math.max(10, Math.round(11.5 * scale))}px Cairo, sans-serif`;
      const tw = ctx.measureText(label).width + 20;
      const ny = -148 * scale;
      ctx.fillStyle = state.scolding ? "rgba(239,68,68,0.95)" : "rgba(14,165,233,0.94)";
      ctx.shadowColor = state.scolding ? "#ef4444" : "#00f0ff";
      ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.roundRect(-tw / 2, ny - 12, tw, 24, 12); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(label, 0, ny);
      if (state.bubbleText) {
        const bt = state.bubbleText.slice(0, 56);
        ctx.font = `700 ${Math.max(10, Math.round(11 * scale))}px Cairo, sans-serif`;
        const bw = Math.min(280, ctx.measureText(bt).width + 24);
        ctx.fillStyle = "rgba(8,14,32,0.94)";
        ctx.strokeStyle = state.scolding ? "#ef4444" : "#00f0ff";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(-bw / 2, ny - 48, bw, 30, 12); ctx.fill(); ctx.stroke();
        ctx.fillStyle = state.scolding ? "#fecaca" : "#e0f2fe";
        ctx.fillText(bt, 0, ny - 33);
      }
      ctx.restore();
      return { x: sx, y: sy - 70 * scale, r: 44 * scale };
    }
    return { x: sx, y: sy - 60 * scale, r: 34 * scale };
  }

  // Smooth stylized friend / classmate avatar with shadow, walking bob & live speech bubble!
  function drawStudentAvatar(ctx, sx, sy, scale, m, t) {
    const av = m.avatar || {};
    const skin = av.skin || "#e8b892";
    const outfit = av.outfitColor || "#38bdf8";
    const hair = av.hairColor || "#1f1916";
    const bob = m.walking ? Math.abs(Math.sin(t * 10 + (m.user_id || 1))) * 5 * scale : Math.sin(t * 2.2 + (m.user_id || 1)) * 1.5 * scale;
    const jumpOff = (m.y || 0) * 42 * scale;
    const sitDrop = m.sitting ? 14 * scale : 0;

    ctx.save();
    ctx.translate(sx, sy);
    // Floor shadow
    ctx.fillStyle = "rgba(0,0,0,0.36)";
    ctx.beginPath(); ctx.ellipse(0, 2, 24 * scale, 7 * scale, 0, 0, Math.PI * 2); ctx.fill();

    ctx.translate(0, -bob - jumpOff + sitDrop);
    // Legs
    ctx.fillStyle = "#1e293b";
    ctx.beginPath(); ctx.roundRect(-13 * scale, -34 * scale, 10 * scale, 34 * scale, 5 * scale); ctx.fill();
    ctx.beginPath(); ctx.roundRect(3 * scale, -34 * scale, 10 * scale, 34 * scale, 5 * scale); ctx.fill();
    // Jacket/hoodie body with subtle gradient
    const bg = ctx.createLinearGradient(0, -76 * scale, 0, -32 * scale);
    bg.addColorStop(0, outfit); bg.addColorStop(1, "#0f172a");
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.roundRect(-20 * scale, -76 * scale, 40 * scale, 44 * scale, 11 * scale); ctx.fill();
    // Head
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(0, -92 * scale, 15 * scale, 0, Math.PI * 2); ctx.fill();
    // Hair or hijab
    if (av.hair === "hijab") {
      ctx.fillStyle = outfit;
      ctx.beginPath(); ctx.arc(0, -94 * scale, 16.5 * scale, Math.PI, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = hair;
      ctx.beginPath(); ctx.arc(0, -96 * scale, 15.5 * scale, Math.PI, Math.PI * 2); ctx.fill();
    }
    // Eyes
    ctx.fillStyle = "#0f172a";
    ctx.beginPath(); ctx.arc(-5 * scale, -92 * scale, 1.9 * scale, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(5 * scale, -92 * scale, 1.9 * scale, 0, Math.PI * 2); ctx.fill();

    // Name tag + device
    const label = `${m.device === "pc" ? "💻" : "📱"} ${m.username || "طالب"}`;
    ctx.font = `800 ${Math.max(9.5, Math.round(10.5 * scale))}px Cairo, sans-serif`;
    const tw = ctx.measureText(label).width + 16;
    const ny = -120 * scale;
    ctx.fillStyle = "rgba(15,23,42,0.88)";
    ctx.strokeStyle = "rgba(56,189,248,0.65)";
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.roundRect(-tw / 2, ny - 10, tw, 20, 9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#e0f2fe";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(label, 0, ny);

    // Friend live speech bubble
    if (m.last_msg && (Date.now() / 1000 - (m.last_msg_ts || 0)) < 7) {
      const bt = String(m.last_msg).slice(0, 42);
      const bw = Math.min(220, ctx.measureText(bt).width + 18);
      ctx.fillStyle = "rgba(16,185,129,0.95)";
      ctx.beginPath(); ctx.roundRect(-bw / 2, ny - 38, bw, 22, 10); ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.fillText(bt, 0, ny - 27);
    }
    ctx.restore();
    return { x: sx, y: sy - 58 * scale, r: 30 * scale };
  }

  V.openCenter = function (opts = {}) {
    const server = opts.server || {
      id: 0, name: "سنتر VOLTAGE الرئيسي", teacher_name: "أستاذ كريم",
      subject: "عربي", max_students: 25, code: "LIVE",
    };
    const realTeachers = (window.V && V.TEACHERS && V.TEACHERS.length) ? V.TEACHERS : [{ id: "karim", ar: server.teacher_name || "أستاذ كريم" }];
    const matchedTeacher = realTeachers.find(t => t.id === server.teacher_id || t.ar === server.teacher_name || t.en === server.teacher_name) || realTeachers[0];
    const me = opts.user || {
      id: 0, username: (V.name && V.name()) || "طالب", role: "student",
      device: /android|iphone|ipad|mobile/i.test(navigator.userAgent) ? "phone" : "pc",
      avatar: { gender: "m", skin: "#e8b892", outfitColor: "#0ea5e9" },
    };
    const isOnline = !!(opts.server && opts.server.id && V.onlineToken);
    const canTeach = me.role === "teacher" || me.role === "admin" || (opts.server && opts.server.owner_id === me.id);
    const script = EXPLAIN_MAP[server.subject] || EXPLAIN_MAP["عربي"];
    const teacherVoice = getTeacherVoice(matchedTeacher);
    const myVoice = getStudentVoice(me);
    const aiHist = [];

    const wrap = document.createElement("div");
    wrap.id = "vCenterOverlay";
    wrap.style.cssText = "position:fixed;inset:0;z-index:990;background:#050914;display:flex;flex-direction:column;overflow:hidden;font-family:Cairo,system-ui,sans-serif;direction:rtl";
    wrap.innerHTML = `
      <style>
        .vc-pill{border:1px solid rgba(56,189,248,.48);border-radius:14px;padding:7px 12px;font-weight:800;font-size:12.5px;color:#fff;cursor:pointer;display:inline-flex;align-items:center;gap:5px;box-shadow:0 4px 18px rgba(0,0,0,.4);transition:transform .12s,box-shadow .18s;backdrop-filter:blur(6px)}
        .vc-pill:active{transform:scale(.93)}
        .vc-mc-btn{border:1px solid rgba(0,240,255,.32);border-radius:10px;background:rgba(15,23,42,.9);color:#e0f2fe;font-weight:800;font-size:14px;padding:8px 0;cursor:pointer}
        .vc-mc-btn:active{background:rgba(0,240,255,.28)}
        .vc-mc-op{background:rgba(14,165,233,.28);border-color:rgba(0,240,255,.55);color:#7ef9ff}
      </style>
      <!-- Neon Top HUD -->
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;background:linear-gradient(90deg,rgba(6,11,26,.96),rgba(13,27,58,.92));border-bottom:1.5px solid rgba(0,240,255,.4);box-shadow:0 4px 24px rgba(0,240,255,.15);z-index:5;flex-wrap:wrap">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <button id="vcExit" class="vc-pill" style="background:linear-gradient(135deg,#ef4444,#b91c1c);border-color:#fca5a5">✕ ${L("خروج", "Exit")}</button>
          <strong style="color:#7ef9ff;font-size:14px;text-shadow:0 0 12px rgba(0,240,255,.55)">⚡ ${esc(server.name)}</strong>
          <span style="color:#cbd5e1;font-size:12px">${esc(matchedTeacher.ar || server.teacher_name)} • ${esc(server.subject)} • <b style="color:#fde047">${esc(server.code)}</b></span>
          <span id="vcCount" style="background:rgba(0,240,255,.16);color:#7ef9ff;border:1px solid rgba(0,240,255,.45);border-radius:99px;padding:2px 10px;font-size:11.5px;font-weight:800">1/${server.max_students || 25}</span>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
          <span id="vcStrikes" style="color:#fbbf24;font-size:12px;font-weight:900"></span>
          <button id="vcFullBtn" class="vc-pill" title="${L("تكبير بالعرض", "Fullscreen Landscape")}" style="background:linear-gradient(135deg,#7c3aed,#4c1d95);border-color:#c4b5fd">⛶ ${L("بالعرض", "Landscape")}</button>
        </div>
      </div>

      <div style="position:relative;flex:1;overflow:hidden">
        <canvas id="vcCanvas" style="width:100%;height:100%;display:block;touch-action:none"></canvas>

        <!-- Basic-School-style Neon Loading Bar -->
        <div id="vcLoader" style="position:absolute;inset:0;z-index:20;background:radial-gradient(circle at center,#0f2245,#050914);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;padding:20px">
          <div style="font-size:40px;filter:drop-shadow(0 0 20px #00f0ff)">⚡🏫</div>
          <div style="color:#7ef9ff;font-size:21px;font-weight:900">${L("جاري تجهيز سنتر VOLTAGE...", "Preparing VOLTAGE Center...")}</div>
          <div style="color:#cbd5e1;font-size:13px">${L("تجهيز القاعة، المستر، وصوت edge السريع...", "Loading room, teacher & fast edge audio...")}</div>
          <div style="width:min(82%,320px);height:11px;border-radius:99px;background:rgba(255,255,255,.12);overflow:hidden;border:1px solid rgba(0,240,255,.4)">
            <i id="vcLoadBar" style="display:block;height:100%;width:15%;background:linear-gradient(90deg,#00f0ff,#38f59a,#fde047);transition:width .25s"></i>
          </div>
          <strong id="vcLoadPct" style="color:#7ef9ff;font-size:22px">15%</strong>
          <button id="vcStartLessonBtn" class="vc-pill" style="display:none;margin-top:8px;padding:12px 26px;font-size:16px;background:linear-gradient(135deg,#10b981,#059669);border-color:#6ee7b7;box-shadow:0 0 28px rgba(16,185,129,.55)">⚡ ${L("ادخل الحصة وابدأ الشرح", "Enter Class & Start Lesson")}</button>
        </div>

        <!-- Teacher Reaction Banner -->
        <div id="vcTeacherToast" style="position:absolute;top:14px;left:50%;transform:translateX(-50%);background:rgba(6,12,28,.94);color:#fef08a;border:1.5px solid #00f0ff;border-radius:14px;padding:9px 18px;font-weight:800;font-size:13.5px;display:none;z-index:8;max-width:92%;text-align:center;box-shadow:0 0 28px rgba(0,240,255,.35)"></div>

        <!-- Compact Floating Mini VOLTAGE Calculator -->
        <div id="vcMiniCalc" style="display:none;position:absolute;top:64px;left:14px;width:214px;background:linear-gradient(155deg,rgba(7,15,34,.96),rgba(15,28,58,.96));border:1.5px solid #00f0ff;border-radius:18px;padding:10px;z-index:10;box-shadow:0 0 30px rgba(0,240,255,.32)">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
            <strong style="color:#7ef9ff;font-size:12px">⚡ VOLTAGE Mini</strong>
            <button id="vcMcClose" style="border:none;background:rgba(255,255,255,.1);color:#fff;border-radius:8px;width:24px;height:24px;cursor:pointer;font-weight:900">✕</button>
          </div>
          <input id="vcMcDisp" readonly value="0" style="width:100%;box-sizing:border-box;border:1px solid rgba(0,240,255,.45);border-radius:10px;padding:7px 9px;background:#040a18;color:#7ef9ff;font-size:18px;font-weight:900;text-align:left;direction:ltr;margin-bottom:7px;font-family:monospace">
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:5px">
            <button class="vc-mc-btn vc-mc-op" data-mc="C">C</button>
            <button class="vc-mc-btn vc-mc-op" data-mc="√">√</button>
            <button class="vc-mc-btn vc-mc-op" data-mc="%">%</button>
            <button class="vc-mc-btn vc-mc-op" data-mc="/">÷</button>
            <button class="vc-mc-btn" data-mc="7">7</button>
            <button class="vc-mc-btn" data-mc="8">8</button>
            <button class="vc-mc-btn" data-mc="9">9</button>
            <button class="vc-mc-btn vc-mc-op" data-mc="*">×</button>
            <button class="vc-mc-btn" data-mc="4">4</button>
            <button class="vc-mc-btn" data-mc="5">5</button>
            <button class="vc-mc-btn" data-mc="6">6</button>
            <button class="vc-mc-btn vc-mc-op" data-mc="-">−</button>
            <button class="vc-mc-btn" data-mc="1">1</button>
            <button class="vc-mc-btn" data-mc="2">2</button>
            <button class="vc-mc-btn" data-mc="3">3</button>
            <button class="vc-mc-btn vc-mc-op" data-mc="+">+</button>
            <button class="vc-mc-btn" data-mc="0" style="grid-column:span 2">0</button>
            <button class="vc-mc-btn" data-mc=".">.</button>
            <button class="vc-mc-btn" data-mc="=" style="background:linear-gradient(135deg,#00f0ff,#0284c7);color:#041022">=</button>
          </div>
        </div>

        <!-- Interactive Teacher EDU AI Voice Panel (opens when you tap the Teacher!) -->
        <div id="vcTeacherChat" style="display:none;position:absolute;top:64px;right:14px;width:min(330px,88vw);background:linear-gradient(155deg,rgba(7,15,34,.97),rgba(16,32,68,.96));border:2px solid #00f0ff;border-radius:20px;padding:12px;z-index:11;box-shadow:0 0 36px rgba(0,240,255,.38)">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px">
            <strong id="vcTchTitle" style="color:#7ef9ff;font-size:14px">👨‍🏫 ${esc(matchedTeacher.ar || server.teacher_name)} — مباشر</strong>
            <button id="vcTchClose" style="border:none;background:rgba(255,255,255,.12);color:#fff;border-radius:8px;width:26px;height:26px;cursor:pointer;font-weight:900">✕</button>
          </div>
          <div id="vcTchMsgs" style="max-height:170px;overflow-y:auto;display:grid;gap:6px;margin-bottom:9px;font-size:12.5px"></div>
          <div style="display:flex;gap:6px;align-items:center">
            <button id="vcTchMic" class="vc-pill" style="background:linear-gradient(135deg,#10b981,#047857);border-color:#6ee7b7;padding:7px 11px">🎙️</button>
            <input id="vcTchIn" placeholder="${L("اسأل المستر بصوتك أو اكتب...", "Speak or ask teacher...")}" style="flex:1;min-width:60px;background:rgba(4,10,24,.9);border:1px solid rgba(0,240,255,.45);border-radius:10px;padding:7px 9px;color:#fff;outline:none;font-family:Cairo,sans-serif;font-size:12.5px">
            <button id="vcTchSend" class="vc-pill" style="background:linear-gradient(135deg,#0ea5e9,#0369a1);padding:7px 11px">➤</button>
          </div>
        </div>

        <!-- Bottom Friend Chat Bar (appears when you tap a friend!) -->
        <div id="vcTalkBar" style="display:flex;position:absolute;bottom:18px;left:50%;transform:translateX(-50%);flex-direction:column;gap:5px;background:rgba(6,12,28,.92);border:1.5px solid #00f0ff;border-radius:16px;padding:7px 10px;z-index:9;width:min(380px,60vw);box-shadow:0 0 26px rgba(0,240,255,.28)">
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:#7ef9ff">
            <span id="vcTalkTarget">📢 ${L("اتكلم في الحصة (نادي على المستر أو صاحبك)", "Speak out loud in class")}</span>
            <div style="display:flex;gap:6px;align-items:center">
              <button id="vcKickTarget" style="display:none;border:none;background:#ef4444;color:#fff;border-radius:8px;padding:2px 7px;font-size:10.5px;font-weight:800;cursor:pointer">طرد</button>
              <button id="vcTalkClose" style="border:none;background:rgba(255,255,255,.12);color:#fff;border-radius:6px;padding:1px 6px;font-size:11px;cursor:pointer">✕</button>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:6px">
            <button id="vcMicBtn" class="vc-pill" title="${L("اتكلم بالمايك", "Speak with mic")}" style="background:linear-gradient(135deg,#10b981,#047857);border-color:#6ee7b7;padding:6px 10px">🎙️</button>
            <input id="vcChatIn" placeholder="${L("نادي على المستر أو اتكلم في الحصة...", "Call teacher or shout in class...")}" style="flex:1;min-width:60px;background:transparent;border:none;outline:none;color:#fff;font-family:Cairo,sans-serif;font-size:13px">
            <button id="vcChatSend" class="vc-pill" style="background:linear-gradient(135deg,#0ea5e9,#0369a1);padding:6px 11px">➤</button>
          </div>
        </div>

        <!-- Mobile Neon Analog Joystick -->
        <div id="vcJoyWrap" style="position:absolute;bottom:18px;right:16px;width:108px;height:108px;border-radius:50%;background:radial-gradient(circle,rgba(0,240,255,.12),rgba(8,14,32,.72));border:2px solid rgba(0,240,255,.65);box-shadow:0 0 22px rgba(0,240,255,.28);touch-action:none;z-index:7;display:flex;align-items:center;justify-content:center">
          <div id="vcJoyKnob" style="width:44px;height:44px;border-radius:50%;background:radial-gradient(circle at 30% 30%,#e0f2fe,#00f0ff,#0284c7);box-shadow:0 0 18px rgba(0,240,255,.75)"></div>
        </div>

        <!-- Sleek Action Pills -->
        <div style="position:absolute;bottom:18px;left:14px;display:grid;grid-template-columns:repeat(2,auto);gap:7px;z-index:7">
          <button id="vcJump" class="vc-pill" style="background:linear-gradient(135deg,#0ea5e9,#0369a1);border-color:#7dd3fc">⬆️ ${L("نط", "Jump")}</button>
          <button id="vcSit" class="vc-pill" style="background:linear-gradient(135deg,#8b5cf6,#6d28d9);border-color:#c4b5fd">🪑 ${L("اقعد", "Sit")}</button>
          <button id="vcCalcBtn" class="vc-pill" style="background:linear-gradient(135deg,#f59e0b,#b45309);border-color:#fde68a">🧮 ${L("الآلة", "Calc")}</button>
          <button id="vcDoorBtn" class="vc-pill" style="background:linear-gradient(135deg,#10b981,#047857);border-color:#6ee7b7">🚪 ${L("الباب", "Door")}</button>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);

    const cv = wrap.querySelector("#vcCanvas");
    const ctx = cv.getContext("2d");
    const toastEl = wrap.querySelector("#vcTeacherToast");
    let destroyed = false, raf = 0, syncTimer = 0;

    // Player starts right outside the entrance door
    const player = {
      x: 0, z: 6.1, yaw: Math.PI, y: 0, vy: 0,
      jumping: false, sitting: false, walking: false,
      entered: false, strikes: 0, walkPhase: 0,
      lastScoldTs: 0, lastBumpTs: 0, lastMoveCommentTs: 0,
      movingWhileExplainMs: 0,
    };
    let lessonIdx = 0;
    let boardText = server.board_text || `${server.name}\n• ${script[0]}`;
    let doorOpen = 0, remoteMembers = [], clickableHits = [], lastSpokenSay = "";
    const spokenSeen = {};
    const smoothPos = {}; // smooth interpolation map for friends!

    const lessonTopic = (server.name && !/رئيسي|main/i.test(server.name)) ? `${server.subject} — درس: ${server.name}` : server.subject;
    const friendWarnTs = {};
    const tState = {
      x: 0, z: -4.2,
      talking: false, turning: false, scolding: false, scoldUntil: 0,
      bubbleText: "", bubbleUntil: 0, writeUntil: 0,
      nextExplainTs: Date.now() + 3000,
      explainingBusy: false,
      focusedOnUser: false, // true when student tapped teacher to talk!
    };

    function teacherSay(msg, addStrike = false, force = false) {
      const now = Date.now();
      if (!force && now - player.lastScoldTs < 2800 && !addStrike) return;
      player.lastScoldTs = now;
      tState.turning = false; // ALWAYS face students while explaining/reacting!
      tState.bubbleText = msg;
      tState.bubbleUntil = now + 5200;
      tState.scolding = addStrike;
      tState.scoldUntil = addStrike ? now + 2600 : 0;
      toastEl.textContent = `👨‍🏫 ${matchedTeacher.ar || server.teacher_name}: "${msg}"`;
      toastEl.style.display = "block";
      setTimeout(() => { if (!destroyed && toastEl.textContent.includes(msg)) toastEl.style.display = "none"; }, 5300);
      speakCenter(msg, teacherVoice, on => { tState.talking = on; }, true);
      if (addStrike) {
        player.strikes++;
        const st = wrap.querySelector("#vcStrikes");
        if (st) st.textContent = `⚠️ ${player.strikes}/3`;
        if (player.strikes >= 3) {
          setTimeout(() => {
            if (destroyed) return;
            alert(L("المستر طردك برا الحصة بسبب الشغب المتكرر!", "Teacher kicked you out for repeated disruption!"));
            cleanup();
          }, 1800);
        }
      }
    }

    function liveStudentStateText() {
      if (player.jumping) return "الطالب بينط في الفصل";
      if (player.walking && !player.sitting) return "الطالب واقف وبيلف في الفصل";
      if (wrap.querySelector("#vcMiniCalc").style.display === "block") return "الطالب فاتح الآلة الحاسبة";
      if (player.sitting) return "الطالب قاعد في مكانه ومركز";
      if (!player.entered) return "الطالب لسه بره باب السنتر";
      return "الطالب واقف في الفصل";
    }

    async function explainNextPoint() {
      if (tState.explainingBusy || tState.focusedOnUser || destroyed) return;
      tState.explainingBusy = true;
      const sl = lessonSlides[lessonIdx % lessonSlides.length];
      lessonIdx++;
      // Teacher turns to the board to write the clean Basic-School heading & bullets!
      tState.turning = true;
      tState.writeUntil = Date.now() + 1800;
      boardText = [`⚡ ${sl.heading}`, ...sl.bullets].join("\n");
      // Pre-warm next slide audio in the background so transitions are instant!
      const nextSl = lessonSlides[lessonIdx % lessonSlides.length];
      if (nextSl) fetchTtsUrl(nextSl.speak, teacherVoice).catch(() => {});
      tState.nextExplainTs = Date.now() + 11500;
      setTimeout(() => {
        tState.explainingBusy = false;
        if (tState.focusedOnUser || destroyed) return;
        teacherSay(sl.speak, false, true);
      }, 1200);
    }

    // Teacher hears what student said and replies intelligently!
    async function teacherRespondToStudent(text) {
      const clean = String(text || "").trim();
      if (!clean) return;
      // Quick instant local reaction for common phrases
      if (/السلام|سلام|ازيك|اهلا|أهلاً|صباح|مساء/i.test(clean)) {
        teacherSay(`أهلاً يا ${me.username}! نورت الحصة، ركّز معايا.`, false, true);
        return;
      }
      if (/عيد|مش فاهم|مفهمتش|تاني|اشرح/i.test(clean)) {
        const cur = script[Math.max(0, (lessonIdx - 1) % script.length)];
        teacherSay(`حاضر يا بطل هبسطهالك: ${cur}`, false, true);
        return;
      }
      if (/حمام|اطلع|أطلع|خارج|استأذن/i.test(clean)) {
        teacherSay("اتفضل دقيقة واحدة وارجع بسرعة عشان متفوتكش النقطة الجاية.", false, true);
        return;
      }
      if (/شكرا|شكراً|تمام|فهمت|عاش/i.test(clean)) {
        teacherSay(`شاطر يا ${me.username}! كمل بنفس التركيز ده.`, false, true);
        return;
      }
      // Ask Groq backend (/api/chat) for a REAL teacher reply that sees what the student is doing!
      const tchMsgs = wrap.querySelector("#vcTchMsgs");
      const appendTchLine = (who, txt, isT) => {
        if (!tchMsgs) return;
        const div = document.createElement("div");
        div.style.cssText = `padding:6px 10px;border-radius:10px;background:${isT ? "rgba(0,240,255,.15)" : "rgba(16,185,129,.2)"};color:#e0f2fe;border:1px solid ${isT ? "rgba(0,240,255,.35)" : "rgba(16,185,129,.4)"}`;
        div.innerHTML = `<b>${esc(who)}:</b> ${esc(txt)}`;
        tchMsgs.appendChild(div);
        tchMsgs.scrollTop = tchMsgs.scrollHeight;
      };
      appendTchLine(me.username, clean, false);
      aiHist.push({ role: "user", text: `أنت ${matchedTeacher.ar || server.teacher_name} (${matchedTeacher.dAr || "مدرس مصري ودود"}) بتشرح ${server.subject} في سنتر تعليمي. حالة الطالب ${me.username} الآن: ${liveStudentStateText()}. الطالب قالك: "${clean}". رد عليه بالعامية المصرية في جملة أو جملتين قصار من غير نجوم أو ماركداون.` });
      try {
        const r = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: "edu", messages: aiHist.slice(-8) }),
        });
        if (r.ok) {
          const d = await r.json();
          const ans = String(d.reply || "").replace(/[*#_`]/g, "").trim().slice(0, 210);
          if (ans) {
            aiHist.push({ role: "model", text: ans });
            appendTchLine(matchedTeacher.ar || "المستر", ans, true);
            teacherSay(ans, false, true);
            return;
          }
        }
      } catch (e) {}
      const fallback = `سمعتك يا ${me.username}! نقطة حلوة، ركّز معايا في الشرح.`;
      appendTchLine(matchedTeacher.ar || "المستر", fallback, true);
      teacherSay(fallback, false, true);
    }

    // Build REAL Basic-School structured lesson slides via /api/explain (same engine as Basic School!)
    const SUBJ_ID_MAP = { "عربي": "arabic", "إنجليزي": "english", "رياضيات": "math", "علوم": "science", "دراسات": "social", "تكنولوجيا": "ict", "فيزياء": "physics", "كيمياء": "chemistry" };
    let lessonSlides = script.map((ln, i) => ({
      heading: `${server.subject} — نقطة ${i + 1}`,
      bullets: [ln.slice(0, 56)],
      speak: ln,
    }));

    (async () => {
      const bar = wrap.querySelector("#vcLoadBar"), pct = wrap.querySelector("#vcLoadPct");
      const startBtn = wrap.querySelector("#vcStartLessonBtn");
      if (bar) bar.style.width = "35%";
      if (pct) pct.textContent = "35%";

      try {
        const expPromise = fetch("/api/explain", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subject: SUBJ_ID_MAP[server.subject] || "arabic", lesson: lessonTopic }),
        }).then(r => r.ok ? r.json() : null).catch(() => null);

        const expData = await Promise.race([expPromise, new Promise(res => setTimeout(() => res(null), 9000))]);
        if (expData && Array.isArray(expData.sections) && expData.sections.length) {
          const built = [];
          if (expData.hook) {
            built.push({
              heading: expData.title || lessonTopic,
              bullets: [String(expData.hook).slice(0, 58)],
              speak: String(expData.hook).slice(0, 210),
            });
          }
          expData.sections.forEach(sec => {
            const bl = Array.isArray(sec.bullets) && sec.bullets.length
              ? sec.bullets.slice(0, 4).map(b => "• " + String(b).slice(0, 54))
              : [String(sec.text || "").slice(0, 58)];
            const spk = [sec.heading, String(sec.text || "").slice(0, 150), sec.example ? "مثال: " + String(sec.example).slice(0, 75) : ""].filter(Boolean).join(". ").slice(0, 220);
            built.push({ heading: String(sec.heading || lessonTopic).slice(0, 48), bullets: bl, speak: spk });
          });
          if (built.length) lessonSlides = built;
        }
      } catch (e) {}

      if (bar) bar.style.width = "75%";
      if (pct) pct.textContent = "75%";
      await Promise.race([
        fetchTtsUrl(lessonSlides[0].speak, teacherVoice),
        new Promise(res => setTimeout(res, 2600)),
      ]);
      if (bar) bar.style.width = "100%";
      if (pct) pct.textContent = "100%";
      if (startBtn) {
        startBtn.style.display = "inline-flex";
        startBtn.onclick = () => {
          unlockAudio();
          const loader = wrap.querySelector("#vcLoader");
          if (loader) loader.style.display = "none";
          // Place student INSIDE the room facing the smartboard & teacher right away!
          player.x = 0; player.z = 2.8; player.yaw = Math.PI; player.entered = true; doorOpen = 1;
          lessonIdx = 0;
          explainNextPoint(); // Immediately writes slide 1 on board & speaks in teacher's unique voice!
        };
      }
    })();

    function resize() {
      const r = cv.parentElement.getBoundingClientRect();
      cv.width = Math.max(320, Math.floor(r.width));
      cv.height = Math.max(240, Math.floor(r.height));
    }
    resize();
    window.addEventListener("resize", resize);

    const keys = {};
    const joy = { x: 0, y: 0, active: false };
    let dragging = false, lastDragX = 0;
    const onKeyDown = e => {
      if (e.target.tagName === "TEXTAREA" || e.target.tagName === "INPUT") return;
      const k = e.key.toLowerCase();
      keys[k] = true;
      if (k === " ") { e.preventDefault(); doJump(); }
      if (k === "f") doSitToggle();
      if (k === "c") toggleMiniCalc();
    };
    const onKeyUp = e => { keys[e.key.toLowerCase()] = false; };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    cv.addEventListener("pointerdown", e => {
      const rect = cv.getBoundingClientRect();
      const px = e.clientX - rect.left, py = e.clientY - rect.top;
      for (const h of clickableHits) {
        if (Math.hypot(px - h.x, py - h.y) <= h.r) { onMemberClick(h.member); return; }
      }
      dragging = true; lastDragX = e.clientX;
    });
    window.addEventListener("pointermove", e => {
      if (!dragging) return;
      player.yaw += (e.clientX - lastDragX) * 0.0055;
      lastDragX = e.clientX;
    });
    window.addEventListener("pointerup", () => { dragging = false; });

    const jWrap = wrap.querySelector("#vcJoyWrap"), jKnob = wrap.querySelector("#vcJoyKnob");
    function setJoy(cx, cy) {
      const r = jWrap.getBoundingClientRect();
      let dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
      const dist = Math.hypot(dx, dy), max = 36;
      if (dist > max) { dx = dx / dist * max; dy = dy / dist * max; }
      joy.x = dx / max; joy.y = dy / max;
      jKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    }
    jWrap.addEventListener("pointerdown", e => { e.stopPropagation(); joy.active = true; jWrap.setPointerCapture(e.pointerId); setJoy(e.clientX, e.clientY); });
    jWrap.addEventListener("pointermove", e => { if (joy.active) setJoy(e.clientX, e.clientY); });
    const endJoy = () => { joy.active = false; joy.x = 0; joy.y = 0; jKnob.style.transform = ""; };
    jWrap.addEventListener("pointerup", endJoy);
    jWrap.addEventListener("pointercancel", endJoy);

    function doJump() {
      if (player.sitting) player.sitting = false;
      if (player.y <= 0.01) {
        player.vy = 5.4; player.jumping = true;
        if (player.entered) teacherSay(L("متنطش يا حبيبي انت في درس مش في ملاهي!", "Stop jumping! You're in class!"), true, true);
      }
    }
    function doSitToggle() {
      if (player.sitting) {
        player.sitting = false;
        if (player.entered) teacherSay(`قمت ليه يا ${me.username}؟ خليك قاعد ركّز!`, false);
        return;
      }
      let nearest = null, best = 2.2;
      for (const d of DESKS) {
        const dist = Math.hypot(player.x - d.x, player.z - d.seatZ);
        if (dist < best) { best = dist; nearest = d; }
      }
      if (nearest) {
        player.x = nearest.x; player.z = nearest.seatZ; player.yaw = Math.PI;
        player.sitting = true; player.movingWhileExplainMs = 0;
        teacherSay(`كده ممتاز يا ${me.username}، ركّز بقى معايا في الشرح!`, false);
      } else {
        V.toast && V.toast(L("قرّب من أي ديسك عشان تقعد عليه.", "Move closer to a desk to sit."));
      }
    }
    function toggleMiniCalc() {
      const mc = wrap.querySelector("#vcMiniCalc");
      const open = mc.style.display === "block";
      mc.style.display = open ? "none" : "block";
      if (!open && player.entered) teacherSay("حلو، استخدم الآلة المصغّرة عشان تتأكد من أرقامك!", false);
    }
    function toggleDoor() {
      doorOpen = doorOpen > 0.5 ? 0 : 1;
      if (doorOpen && !player.entered) {
        player.entered = true;
        teacherSay(`أهلاً يا ${me.username}! نورت السنتر، ادخل اقعد وهبدأ شرح ${lessonTopic} فوراً!`, false, true); tState.nextExplainTs = Date.now() + 4500;
      }
    }

    wrap.querySelector("#vcJump").onclick = doJump;
    wrap.querySelector("#vcSit").onclick = doSitToggle;
    wrap.querySelector("#vcCalcBtn").onclick = toggleMiniCalc;
    wrap.querySelector("#vcDoorBtn").onclick = toggleDoor;
    wrap.querySelector("#vcMcClose").onclick = () => { wrap.querySelector("#vcMiniCalc").style.display = "none"; };

    // Mini VOLTAGE Calculator logic
    let mcExpr = "";
    const mcDisp = wrap.querySelector("#vcMcDisp");
    wrap.querySelectorAll("[data-mc]").forEach(btn => {
      btn.onclick = () => {
        const k = btn.dataset.mc;
        if (k === "C") { mcExpr = ""; mcDisp.value = "0"; return; }
        if (k === "√") {
          try { const v = Function(`"use strict";return (${mcExpr || mcDisp.value || 0})`)(); mcExpr = String(Math.sqrt(Number(v))); mcDisp.value = mcExpr; } catch (e) { mcDisp.value = "Err"; mcExpr = ""; }
          return;
        }
        if (k === "%") {
          try { const v = Function(`"use strict";return (${mcExpr || mcDisp.value || 0})`)(); mcExpr = String(Number(v) / 100); mcDisp.value = mcExpr; } catch (e) { mcDisp.value = "Err"; mcExpr = ""; }
          return;
        }
        if (k === "=") {
          try {
            if (!/^[0-9+\-*/().\s]+$/.test(mcExpr)) return;
            const res = Function(`"use strict";return (${mcExpr})`)();
            mcExpr = String(Number.isFinite(res) ? +res.toFixed(6) : "Err");
            mcDisp.value = mcExpr;
          } catch (e) { mcDisp.value = "Err"; mcExpr = ""; }
          return;
        }
        mcExpr += k;
        mcDisp.value = mcExpr;
      };
    });

    // Live Chat & Voice Input (Teacher hears you & Friend sees/hears you!)
    const chatIn = wrap.querySelector("#vcChatIn");
    const sendChat = () => {
      const val = (chatIn.value || "").trim().slice(0, 180);
      if (!val) return;
      chatIn.value = "";
      lastSpokenSay = activeFriendTarget ? `@${activeFriendTarget.username}: ${val}` : val;
      speakCenter(val, myVoice);

      // Check if the student called the teacher by name or title!
      const tName = (matchedTeacher.ar || server.teacher_name || "").toLowerCase();
      const low = val.toLowerCase();
      const tTokens = tName.split(/\s+/).filter(w => w.length >= 3 && !["الأستاذ", "المستر", "الحاج", "مس", "طنط", "أبو"].includes(w));
      const calledTeacher =
        /(مستر|يا\s*أستاذ|يا\s*استاذ|يا\s*مس|يا\s*حاج|يا\s*أبو|يا\s*ابو|teacher|mr\.|ms\.)/i.test(val) ||
        tTokens.some(tok => low.includes(tok));

      if (calledTeacher) {
        teacherRespondToStudent(val);
        return;
      }

      // Otherwise, if calling someone else or talking loudly during class -> Teacher scolds!
      const calledFriend = activeFriendTarget || remoteMembers.find(m => m.user_id !== me.id && m.username && low.includes(m.username.toLowerCase()));
      if (calledFriend || (/^يا\s+/.test(val.trim()) && player.entered)) {
        const who = calledFriend ? calledFriend.username : "زميلك";
        teacherSay(`بتنادي على ${who} ليه في نص الحصة يا ${me.username}؟ اسكت وركّز في الشرح!`, true, true);
      } else if (player.entered && tState.talking) {
        teacherSay(`هش! مفيش كلام في نص الحصة يا ${me.username}! عايز تسأل ناديني أنا.`, true, true);
      }
    };
    wrap.querySelector("#vcChatSend").onclick = sendChat;
    chatIn.onkeydown = e => { if (e.key === "Enter") sendChat(); };

    // Microphone SpeechRecognition (Arabic Egypt!)
    let rec = null;
    wrap.querySelector("#vcMicBtn").onclick = () => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) { chatIn.focus(); V.toast && V.toast(L("المتصفح مش بيدعم المايك، اكتب في الشات تحت!", "Mic not supported here, type below!")); return; }
      const btn = wrap.querySelector("#vcMicBtn");
      if (rec) { try { rec.stop(); } catch (e) {} rec = null; btn.textContent = "🎙️"; return; }
      rec = new SR();
      rec.lang = V.lang === "en" ? "en-US" : "ar-EG";
      rec.interimResults = false;
      btn.textContent = "🔴";
      rec.onresult = ev => {
        const heard = ev.results[0] && ev.results[0][0] ? ev.results[0][0].transcript : "";
        if (heard) {
          chatIn.value = heard;
          sendChat();
        }
      };
      rec.onerror = () => { btn.textContent = "🎙️"; rec = null; };
      rec.onend = () => { btn.textContent = "🎙️"; rec = null; };
      try { rec.start(); } catch (e) { btn.textContent = "🎙️"; rec = null; }
    };

    // Fullscreen Landscape Toggle
    const fullBtn = wrap.querySelector("#vcFullBtn");
    const syncFullLabel = () => {
      const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
      if (fullBtn) fullBtn.innerHTML = isFs ? `✕ ${L("تصغير", "Exit Full")}` : `⛶ ${L("بالعرض", "Landscape")}`;
      setTimeout(() => { try { window.dispatchEvent(new Event("resize")); } catch (e) {} }, 120);
    };
    const onFsChange = () => syncFullLabel();
    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("webkitfullscreenchange", onFsChange);
    if (fullBtn) {
      fullBtn.onclick = async () => {
        try {
          const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
          if (!isFs) {
            if (wrap.requestFullscreen) await wrap.requestFullscreen();
            else if (wrap.webkitRequestFullscreen) await wrap.webkitRequestFullscreen();
            if (screen.orientation && screen.orientation.lock) screen.orientation.lock("landscape").catch(() => {});
          } else {
            if (document.exitFullscreen) await document.exitFullscreen();
            else if (document.webkitExitFullscreen) await document.webkitExitFullscreen();
            if (screen.orientation && screen.orientation.unlock) { try { screen.orientation.unlock(); } catch (e) {} }
          }
        } catch (e) {}
        syncFullLabel();
      };
    }


    let activeFriendTarget = null;
    const talkBar = wrap.querySelector("#vcTalkBar");
    const talkTargetEl = wrap.querySelector("#vcTalkTarget");
    const kickBtn = wrap.querySelector("#vcKickTarget");
    wrap.querySelector("#vcTalkClose").onclick = () => {
      activeFriendTarget = null;
      talkTargetEl.textContent = `📢 ${L("اتكلم في الحصة (نادي على المستر أو صاحبك)", "Speak out loud in class")}`;
      kickBtn.style.display = "none";
    };
    kickBtn.onclick = () => {
      if (!activeFriendTarget || !isOnline) return;
      fetch(`/api/online/servers/${server.id}/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Auth-Token": V.onlineToken },
        body: JSON.stringify({ x: player.x, z: player.z, yaw: player.yaw, kick_user_id: activeFriendTarget.user_id }),
      }).catch(() => {});
      talkBar.style.display = "none";
      activeFriendTarget = null;
    };

    // Teacher EDU AI modal bindings
    const tchPanel = wrap.querySelector("#vcTeacherChat");
    const tchIn = wrap.querySelector("#vcTchIn");
    wrap.querySelector("#vcTchClose").onclick = () => {
      tchPanel.style.display = "none";
      tState.focusedOnUser = false;
      tState.nextExplainTs = Date.now() + 2800;
    };
    const sendToTeacher = () => {
      const val = (tchIn.value || "").trim().slice(0, 180);
      if (!val) return;
      tchIn.value = "";
      teacherRespondToStudent(val);
    };
    wrap.querySelector("#vcTchSend").onclick = sendToTeacher;
    tchIn.onkeydown = e => { if (e.key === "Enter") sendToTeacher(); };
    let tchRec = null;
    wrap.querySelector("#vcTchMic").onclick = () => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) { tchIn.focus(); return; }
      const b = wrap.querySelector("#vcTchMic");
      if (tchRec) { try { tchRec.stop(); } catch (e) {} tchRec = null; b.textContent = "🎙️"; return; }
      tchRec = new SR();
      tchRec.lang = V.lang === "en" ? "en-US" : "ar-EG";
      tchRec.interimResults = false;
      b.textContent = "🔴";
      tchRec.onresult = ev => {
        const heard = ev.results[0] && ev.results[0][0] ? ev.results[0][0].transcript : "";
        if (heard) { tchIn.value = heard; sendToTeacher(); }
      };
      tchRec.onerror = () => { b.textContent = "🎙️"; tchRec = null; };
      tchRec.onend = () => { b.textContent = "🎙️"; tchRec = null; };
      try { tchRec.start(); } catch (e) { b.textContent = "🎙️"; tchRec = null; }
    };

    function onMemberClick(member) {
      if (member.user_id === -999) {
        tState.focusedOnUser = true;
        tState.turning = false;
        tchPanel.style.display = "block";
        talkBar.style.display = "none";
        teacherSay(`أيوه يا ${me.username}، أنا مركز معاك تماماً! اسألني اللي عايزه.`, false, true);
        setTimeout(() => tchIn.focus(), 60);
        return;
      }
      // Clicking a friend pops up the bottom neon chat bar targeted directly to them!
      activeFriendTarget = member;
      tchPanel.style.display = "none";
      talkTargetEl.textContent = `💬 ${L("إلى", "To")}: ${member.username}`;
      const isMod = me.role === "admin" || me.role === "teacher" || (opts.server && opts.server.owner_id === me.id);
      kickBtn.style.display = isMod ? "inline-block" : "none";
      talkBar.style.display = "flex";
      setTimeout(() => chatIn.focus(), 60);
    }

    function isBlocked(nx, nz) {
      if (nx < ROOM.minX || nx > ROOM.maxX || nz < ROOM.minZ || nz > ROOM.maxZ) return true;
      if ((player.z > ROOM.doorZ && nz <= ROOM.doorZ) || (player.z < ROOM.doorZ && nz >= ROOM.doorZ)) {
        if (Math.abs(nx) > ROOM.doorHalfW || doorOpen < 0.35) return true;
      }
      for (const d of DESKS) {
        if (Math.abs(nx - d.x) < d.w * 0.56 && Math.abs(nz - d.z) < d.d * 0.56) return true;
      }
      if (Math.hypot(nx - tState.x, nz - tState.z) < 0.8) {
        if (Date.now() - player.lastBumpTs > 3200) {
          player.lastBumpTs = Date.now();
          teacherSay(L("حاسب يا ابني خبطت فيا! ارجع مكانك!", "Watch out! You bumped into me!"), true, true);
        }
        return true;
      }
      for (const m of remoteMembers) {
        if (m.user_id !== me.id && Math.hypot(nx - (m.x || 0), nz - (m.z || 0)) < 0.65) {
          if (Date.now() - player.lastBumpTs > 4500) {
            player.lastBumpTs = Date.now();
            teacherSay(`بلاش تزق زميلك ${m.username || ""} يا بطل!`, false);
          }
          return true;
        }
      }
      return false;
    }

    function proj(wx, wy, wz, W, H) {
      const dx = wx - player.x, dz = wz - player.z;
      const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
      const rx = dx * cos - dz * sin, rz = dx * sin + dz * cos;
      if (rz <= 0.22) return null;
      const fov = Math.min(W, H) * 0.94;
      const eyeY = (player.sitting ? 1.06 : 1.54) + player.y;
      return { x: W / 2 + (rx / rz) * fov, y: H * 0.5 - ((wy - eyeY) / rz) * fov, z: rz, s: fov / rz };
    }
    function drawQuad(pts, fill, stroke, lw = 1.5) {
      if (pts.some(p => !p)) return;
      ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    }

    async function doSync() {
      if (!isOnline || destroyed) return;
      const sayNow = lastSpokenSay; lastSpokenSay = "";
      try {
        const res = await fetch(`/api/online/servers/${server.id}/sync`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Auth-Token": V.onlineToken },
          body: JSON.stringify({
            x: +player.x.toFixed(2), y: +player.y.toFixed(2), z: +player.z.toFixed(2),
            yaw: +player.yaw.toFixed(2), jumping: player.jumping, sitting: player.sitting,
            walking: player.walking, writing: false, device: me.device || "phone",
            say: sayNow, board_text: canTeach ? boardText : undefined,
          }),
        });
        const data = await res.json();
        if (data.kicked) { alert(L("تم طردك من الحصة!", "Kicked from class!")); cleanup(); return; }
        if (data.ok) {
          remoteMembers = data.members || [];
          if (!canTeach && data.server && data.server.board_text) boardText = data.server.board_text;
          const cnt = wrap.querySelector("#vcCount");
          if (cnt) cnt.textContent = `${Math.max(1, remoteMembers.length)}/${server.max_students || 25}`;
          for (const m of remoteMembers) {
            if (m.user_id === me.id) continue;
            if (m.last_msg && m.last_msg_ts > (spokenSeen[m.user_id] || 0)) {
              spokenSeen[m.user_id] = m.last_msg_ts;
              speakCenter(m.last_msg, m.role === "teacher" ? teacherVoice : getStudentVoice(m));
            }
            // Teacher actively watches your friend's movements too!
            const nowS = Date.now();
            if (!tState.focusedOnUser && nowS - (friendWarnTs[m.user_id] || 0) > 12000) {
              if (m.jumping) {
                friendWarnTs[m.user_id] = nowS;
                teacherSay(`يا ${m.username} متنطش في الفصل! اقعد ركّز معايا!`, false);
              } else if (m.walking && !m.sitting && tState.talking) {
                friendWarnTs[m.user_id] = nowS;
                teacherSay(`يا ${m.username} بتلف ليه وأنا بشرح؟ ارجع اقعد مكانك!`, false);
              }
            }
          }
        }
      } catch (e) {}
    }
    if (isOnline) { doSync(); syncTimer = setInterval(doSync, 700); }

    let lastT = performance.now();
    function frame(now) {
      if (destroyed) return;
      const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      const t = now * 0.001, W = cv.width, H = cv.height;

      if (keys["q"] || keys["arrowleft"]) player.yaw -= 2.1 * dt;
      if (keys["e"] || keys["arrowright"]) player.yaw += 2.1 * dt;
      let fwd = 0, strafe = 0;
      if (keys["w"] || keys["arrowup"]) fwd += 1;
      if (keys["s"] || keys["arrowdown"]) fwd -= 1;
      if (keys["d"]) strafe += 1;
      if (keys["a"]) strafe -= 1;
      if (joy.active) { fwd -= joy.y; strafe += joy.x; }

      player.walking = false;
      if (!player.sitting && (Math.abs(fwd) > 0.05 || Math.abs(strafe) > 0.05)) {
        const len = Math.max(1, Math.hypot(fwd, strafe));
        fwd /= len; strafe /= len;
        const speed = 3.9 * dt;
        const mx = (Math.sin(player.yaw) * fwd + Math.cos(player.yaw) * strafe) * speed;
        const mz = (Math.cos(player.yaw) * fwd - Math.sin(player.yaw) * strafe) * speed;
        if (!isBlocked(player.x + mx, player.z)) player.x += mx;
        if (!isBlocked(player.x, player.z + mz)) player.z += mz;
        player.walking = true; player.walkPhase += dt * 9.5;
        if (player.entered && tState.talking) {
          player.movingWhileExplainMs += dt * 1000;
          if (player.movingWhileExplainMs > 2200 && Date.now() - player.lastMoveCommentTs > 9000) {
            player.lastMoveCommentTs = Date.now();
            player.movingWhileExplainMs = 0;
            teacherSay(`يا ${me.username} بتلف ليه وأنا بشرح؟ اقعد مكانك وركّز!`, false);
          }
        }
        if (Math.abs(player.x) < 1.45 && Math.abs(player.z - ROOM.doorZ) < 1.8 && doorOpen < 1) {
          doorOpen = Math.min(1, doorOpen + dt * 3.0);
          if (!player.entered && player.z < ROOM.doorZ - 0.1) {
            player.entered = true;
            teacherSay(`أهلاً يا ${me.username}! نورت الحصة، اقعد بسرعة وهبدأ أشرح ${lessonTopic} دلوقتي!`, false, true); tState.nextExplainTs = Date.now() + 4500;
          }
        }
      }
      if (player.y > 0 || player.vy > 0) {
        player.y += player.vy * dt; player.vy -= 14.5 * dt;
        if (player.y <= 0) { player.y = 0; player.vy = 0; player.jumping = false; }
      }

      const nowMs = Date.now();
      if (tState.turning && nowMs > tState.writeUntil) tState.turning = false;
      if (tState.bubbleUntil && nowMs > tState.bubbleUntil) tState.bubbleText = "";
      if (tState.scoldUntil && nowMs > tState.scoldUntil) tState.scolding = false;
      if (player.entered && !tState.focusedOnUser && !tState.explainingBusy && nowMs > tState.nextExplainTs && !tState.talking && !tState.scolding) {
        explainNextPoint();
      }

      // ── 1) LUXURY ENCLOSED NEON GYPSUM-BOARD CENTER (NO BLOCKS, NO SKY!) ──
      const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.42, 40, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
      bgGrad.addColorStop(0, "#102344"); bgGrad.addColorStop(1, "#050914");
      ctx.fillStyle = bgGrad; ctx.fillRect(0, 0, W, H);

      // Glossy Marble Floor with subtle cyan/violet ambient neon glow
      const flr = ctx.createLinearGradient(0, H * 0.46, 0, H);
      flr.addColorStop(0, "#162540"); flr.addColorStop(0.55, "#0d162a"); flr.addColorStop(1, "#070c18");
      ctx.fillStyle = flr; ctx.fillRect(0, H * 0.46, W, H * 0.54);

      // Perspective tile grid on floor (depth cues!)
      ctx.strokeStyle = "rgba(56,189,248,0.13)"; ctx.lineWidth = 1;
      for (let gx = -6; gx <= 6; gx += 1.5) {
        const a = proj(gx, 0, -5.8, W, H), b = proj(gx, 0, 8.0, W, H);
        if (a && b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      for (let gz = -5; gz <= 8; gz += 1.3) {
        const a = proj(-6.5, 0, gz, W, H), b = proj(6.5, 0, gz, W, H);
        if (a && b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }

      // Sealed Walls with rich gradients & acoustic wood accent slats
      drawQuad([proj(-6.5, 4.4, -5.8, W, H), proj(6.5, 4.4, -5.8, W, H), proj(6.5, 0, -5.8, W, H), proj(-6.5, 0, -5.8, W, H)], "#10213f", "#00f0ff", 1.8);
      drawQuad([proj(-6.5, 4.4, -5.8, W, H), proj(-6.5, 4.4, 8.2, W, H), proj(-6.5, 0, 8.2, W, H), proj(-6.5, 0, -5.8, W, H)], "#0c2d42", "#06b6d4", 1.6);
      drawQuad([proj(6.5, 4.4, -5.8, W, H), proj(6.5, 4.4, 8.2, W, H), proj(6.5, 0, 8.2, W, H), proj(6.5, 0, -5.8, W, H)], "#231942", "#a855f7", 1.6);
      drawQuad([proj(-6.5, 4.4, 8.2, W, H), proj(6.5, 4.4, 8.2, W, H), proj(6.5, 0, 8.2, W, H), proj(-6.5, 0, 8.2, W, H)], "#101c3a", "#38bdf8", 1.6);

      // Decorative vertical acoustic wood slats along side walls
      for (let sz = -4.6; sz <= 3.0; sz += 0.95) {
        drawQuad([proj(-6.44, 3.6, sz, W, H), proj(-6.44, 3.6, sz + 0.14, W, H), proj(-6.44, 0.25, sz + 0.14, W, H), proj(-6.44, 0.25, sz, W, H)], "rgba(217,119,6,0.34)");
        drawQuad([proj(6.44, 3.6, sz, W, H), proj(6.44, 3.6, sz + 0.14, W, H), proj(6.44, 0.25, sz + 0.14, W, H), proj(6.44, 0.25, sz, W, H)], "rgba(168,85,247,0.32)");
      }

      // Recessed Gypsum-Board Ceiling + Glowing LED Cove Strips
      drawQuad([proj(-6.5, 4.4, -5.8, W, H), proj(6.5, 4.4, -5.8, W, H), proj(6.5, 4.4, 8.2, W, H), proj(-6.5, 4.4, 8.2, W, H)], "#0a1122");
      drawQuad([proj(-5.0, 4.18, -4.6, W, H), proj(5.0, 4.18, -4.6, W, H), proj(5.0, 4.18, 3.2, W, H), proj(-5.0, 4.18, 3.2, W, H)], "#182644", "#00f0ff", 3.2);
      drawQuad([proj(-4.6, 4.16, -4.2, W, H), proj(4.6, 4.16, -4.2, W, H), proj(4.6, 4.16, -4.04, W, H), proj(-4.6, 4.16, -4.04, W, H)], "#00f0ff");
      drawQuad([proj(-4.6, 4.16, 2.8, W, H), proj(4.6, 4.16, 2.8, W, H), proj(4.6, 4.16, 2.96, W, H), proj(-4.6, 4.16, 2.96, W, H)], "#fde047");

      // Soft warm spotlights
      [-3.2, 0, 3.2].forEach(lx => [-2.2, 1.3].forEach(lz => {
        const lp = proj(lx, 4.15, lz, W, H);
        if (lp) {
          ctx.save();
          ctx.fillStyle = "#fef9c3"; ctx.shadowColor = "#00f0ff"; ctx.shadowBlur = 24;
          ctx.beginPath(); ctx.ellipse(lp.x, lp.y, Math.max(4, 0.22 * lp.s), Math.max(2, 0.09 * lp.s), 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }));

      // Framed Nano Banana Posters
      const pL = proj(-4.6, 2.45, -5.72, W, H);
      if (pL && POSTERS.arena.complete) { const pw = 1.75 * pL.s, ph = 1.02 * pL.s; ctx.drawImage(POSTERS.arena, pL.x - pw / 2, pL.y - ph / 2, pw, ph); ctx.strokeStyle = "#fde047"; ctx.lineWidth = 2.2; ctx.strokeRect(pL.x - pw / 2, pL.y - ph / 2, pw, ph); }
      const pR = proj(4.6, 2.45, -5.72, W, H);
      if (pR && POSTERS.home.complete) { const pw = 1.75 * pR.s, ph = 1.02 * pR.s; ctx.drawImage(POSTERS.home, pR.x - pw / 2, pR.y - ph / 2, pw, ph); ctx.strokeStyle = "#00f0ff"; ctx.lineWidth = 2.2; ctx.strokeRect(pR.x - pw / 2, pR.y - ph / 2, pw, ph); }

      // Glowing VOLTAGE Neon Header
      const np = proj(0, 3.68, -5.7, W, H);
      if (np) {
        ctx.save();
        ctx.font = `900 ${Math.max(12, Math.round(0.46 * np.s))}px Cairo, sans-serif`;
        ctx.textAlign = "center"; ctx.shadowColor = "#00f0ff"; ctx.shadowBlur = 22; ctx.fillStyle = "#7ef9ff";
        ctx.fillText("⚡ VOLTAGE CENTER ⚡", np.x, np.y);
        ctx.restore();
      }

      // Sleek Backlit Smartboard + Marker Tray
      const bl = proj(-3.3, 3.08, -5.64, W, H), br = proj(3.3, 3.08, -5.64, W, H);
      const blb = proj(-3.3, 1.0, -5.64, W, H), brb = proj(3.3, 1.0, -5.64, W, H);
      drawQuad([bl, br, brb, blb], "#072022", "#00f0ff", 3);
      if (bl && br && blb) {
        const lines = String(boardText || "").split("\n").slice(0, 6);
        const bw = br.x - bl.x, bh = blb.y - bl.y;
        ctx.textAlign = "center";
        lines.forEach((ln, i) => {
          const isHeader = i === 0;
          ctx.fillStyle = isHeader ? "#7ef9ff" : (i === lines.length - 1 ? "#fde047" : "#f0fdf4");
          ctx.font = `${isHeader ? "900" : "700"} ${Math.max(9.5, Math.round(bh * (isHeader ? 0.115 : 0.098)))}px Cairo, sans-serif`;
          ctx.fillText(ln.slice(0, 56), bl.x + bw / 2, bl.y + bh * (0.17 + i * 0.145));
        });
      }

      // Glass Double Entrance Door
      drawQuad([proj(-6.5, 4.4, ROOM.doorZ, W, H), proj(-1.38, 4.4, ROOM.doorZ, W, H), proj(-1.38, 0, ROOM.doorZ, W, H), proj(-6.5, 0, ROOM.doorZ, W, H)], "#121f3d", "#00f0ff", 1.8);
      drawQuad([proj(1.38, 4.4, ROOM.doorZ, W, H), proj(6.5, 4.4, ROOM.doorZ, W, H), proj(6.5, 0, ROOM.doorZ, W, H), proj(1.38, 0, ROOM.doorZ, W, H)], "#121f3d", "#00f0ff", 1.8);
      if (doorOpen < 0.95) {
        const sl = doorOpen * 1.28;
        drawQuad([proj(-1.38 - sl, 2.75, ROOM.doorZ, W, H), proj(0 - sl, 2.75, ROOM.doorZ, W, H), proj(0 - sl, 0, ROOM.doorZ, W, H), proj(-1.38 - sl, 0, ROOM.doorZ, W, H)], "rgba(0,240,255,0.22)", "#7ef9ff", 2);
        drawQuad([proj(0 + sl, 2.75, ROOM.doorZ, W, H), proj(1.38 + sl, 2.75, ROOM.doorZ, W, H), proj(1.38 + sl, 0, ROOM.doorZ, W, H), proj(0 + sl, 0, ROOM.doorZ, W, H)], "rgba(0,240,255,0.22)", "#7ef9ff", 2);
      }

      // Sleek Beveled Desks with chrome legs & chair backrests (no chunky blocks!)
      const sortedDesks = [...DESKS].sort((a, b) => Math.hypot(b.x - player.x, b.z - player.z) - Math.hypot(a.x - player.x, a.z - player.z));
      for (const d of sortedDesks) {
        const hw = d.w / 2, hd = d.d / 2;
        // Shadow under desk
        drawQuad([proj(d.x - hw, 0.01, d.z - hd, W, H), proj(d.x + hw, 0.01, d.z - hd, W, H), proj(d.x + hw, 0.01, d.z + hd + 0.15, W, H), proj(d.x - hw, 0.01, d.z + hd + 0.15, W, H)], "rgba(0,0,0,0.34)");
        // Chrome legs
        ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2.4;
        [[-hw + 0.08, -hd + 0.08], [hw - 0.08, -hd + 0.08], [-hw + 0.08, hd - 0.08], [hw - 0.08, hd - 0.08]].forEach(([lx, lz]) => {
          const top = proj(d.x + lx, 0.78, d.z + lz, W, H), bot = proj(d.x + lx, 0, d.z + lz, W, H);
          if (top && bot) { ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(bot.x, bot.y); ctx.stroke(); }
        });
        // Walnut desk surface with glowing cyan front edge
        drawQuad([proj(d.x - hw, 0.78, d.z - hd, W, H), proj(d.x + hw, 0.78, d.z - hd, W, H), proj(d.x + hw, 0.78, d.z + hd, W, H), proj(d.x - hw, 0.78, d.z + hd, W, H)], "#7c3f18", "#fde68a", 1.2);
        drawQuad([proj(d.x - hw, 0.78, d.z + hd, W, H), proj(d.x + hw, 0.78, d.z + hd, W, H), proj(d.x + hw, 0.72, d.z + hd, W, H), proj(d.x - hw, 0.72, d.z + hd, W, H)], "#0ea5e9");
        // Compact chair seat behind desk
        drawQuad([proj(d.x - 0.28, 0.44, d.z + hd + 0.16, W, H), proj(d.x + 0.28, 0.44, d.z + hd + 0.16, W, H), proj(d.x + 0.28, 0.44, d.z + hd + 0.56, W, H), proj(d.x - 0.28, 0.44, d.z + hd + 0.56, W, H)], "#1e293b", "#38bdf8", 1);
      }

      // Real Teacher + smoothly interpolated friend avatars sorted by depth
      clickableHits = [];
      const tp = proj(tState.x, 0, tState.z, W, H);
      if (tp && tp.z < 20) {
        const sc = Math.max(0.4, Math.min(2.35, tp.s / 90));
        const hit = drawRealTeacher(ctx, tp.x, tp.y, sc, matchedTeacher, tState, t);
        clickableHits.push({ ...hit, member: { user_id: -999, username: matchedTeacher.ar } });
      }
      for (const m of remoteMembers) {
        if (m.user_id === me.id) continue;
        const sp = smoothPos[m.user_id] || (smoothPos[m.user_id] = { x: m.x || 0, y: m.y || 0, z: m.z || 0 });
        sp.x += ((m.x || 0) - sp.x) * Math.min(1, dt * 8);
        sp.y += ((m.y || 0) - sp.y) * Math.min(1, dt * 10);
        sp.z += ((m.z || 0) - sp.z) * Math.min(1, dt * 8);
        const p = proj(sp.x, sp.y, sp.z, W, H);
        if (!p || p.z > 20) continue;
        const hit = drawStudentAvatar(ctx, p.x, p.y, Math.max(0.35, Math.min(2.15, p.s / 95)), { ...m, x: sp.x, y: sp.y, z: sp.z }, t);
        clickableHits.push({ ...hit, member: m });
      }

      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    function cleanup() {
      destroyed = true;
      cancelAnimationFrame(raf);
      clearInterval(syncTimer);
      if (_centerAudio) { try { _centerAudio.pause(); } catch (e) {} }
      if (_teacherAudio) { try { _teacherAudio.pause(); } catch (e) {} }
      if (rec) { try { rec.stop(); } catch (e) {} }
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      document.removeEventListener("fullscreenchange", onFsChange);
      document.removeEventListener("webkitfullscreenchange", onFsChange);
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) {}
      }
      if (screen.orientation && screen.orientation.unlock) { try { screen.orientation.unlock(); } catch (e) {} }
      wrap.remove();
    }
    wrap.querySelector("#vcExit").onclick = cleanup;
  };
})();
