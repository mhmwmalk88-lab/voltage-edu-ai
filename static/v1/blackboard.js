/* VOLTAGE EDU AI 3.0 — Live Interactive Blackboard (Exact Voice-to-Board Sync + 8 Teacher Voices + Fullscreen/Zoom) */
(() => {
const {$, $$, L, esc, sleep} = V;

const CHALK_COLORS = ["#f4f7ff", "#38f3ff", "#ffd166", "#ff66c4", "#4df59b", "#a78bfa"];

/* Reusable modal picker: With Teacher vs Live Blackboard */
V.chooseTeachMode = (title, onTeacher, onBlackboard) => {
  const m = V.modal(`
    <div class="kicker">${L("اختار طريقة الشرح", "CHOOSE LEARNING MODE")}</div>
    <h2 style="margin-bottom:8px">${esc(title)}</h2>
    <p class="sub" style="margin-bottom:16px">${L("تحب تتعلم إزاي النهارده؟", "How would you like to learn today?")}</p>
    <div class="mode-cards">
      <button class="mode-card mc-teacher" id="cmTeacher">
        <div class="mc-ico">${V.ico("user", 26)}</div>
        <div class="mc-body">
          <b>${L("الشرح مع المستر", "With a Teacher")}</b>
          <small>${L("مدرس يدخل الفصل لايف، يشرح ويتفاعل معاك ويسألك ويستخدم آلة VOLTAGE!", "Live animated teacher explains, interacts, asks questions & uses VOLTAGE calculator!")}</small>
        </div>
        <span class="ar">${V.ico("arrow")}</span>
      </button>
      <button class="mode-card mc-board" id="cmBoard">
        <div class="mc-ico">${V.ico("play", 26)}</div>
        <div class="mc-body">
          <b>${L("السبورة السودا (بدون مستر)", "Live Blackboard (No Teacher)")}</b>
          <small>${L("صوت أي مستر تختاره واللي بيقوله بيتكتب حرفيًا لايف على السبورة + زرار تكبير!", "Pick any teacher voice — exact spoken words appear live on the chalkboard + Zoom!")}</small>
        </div>
        <span class="ar">${V.ico("arrow")}</span>
      </button>
    </div>
  `);
  $("#cmTeacher", m.box).onclick = () => { m.close(); onTeacher && onTeacher(); };
  $("#cmBoard", m.box).onclick = () => { m.close(); onBlackboard && onBlackboard(); };
};

V.openBlackboard = (opts = {}) => {
  const slides = (opts.slides || []).filter(Boolean);
  if (!slides.length) {
    V.toast(L("مفيش محتوى للعرض على السبورة", "No content for blackboard"));
    return;
  }

  let teacher = opts.teacher || V.TEACHERS.find(t => t.id === V.store.get("v_teacher", "m1")) || V.TEACHERS[0];
  let idx = 0;
  let playing = true;
  let speed = V.voice.getRate ? V.voice.getRate() : 1.0;
  let zoom = Number(V.store.get("v_bb_zoom", 1.0)) || 1.0;
  let isFull = false;
  let runToken = 0;
  let destroyed = false;
  let notesOpen = false;
  let rewarded = false;

  const root = document.createElement("div");
  root.id = "blackboardView";
  root.className = "bb-root";
  root.style.setProperty("--bb-zoom", zoom);
  root.innerHTML = `
    <div class="bb-top">
      <button class="bb-icon-btn" id="bbClose" aria-label="close">${V.ico("x")}</button>
      <div class="bb-top-mid">
        <span class="bb-badge"><i></i>${L("سبورة سودا · مزامنة صوت وكتابة", "BLACKBOARD · EXACT SYNC")}</span>
        <span class="bb-title">${esc(opts.title || "")}</span>
      </div>
      <select id="bbVoice" class="bb-voice-sel" aria-label="teacher voice">
        ${V.TEACHERS.map(t => `<option value="${t.id}" ${t.id === teacher.id ? "selected" : ""}>🎙️ ${esc(V.lang === "en" ? t.en : t.ar)}</option>`).join("")}
      </select>
      <button class="bb-icon-btn" id="bbFull" title="${L("تكبير / ملء الشاشة", "Maximize / Fullscreen")}">${V.ico("expand", 18)}</button>
      <button class="bb-icon-btn" id="bbCalc" title="${L("آلة VOLTAGE", "VOLTAGE Calculator")}">🧮</button>
    </div>

    <div class="bb-stage" id="bbStage">
      <div class="bb-board" id="bbBoard">
        <div class="bb-meta">
          <span class="bb-step" id="bbStep"></span>
          <span class="bb-kicker" id="bbKicker"></span>
        </div>
        <h2 class="bb-heading" id="bbHeading"></h2>
        <div class="bb-content" id="bbContent"></div>
        <div class="bb-live-stream" id="bbLive"></div>
        <div class="bb-tray">
          <span class="chalk c1"></span>
          <span class="chalk c2"></span>
          <span class="chalk c3"></span>
          <span class="chalk c4"></span>
          <span class="eraser"></span>
        </div>
      </div>

      <div class="bb-notes" id="bbNotes" style="display:none">
        <div class="bb-notes-head">
          <b>${L("الملخص المكتوب", "Written Notes")}</b>
          <button class="btn line sm" id="bbNotesClose">${V.ico("x")}</button>
        </div>
        <div class="bb-notes-body" id="bbNotesBody"></div>
      </div>
    </div>

    <div class="bb-progress"><i id="bbProg"></i></div>

    <div class="bb-controls">
      <button class="bb-ctl" id="bbPrev" aria-label="previous">⏮</button>
      <button class="bb-ctl bb-ctl-main" id="bbPlay" aria-label="play-pause">${V.ico("pause")}</button>
      <button class="bb-ctl" id="bbNext" aria-label="next">⏭</button>
      <button class="bb-ctl-pill" id="bbZoomOut">A−</button>
      <button class="bb-ctl-pill" id="bbZoomIn">A+</button>
      <button class="bb-ctl-pill" id="bbSpeed">${speed.toFixed(2).replace(/\.00$/, "")}x</button>
      <button class="bb-ctl-pill" id="bbNotesBtn">${V.ico("file", 15)} <span>${L("الملخص", "Notes")}</span></button>
      ${opts.onSwitchTeacher ? `<button class="bb-ctl-pill bb-switch" id="bbSwitch">${V.ico("user", 15)} <span>${L("المستر", "Teacher")}</span></button>` : ""}
      ${opts.onQuiz ? `<button class="bb-ctl-pill bb-quiz" id="bbQuiz">${V.ico("trophy", 15)} <span>${L("اختبار", "Quiz")}</span></button>` : ""}
    </div>
  `;
  document.body.appendChild(root);

  const elStep = $("#bbStep", root);
  const elKicker = $("#bbKicker", root);
  const elHead = $("#bbHeading", root);
  const elContent = $("#bbContent", root);
  const elLive = $("#bbLive", root);
  const elBoard = $("#bbBoard", root);
  const elProg = $("#bbProg", root);
  const elPlay = $("#bbPlay", root);
  const elNotes = $("#bbNotes", root);
  const elNotesBody = $("#bbNotesBody", root);

  /* Populate full notes drawer */
  elNotesBody.innerHTML = slides.map((s, i) => `
    <div class="bb-note-item" data-ni="${i}">
      <div class="kicker">${V.num(i + 1)} · ${esc(s.kicker || "")}</div>
      <h3>${esc(s.title)}</h3>
      ${s.text ? `<p>${esc(s.text)}</p>` : ""}
      ${(s.bullets || []).length ? `<ul>${s.bullets.map(b => `<li>${esc(b)}</li>`).join("")}</ul>` : ""}
      ${s.code && s.code.code ? `<pre class="code"><code>${esc(s.code.code)}</code></pre>` : ""}
      ${s.example ? `<div class="note"><b>${L("مثال", "Example")}:</b> ${esc(s.example)}</div>` : ""}
      ${s.tip ? `<div class="note"><b>${L("خلي بالك", "Tip")}:</b> ${esc(s.tip)}</div>` : ""}
    </div>
  `).join("");
  $$("[data-ni]", elNotesBody).forEach(el => {
    el.onclick = () => { notesOpen = false; elNotes.style.display = "none"; goSlide(+el.dataset.ni); };
  });

  const close = () => {
    destroyed = true;
    runToken++;
    V.voice.stop();
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
    root.remove();
    V.onBack = null;
    opts.onClose && opts.onClose();
  };
  V.onBack = () => { close(); return true; };
  $("#bbClose", root).onclick = close;

  /* Switch teacher voice live right on the blackboard */
  $("#bbVoice", root).onchange = e => {
    teacher = V.TEACHERS.find(t => t.id === e.target.value) || teacher;
    V.store.set("v_teacher", teacher.id);
    V.toast(`🎙️ ${L("الصوت الآن:", "Voice now:")} ${V.lang === "en" ? teacher.en : teacher.ar}`, 2000);
    goSlide(idx);
  };

  /* Maximize / Fullscreen button */
  $("#bbFull", root).onclick = () => {
    isFull = !isFull;
    root.classList.toggle("bb-max", isFull);
    try {
      if (isFull && root.requestFullscreen) root.requestFullscreen().catch(() => {});
      else if (!isFull && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    } catch (e) {}
    V.toast(isFull ? L("تم تكبير السبورة", "Board maximized") : L("الحجم العادي", "Normal view"), 1400);
  };

  /* Font Zoom Controls */
  const applyZoom = z => {
    zoom = Math.max(0.8, Math.min(1.85, Math.round(z * 10) / 10));
    root.style.setProperty("--bb-zoom", zoom);
    V.store.set("v_bb_zoom", zoom);
  };
  $("#bbZoomIn", root).onclick = () => applyZoom(zoom + 0.15);
  $("#bbZoomOut", root).onclick = () => applyZoom(zoom - 0.15);

  const _bbSci = (V.isSciSubject && V.isSciSubject(title + " " + (opts.subject || ""))) || slides.some(sl => V.needsCalc && V.needsCalc((sl.title||"")+" "+(sl.text||"")+" "+(sl.example||"")));
  if (!_bbSci && $("#bbCalc", root)) $("#bbCalc", root).style.display = "none";
  $("#bbCalc", root).onclick = () => {
    const s = slides[idx] || {};
    V.openCalcOverlay({
      teacher,
      hint: s.example ? L(`جرّب تحسب المثال على آلة VOLTAGE: ${String(s.example).slice(0, 80)}`, `Try calculating this on VOLTAGE: ${String(s.example).slice(0, 80)}`) : "",
      greet: true
    });
  };

  $("#bbNotesBtn", root).onclick = () => { notesOpen = !notesOpen; elNotes.style.display = notesOpen ? "flex" : "none"; };
  $("#bbNotesClose", root).onclick = () => { notesOpen = false; elNotes.style.display = "none"; };
  if ($("#bbSwitch", root)) $("#bbSwitch", root).onclick = () => { close(); opts.onSwitchTeacher(); };
  if ($("#bbQuiz", root)) $("#bbQuiz", root).onclick = () => { close(); opts.onQuiz(); };

  $("#bbSpeed", root).onclick = () => {
    speed = speed >= 1.5 ? 1.0 : speed >= 1.25 ? 1.5 : 1.25;
    V.voice.setRate && V.voice.setRate(speed);
    $("#bbSpeed", root).textContent = `${speed.toFixed(2).replace(/\.00$/, "")}x`;
  };

  $("#bbPlay", root).onclick = () => {
    playing = !playing;
    elPlay.innerHTML = V.ico(playing ? "pause" : "play");
    V.voice.pause(!playing);
    if (playing && !V.voice.isPlaying()) goSlide(idx);
  };

  $("#bbPrev", root).onclick = () => goSlide(Math.max(0, idx - 1));
  $("#bbNext", root).onclick = () => goSlide(Math.min(slides.length - 1, idx + 1));

  /* Smooth chalk typing strictly synchronized with the active spoken chunk */
  let chunkToken = 0;
  async function writeExactChunk(text, color, mySlideToken) {
    const myChunk = ++chunkToken;
    const p = document.createElement("p");
    p.className = "bb-spoken-line";
    p.style.color = color;
    elLive.appendChild(p);
    elBoard.scrollTop = elBoard.scrollHeight;

    const str = String(text || "").trim();
    const approxMs = Math.max(18, Math.min(48, Math.round(36 / speed)));
    for (let i = 0; i < str.length; i++) {
      if (destroyed || mySlideToken !== runToken || myChunk !== chunkToken) {
        p.textContent = str;
        return;
      }
      while (!playing && !destroyed && mySlideToken === runToken) await sleep(100);
      if (destroyed || mySlideToken !== runToken) return;
      p.textContent = str.slice(0, i + 1);
      if (i % 7 === 0 && window.SFX && SFX.marker) {
        try { SFX.marker(); } catch (e) {}
      }
      elBoard.scrollTop = elBoard.scrollHeight;
      await sleep(approxMs);
    }
    p.textContent = str;
  }

  async function goSlide(targetIdx) {
    idx = targetIdx;
    const myToken = ++runToken;
    chunkToken++;
    V.voice.stop();
    playing = true;
    V.voice.pause(false);
    elPlay.innerHTML = V.ico("pause");

    const s = slides[idx];
    elStep.textContent = `${V.num(idx + 1)} / ${V.num(slides.length)}`;
    elKicker.textContent = s.kicker || "";
    elProg.style.width = `${((idx + 1) / slides.length) * 100}%`;
    elHead.style.color = CHALK_COLORS[idx % CHALK_COLORS.length];
    elHead.textContent = s.title || "";
    elContent.innerHTML = "";
    elLive.innerHTML = "";

    // Show code block visually right away if present so student reads code while hearing explanation
    if (s.code && s.code.code) {
      const pre = document.createElement("pre");
      pre.className = "bb-code";
      pre.innerHTML = `<code>${esc(s.code.code)}</code>`;
      elContent.appendChild(pre);
      if (s.output) {
        const out = document.createElement("div");
        out.className = "bb-output";
        out.textContent = `${L("الناتج", "Output")}: ${s.output}`;
        elContent.appendChild(out);
      }
    }

    // Build EXACT narration script — every word spoken is written verbatim on the board!
    const speakText = s.speak || [
      s.text,
      ...(s.bullets || []).slice(0, 6),
      s.example ? L("مثال: ", "Example: ") + s.example : "",
      s.tip ? L("خلي بالك: ", "Watch out: ") + s.tip : ""
    ].filter(Boolean).join(". ");

    // Prefetch next slide immediately for zero lag
    if (idx + 1 < slides.length) {
      const nx = slides[idx + 1];
      const nxSpeak = nx.speak || [nx.text, ...(nx.bullets || []).slice(0, 3)].filter(Boolean).join(". ");
      V.voice.prefetch && V.voice.prefetch(nxSpeak, teacher);
    }

    let cIdx = 0;
    let activeLine = null;
    let sawWord = false;
    await V.voice.speak(speakText || s.title, teacher, {
      onAudioStart: chunk => {
        if (destroyed || myToken !== runToken) return;
        const col = CHALK_COLORS[(idx + cIdx) % CHALK_COLORS.length];
        cIdx++;
        const pLine = document.createElement("p");
        pLine.className = "bb-spoken-line";
        pLine.style.color = col;
        elLive.appendChild(pLine);
        activeLine = pLine;
        sawWord = false;
        elBoard.scrollTop = elBoard.scrollHeight;
      },
      onWord: word => {
        if (destroyed || myToken !== runToken || !activeLine) return;
        sawWord = true;
        activeLine.textContent += (activeLine.textContent ? " " : "") + word;
        if (window.SFX && SFX.marker && Math.random() < 0.35) { try { SFX.marker(); } catch(e){} }
        elBoard.scrollTop = elBoard.scrollHeight;
      }
    });

    if (destroyed || myToken !== runToken) return;

    if (playing && idx < slides.length - 1) {
      await sleep(900);
      if (destroyed || myToken !== runToken || !playing) return;
      goSlide(idx + 1);
    } else if (idx === slides.length - 1) {
      if (!rewarded && V.xp) { rewarded = true; V.xp.add(40, L("إتمام درس سبورة", "Blackboard Lesson")); }
      opts.onComplete && opts.onComplete();
    }
  }

  V.voice.unlock();
  // Pre-download ALL lesson audio chunks up front so playback runs smoothly with ZERO waiting!
  const allScripts = slides.map(s => s.speak || [
    s.text, ...(s.bullets || []).slice(0, 6),
    s.example ? L("مثال: ", "Example: ") + s.example : "",
    s.tip ? L("خلي بالك: ", "Watch out: ") + s.tip : ""
  ].filter(Boolean).join(". "));
  elLive.innerHTML = `<div style="padding:18px;text-align:center"><div style="color:#7ef9ff;font-weight:800;margin-bottom:10px">✨ ${L("جاري تنزيل صوت الدرس بالكامل...", "Downloading full lesson audio...")} <span id="bbPreCnt">0%</span></div><div style="width:min(90%,340px);height:10px;border-radius:99px;background:rgba(255,255,255,.15);overflow:hidden;margin:0 auto"><i id="bbPreBar" style="display:block;height:100%;width:4%;background:linear-gradient(90deg,#00f0ff,#38f59a);transition:width .25s"></i></div></div>`;
  (async () => {
    try {
      await V.voice.prepareAll(allScripts, teacher, (done, total, ok = 0, fail = 0) => {
        const pc = $("#bbPreCnt", root);
        const pct = Math.round((ok / Math.max(1, total)) * 100);
        if (pc) pc.textContent = fail > 0 ? `${L("برجاء وضع مفتاح جديد", "Please add a new API key")} (${ok}/${total})` : `${pct}% (${ok}/${total})`;
        const br = $("#bbPreBar", root);
        if (br) { br.style.width = Math.max(4, pct) + "%"; if (fail > 0) br.style.background = "linear-gradient(90deg,#f59e0b,#ef4444)"; }
      });
    } catch (e) {}
    if (!destroyed) goSlide(0);
  })();
  return {close};
};

/* Helper: Launch live animated classroom teacher for ANY course lesson (Coding, Free Learning, etc.) */
V.launchCourseTeacher = (title, slides, opts = {}) => {
  const last = V.store.get("v_teacher", "m1");
  const nm = o => V.lang === "en" ? o.en : o.ar;
  const m = V.modal(`<div class="kicker">${L("المدرسين", "TEACHERS")}</div><h2>${L("اختار مدرسك", "Choose your teacher")}</h2><p class="sub">${L("كل مدرس بشكل وصوت مصري مختلف.", "Each teacher has a different look and Egyptian voice.")}</p><div class="tgrid" id="tg"></div>`);
  const tg = $("#tg", m.box);
  tg.innerHTML = V.TEACHERS.map(t => `<div class="tcard ${t.id === last ? "sel" : ""}" data-id="${t.id}"><canvas width="220" height="260"></canvas><b>${esc(nm(t))}</b><small>${esc(V.lang === "en" ? t.dEn : t.dAr)}</small><button class="try" data-t="${t.id}">${L("جرّب الصوت", "Try voice")}</button></div>`).join("");
  $$(".tcard", tg).forEach(c => { try { V.previewTeacher($("canvas", c), c.dataset.id); } catch (e) {} });
  $$(".try", tg).forEach(b => b.onclick = e => { e.stopPropagation(); V.voice.unlock(); const t = V.TEACHERS.find(x => x.id === b.dataset.t); V.voice.speak(L(`أهلاً يا ${V.name() || "بطل"}، أنا ${t.ar}. يلا نشرح الدرس ده سوا!`, `Hello ${V.name() || "there"}, I'm ${t.en}. Let's explain this together!`), t); });
  $$(".tcard", tg).forEach(c => c.onclick = () => {
    const teacher = V.TEACHERS.find(x => x.id === c.dataset.id);
    V.store.set("v_teacher", teacher.id);
    V.voice.stop(); V.voice.unlock(); window.SFX && SFX.unlock();
    m.close();
    startCoursePlayer(title, slides, teacher, opts);
  });
};

async function startCoursePlayer(title, slides, teacher, opts = {}) {
  const p = document.createElement("div");
  p.id = "player";
  p.innerHTML = `<div class="pl-top"><button id="plX">${V.ico("x")}</button><span class="live"><i></i>LIVE</span><span class="ttl">${esc(title)}</span><button id="plCalc" class="pl-calc-btn">🧮 VOLTAGE</button></div><div class="stagebox" id="stb"><canvas id="cv"></canvas><div class="say" id="say" style="display:none"></div><div class="ctl" id="ctl"><div class="seek"><i id="sk" style="width:0"></i></div><div class="r"><button id="pp">${V.ico("pause")}</button><span id="tmr">0:00</span><span class="sp"></span><button id="fs">${V.ico("expand")}</button></div></div></div>`;
  document.body.appendChild(p);
  let alive = true, paused = false;
  const cv = $("#cv", p), say = $("#say", p);
  const room = new V.Classroom(cv, {subtitle: t => { say.style.display = t ? "block" : "none"; say.textContent = t; }});
  room.setTeacher(teacher.id); room.resize(); room.start(); room.resetCancel();

  const close = () => { alive = false; room.stopSpeech(); room.stop(); V.voice.stop(); p.remove(); V.onBack = null; };
  V.onBack = () => { close(); return true; };
  $("#plX", p).onclick = close;
  const _plSci = (V.isSciSubject && V.isSciSubject(title)) || slides.some(sl => V.needsCalc && V.needsCalc((sl.title||"")+" "+(sl.text||"")+" "+(sl.example||"")));
  if (!_plSci && $("#plCalc", p)) $("#plCalc", p).style.display = "none";
  $("#plCalc", p).onclick = () => V.openCalcOverlay({teacher, greet: true});
  $("#pp", p).onclick = () => { paused = !paused; $("#pp", p).innerHTML = V.ico(paused ? "play" : "pause"); room.pause(paused); };
  $("#fs", p).onclick = () => { $("#stb", p).classList.toggle("fs"); setTimeout(() => room.resize(), 80); };

  const name = V.name() || L("يا بطل", "there");
  const colors = ["blue", "green", "purple", "orange"];
  await room.enter(); if (!alive) return;
  await room.faceClass();
  await room.say(L(`أهلاً يا ${name}! أنا ${teacher.ar}. النهارده هنشرح سوا ${title}!`, `Hello ${name}! I'm ${teacher.en}. Today we'll learn ${title}!`));

  for (let i = 0; i < slides.length && alive; i++) {
    const s = slides[i];
    $("#sk", p).style.width = `${Math.round(((i + 1) / slides.length) * 100)}%`;
    await room.eraseBoard();
    await room.write(s.title, "red");
    const talkText = s.speak || [s.title, s.text, ...(s.bullets || []).slice(0, 3)].filter(Boolean).join(". ");
    if (V.needsCalc(talkText + " " + (s.example || ""))) {
      $("#plCalc", p).classList.add("pulse-neon");
      await room.faceClass();
      await room.say(L("خلي بالك! الجزء ده ممكن تحتاج فيه آلة VOLTAGE. اضغط على زرار الآلة فوق وخلّينا نحسبها سوا!", "Heads up! You can use the VOLTAGE calculator for this part. Tap the button above!"));
    }
    const talk = room.say(talkText);
    const lines = (s.bullets || []).slice(0, 3);
    if (s.example) lines.push(L("مثال: ", "Example: ") + String(s.example).slice(0, 55));
    for (let j = 0; j < lines.length && alive; j++) {
      await room.write(lines[j], colors[(i + j) % colors.length]);
    }
    await talk;
  }
  if (!alive) return;
  V.xp && V.xp.add(50, L("حصة مع المستر", "Live Teacher Lesson"));
  await room.faceClass();
  await room.say(L(`برافو عليك يا ${name}! خلصنا الدرس كله. يلا نختبر فهمك!`, `Great job ${name}! We finished the lesson. Ready for the quiz?`));
  close();
  opts.onDone && opts.onDone();
}
})();
