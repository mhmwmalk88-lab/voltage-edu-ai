/* VOLTAGE EDU AI 3.0 — Smart Study Lab (Mind Maps, Flashcards, Exam-Night Sheet, Pomodoro Focus) */
(() => {
const {$, $$, L, esc} = V;

V.mods.lab = {
  open(tool = null) {
    if (tool === "focus") return V.render(pomodoro);
    if (tool === "mindmap") return V.render(mindMap);
    if (tool === "cards") return V.render(flashcards);
    if (tool === "cheat") return V.render(cheatSheet);
    V.render(hub);
  }
};

function hub(page) {
  V.setTitle(L("مختبر المذاكرة الذكي", "Study Lab"));
  const tools = [
    ["🗺️", L("خريطة ذهنية تلقائية", "AI Mind Map"), L("حوّل أي درس أو موضوع لخريطة ذهنية ملونة وتفاعلية.", "Turn any lesson into a colorful interactive mind map."), mindMap],
    ["🃏", L("فلاش كاردز ذكية", "Smart Flashcards"), L("كروت تتقلب 3D وتعيدلك الأسئلة الصعبة تلقائيًا.", "3D flip cards with spaced repetition for tough cards."), flashcards],
    ["⚡", L("ملخص ليلة الامتحان", "Exam-Night Sheet"), L("صفحة واحدة مركّزة: القوانين، التريكات، وأهم الأسئلة.", "One-page neon cheat sheet: rules, traps & key questions."), cheatSheet],
    ["⏱️", L("مؤقت التركيز (Pomodoro)", "Focus Mode (Pomodoro)"), L("مؤقت 25/5 مع صوت مطر هادي أو ضوضاء تركيز + نقاط XP.", "25/5 timer with ambient rain/brown noise + XP."), pomodoro]
  ];
  page.innerHTML = `
    ${V.head(L("مختبر VOLTAGE الذكي", "SMART STUDY LAB"), L("ذاكر بذكاء مش بمجهود", "Study Smarter"), L("أدوات خارقة تساعدك تفهم وتحفظ أسرع من أي وقت.", "Supercharged tools to understand & memorize faster."))}
    <div class="game-grid">
      ${tools.map((t, i) => `<button class="game-card" data-l="${i}" style="--gc:${["#00f0ff","#a855f7","#ffd166","#22f5a0"][i]}">
        <div class="gc-ico">${t[0]}</div>
        <div class="gc-title">${esc(t[1])}</div>
        <div class="gc-desc">${esc(t[2])}</div>
      </button>`).join("")}
    </div>
  `;
  $$("[data-l]", page).forEach(b => b.onclick = () => V.render(tools[+b.dataset.l][3]));
}

/* 1. AI Mind Map */
function mindMap(page) {
  V.setTitle(L("خريطة ذهنية", "Mind Map"));
  page.innerHTML = `
    ${V.head(L("خرائط ذهنية بالذكاء الاصطناعي", "AI MIND MAP"), L("ارسم خريطة أي درس", "Map Any Lesson"), L("اكتب اسم الدرس وهيطلعلك خريطة ذهنية نيون متفرعة.", "Type a topic to generate a branching neon mind map."))}
    <div class="box" style="margin-top:14px">
      <input id="mmT" placeholder="${L("مثال: البناء الضوئي، قوانين نيوتن، JavaScript Loops...", "e.g. Photosynthesis, Newton's Laws, JS Loops...")}">
      <button class="btn block" id="mmGo" style="margin-top:12px">🗺️ ${L("ارسم الخريطة", "Generate Map")}</button>
    </div>
    <div id="mmOut" style="margin-top:16px"></div>
  `;
  $("#mmGo", page).onclick = async () => {
    const topic = $("#mmT", page).value.trim();
    if (topic.length < 2) return V.toast(L("اكتب اسم الموضوع الأول", "Enter a topic first"));
    const out = $("#mmOut", page);
    out.innerHTML = `<div class="spin"></div>`;
    try {
      const prompt = `أنشئ خريطة ذهنية منظمة لموضوع: "${topic}".
أجب بـ JSON فقط بهذا الشكل بدون أي نص آخر:
{"title":"${topic}","branches":[{"title":"فرع رئيسي","items":["نقطة 1","نقطة 2","نقطة 3"]}]}`;
      const r = await V.retryCall("/api/chat", {mode: "tutor", messages: [{role: "user", text: prompt}]});
      const raw = String(r.reply || "").replace(/```json|```/g, "").trim();
      const s = raw.indexOf("{"), e = raw.lastIndexOf("}");
      const data = JSON.parse(raw.slice(s, e + 1));
      const cols = ["#00f0ff", "#a855f7", "#ff2e97", "#22f5a0", "#ffd166", "#38bdf8"];
      out.innerHTML = `
        <div class="mm-center">${esc(data.title || topic)}</div>
        <div class="mm-grid">
          ${(data.branches || []).map((b, i) => `
            <div class="mm-branch" style="--bc:${cols[i % cols.length]}">
              <b>${esc(b.title)}</b>
              <ul>${(b.items || []).map(it => `<li>${esc(it)}</li>`).join("")}</ul>
            </div>
          `).join("")}
        </div>
      `;
      V.xp.unlockBadge("mapper");
      V.xp.add(25, L("خريطة ذهنية", "Mind Map"));
    } catch (err) {
      out.innerHTML = `<div class="note">${esc(err.message || L("تعذر إنشاء الخريطة، جرّب تاني", "Failed to generate map"))}</div>`;
    }
  };
}

/* 2. Smart Flashcards (3D flip + spaced repetition) */
function flashcards(page) {
  V.setTitle(L("فلاش كاردز ذكية", "Flashcards"));
  let deck = V.store.get("v_flashcards", [
    {q: "ما هو قانون أوم؟", a: "V = I × R (فرق الجهد = شدة التيار × المقاومة)"},
    {q: "الفرق بين let و const في JavaScript؟", a: "let يمكن تغيير قيمته لاحقًا، أما const فثابت ولا يمكن إعادة تعيينه."},
    {q: "ما هي وظيفة الميتوكوندريا؟", a: "إنتاج الطاقة للخلية على هيئة جزيئات ATP."},
    {q: "مجموع زوايا المثلث؟", a: "180 درجة."}
  ]);
  let queue = [...deck], flipped = false, done = 0;

  const draw = () => {
    const cur = queue[0];
    page.innerHTML = `
      ${V.head(L("فلاش كاردز بالتكرار المتباعد", "SMART FLASHCARDS"), L("اقلب الكارت واختبر نفسك", "Flip & Master"), "")}
      <div class="row" style="margin:10px 0">
        <input id="fcTopic" placeholder="${L("ولّد كروت لموضوع جديد...", "Generate deck for a topic...")}" style="flex:1">
        <button class="btn sm" id="fcGen">✨ ${L("توليد", "AI")}</button>
      </div>
      ${!cur ? `
        <div class="box" style="text-align:center;margin-top:16px">
          <h2>🎉 ${L("ممتاز! خلصت كل الكروت!", "All cards mastered!")}</h2>
          <button class="btn" id="fcReset" style="margin-top:10px">🔁 ${L("أعد المراجعة", "Review Again")}</button>
        </div>
      ` : `
        <div class="small mut" style="margin:8px 0">${L("متبقي:", "Remaining:")} ${V.num(queue.length)} · ${L("أتقنت:", "Mastered:")} ${V.num(done)}</div>
        <div class="fc-card ${flipped ? "flip" : ""}" id="fcCard">
          <div class="fc-inner">
            <div class="fc-face fc-front"><div class="kicker">${L("السؤال (اضغط لقلب الكارت)", "QUESTION (TAP TO FLIP)")}</div><h3>${esc(cur.q)}</h3></div>
            <div class="fc-face fc-back"><div class="kicker">${L("الإجابة", "ANSWER")}</div><p>${esc(cur.a)}</p></div>
          </div>
        </div>
        <div class="row mid" style="margin-top:16px;gap:12px">
          <button class="btn line" id="fcHard" style="border-color:var(--neon-pink)">✗ ${L("صعبة — عيدها", "Hard — Repeat")}</button>
          <button class="btn" id="fcEasy" style="background:linear-gradient(120deg,#16a34a,#22f5a0)">✓ ${L("عرفتها", "Got It!")}</button>
        </div>
      `}
    `;
    if ($("#fcCard", page)) $("#fcCard", page).onclick = () => { flipped = !flipped; $("#fcCard", page).classList.toggle("flip", flipped); };
    if ($("#fcHard", page)) $("#fcHard", page).onclick = () => { flipped = false; const x = queue.shift(); queue.splice(Math.min(2, queue.length), 0, x); draw(); };
    if ($("#fcEasy", page)) $("#fcEasy", page).onclick = () => { flipped = false; queue.shift(); done++; try { SFX.ding(); } catch (e) {} if (!queue.length) { V.xp.unlockBadge("cards"); V.xp.add(30, L("فلاش كاردز", "Flashcards")); } draw(); };
    if ($("#fcReset", page)) $("#fcReset", page).onclick = () => { queue = [...deck]; done = 0; flipped = false; draw(); };
    $("#fcGen", page).onclick = async () => {
      const tp = $("#fcTopic", page).value.trim();
      if (!tp) return V.toast(L("اكتب الموضوع الأول", "Enter a topic"));
      $("#fcGen", page).disabled = true; $("#fcGen", page).textContent = "...";
      try {
        const prompt = `اكتب 6 بطاقات تعليمية (سؤال وإجابة قصيرة) لموضوع: "${tp}". أجب بـ JSON فقط: [{"q":"...","a":"..."}]`;
        const r = await V.retryCall("/api/chat", {mode: "tutor", messages: [{role: "user", text: prompt}]});
        const raw = String(r.reply || "").replace(/```json|```/g, "").trim();
        const arr = JSON.parse(raw.slice(raw.indexOf("["), raw.lastIndexOf("]") + 1));
        if (Array.isArray(arr) && arr.length) {
          deck = arr; queue = [...deck]; done = 0; flipped = false;
          V.store.set("v_flashcards", deck);
          V.toast(`✅ ${L("تم إنشاء", "Generated")} ${arr.length} ${L("كارت", "cards")}`);
        }
      } catch (e) { V.toast(L("تعذر توليد الكروت", "Could not generate cards")); }
      draw();
    };
  };
  draw();
}

/* 3. One-Page Exam-Night Cheat Sheet */
function cheatSheet(page) {
  V.setTitle(L("ملخص ليلة الامتحان", "Cheat Sheet"));
  page.innerHTML = `
    ${V.head(L("ليلة الامتحان", "EXAM-NIGHT SHEET"), L("ملخص في صفحة واحدة", "One-Page Cheat Sheet"), L("أهم القوانين، التريكات اللي بتتكرر في الامتحانات، وأهم الأسئلة المتوقعة.", "Core rules, classic exam traps & expected questions."))}
    <div class="box" style="margin-top:14px">
      <input id="csT" placeholder="${L("اكتب اسم الدرس أو الوحدة...", "Enter lesson or unit name...")}">
      <button class="btn block" id="csGo" style="margin-top:12px">⚡ ${L("جهّز الملخص", "Generate Sheet")}</button>
    </div>
    <div id="csOut" style="margin-top:16px"></div>
  `;
  $("#csGo", page).onclick = async () => {
    const tp = $("#csT", page).value.trim();
    if (tp.length < 2) return V.toast(L("اكتب اسم الدرس الأول", "Enter a lesson name"));
    const out = $("#csOut", page);
    out.innerHTML = `<div class="spin"></div>`;
    try {
      const prompt = `اكتب ملخص ليلة الامتحان في صفحة واحدة لموضوع: "${tp}" باللغة العربية المصرية الواضحة.
قسّمه لـ 3 أقسام فقط:
**1) أهم القوانين والمفاهيم**
**2) تريكات وأخطاء شائعة في الامتحان**
**3) 3 أسئلة متوقعة مع إجاباتها السريعة**`;
      const r = await V.retryCall("/api/chat", {mode: "tutor", messages: [{role: "user", text: prompt}]});
      out.innerHTML = `
        <div class="box cs-sheet">
          <div class="row" style="justify-content:space-between;margin-bottom:10px">
            <span class="badge neon-badge">⚡ ${esc(tp)}</span>
            <button class="btn line sm" id="csRead">🔊 ${L("اسمع الملخص", "Listen")}</button>
          </div>
          <div class="prose" style="white-space:pre-wrap">${V.md(r.reply || "")}</div>
        </div>
      `;
      $("#csRead", out).onclick = () => { V.voice.unlock(); V.voice.speak(String(r.reply || "").slice(0, 1200), V.TEACHERS[0]); };
      V.xp.add(20, L("ملخص ليلة الامتحان", "Cheat Sheet"));
    } catch (e) {
      out.innerHTML = `<div class="note">${esc(e.message || "Error")}</div>`;
    }
  };
}

/* 4. Pomodoro Focus Timer + Web Audio Ambient Sounds */
let ambCtx = null, ambNode = null;
function stopAmbient() {
  try { if (ambNode) { ambNode.stop && ambNode.stop(); ambNode.disconnect(); ambNode = null; } } catch (e) {}
}
function startAmbient(kind) {
  stopAmbient();
  if (kind === "off") return;
  try {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!ambCtx) ambCtx = new C();
    if (ambCtx.state === "suspended") ambCtx.resume();
    if (kind === "alpha") {
      const osc = ambCtx.createOscillator(), g = ambCtx.createGain();
      osc.type = "sine"; osc.frequency.value = 180; g.gain.value = 0.03;
      osc.connect(g).connect(ambCtx.destination); osc.start();
      ambNode = osc;
    } else {
      const buf = ambCtx.createBuffer(1, ambCtx.sampleRate * 2, ambCtx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < data.length; i++) {
        const w = Math.random() * 2 - 1;
        data[i] = kind === "brown" ? (last = (last + 0.02 * w) / 1.02) * 3.5 : w * 0.25;
      }
      const src = ambCtx.createBufferSource(); src.buffer = buf; src.loop = true;
      const flt = ambCtx.createBiquadFilter(); flt.type = "lowpass"; flt.frequency.value = kind === "rain" ? 950 : 420;
      const g = ambCtx.createGain(); g.gain.value = 0.14;
      src.connect(flt).connect(g).connect(ambCtx.destination); src.start();
      ambNode = src;
    }
  } catch (e) {}
}

function pomodoro(page) {
  V.setTitle(L("مؤقت التركيز", "Focus Mode"));
  let mins = 25, left = mins * 60, running = false, timer = null, amb = "off";
  const draw = () => {
    const mm = String(Math.floor(left / 60)).padStart(2, "0");
    const ss = String(left % 60).padStart(2, "0");
    const pct = Math.round(((mins * 60 - left) / (mins * 60)) * 100);
    page.innerHTML = `
      ${V.head(L("وضع التركيز العميق", "DEEP FOCUS"), L("مؤقت البومودورو", "Pomodoro Timer"), L("ركّز بدون تشتيت واكسب +30 XP بعد كل جلسة.", "Stay locked in and earn +30 XP per session."))}
      <div class="pomo-wrap">
        <div class="pomo-ring" style="--p:${pct}%">
          <div class="pomo-inner">
            <b dir="ltr">${mm}:${ss}</b>
            <span>${running ? L("ركّز يا بطل 🔥", "Stay Focused 🔥") : L("جاهز للبدء", "Ready")}</span>
          </div>
        </div>
        <div class="chips" style="justify-content:center;margin:14px 0">
          ${[15, 25, 50].map(m => `<button class="chip ${mins === m ? "on" : ""}" data-m="${m}">${V.num(m)} ${L("د", "min")}</button>`).join("")}
        </div>
        <div class="row mid" style="gap:10px">
          <button class="btn" id="pmToggle">${running ? "⏸ " + L("إيقاف مؤقت", "Pause") : "▶ " + L("ابدأ التركيز", "Start")}</button>
          <button class="btn line" id="pmReset">↺ ${L("إعادة", "Reset")}</button>
        </div>
        <div class="kicker" style="margin:18px 0 8px;text-align:center">${L("صوت الخلفية", "AMBIENT SOUND")}</div>
        <div class="chips" style="justify-content:center">
          ${[["off", L("صامت", "Off")], ["rain", "🌧️ " + L("مطر", "Rain")], ["brown", "🌊 " + L("تركيز عميق", "Brown Noise")], ["alpha", "🧠 " + L("موجة هادية", "Alpha")]].map(([k, lb]) => `<button class="chip ${amb === k ? "on" : ""}" data-a="${k}">${lb}</button>`).join("")}
        </div>
      </div>
    `;
    $$("[data-m]", page).forEach(b => b.onclick = () => { clearInterval(timer); running = false; mins = +b.dataset.m; left = mins * 60; draw(); });
    $$("[data-a]", page).forEach(b => b.onclick = () => { amb = b.dataset.a; startAmbient(amb); draw(); });
    $("#pmReset", page).onclick = () => { clearInterval(timer); running = false; left = mins * 60; stopAmbient(); amb = "off"; draw(); };
    $("#pmToggle", page).onclick = () => {
      running = !running;
      if (running) {
        if (amb !== "off") startAmbient(amb);
        timer = setInterval(() => {
          if (!$("#pmToggle", page)) { clearInterval(timer); stopAmbient(); return; }
          left--;
          if (left <= 0) {
            clearInterval(timer); running = false; stopAmbient();
            V.store.set("v_focus_mins", V.xp.focusMins() + mins);
            V.xp.unlockBadge("focus");
            V.xp.add(30, L("جلسة تركيز", "Focus Session"));
            try { SFX.ding(); } catch (e) {}
            V.toast("🎉 " + L("أنهيت جلسة التركيز!", "Focus session complete!"), 3500);
            left = mins * 60;
          }
          draw();
        }, 1000);
      } else {
        clearInterval(timer);
      }
      draw();
    };
  };
  V.onBack = () => { clearInterval(timer); stopAmbient(); V.onBack = null; return false; };
  draw();
}
})();
