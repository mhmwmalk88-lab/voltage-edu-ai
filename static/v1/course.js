/* VOLTAGE EDU AI 1.0 — shared course engine */
(() => {
const {$, $$, L, esc} = V;
const PASS = 0.8;
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const pad = i => String(i + 1).padStart(2, "0");

const keyOf = spec => hash([spec.track, spec.topic, spec.lang || "ar", spec.level || "", spec.codeLang || ""].join("|"));
V.course = {
  keyOf,
  status(spec) { return V.store.get("c:" + keyOf(spec), null); },
  passed(spec) { const s = V.store.get("c:" + keyOf(spec), null); return !!(s && s.final && s.final.pass); },
  open(spec) {
    const key = keyOf(spec);
    const sk = "c:" + key; let st = V.store.get(sk, null);
    const save = () => V.store.set(sk, st);
    const lessonKey = (m, l) => `${m}.${l}`;
    const totalLessons = () => st.outline.modules.reduce((a, m) => a + m.lessons.length, 0);
    const doneCount = () => Object.keys(st.done).length;
    const modDone = i => st.outline.modules[i].lessons.every((_, l) => st.done[lessonKey(i, l)]);
    const modPassed = i => !!(st.tests[i] && st.tests[i].pass);
    const allPassed = () => st.outline.modules.every((_, i) => modPassed(i));
    const locked = i => i > 0 && !modPassed(i - 1);

    const home = page => {
      V.setTitle(spec.title || spec.topic);
      if (!st) { page.innerHTML = V.head(spec.kicker || L("كورس", "COURSE"), spec.title || spec.topic, spec.desc || "") + `<div class="spin"></div><p class="sub mut" id="cM" style="text-align:center">${L("بصمّم الكورس...", "Designing the course...")}</p>`;
        V.retryCall("/api/learn/outline", {track: spec.track, topic: spec.topic, lang: spec.lang || "ar", level: spec.level || "beginner"}, {cancelled: () => !$("#cM"), onBusy: () => { const e = $("#cM"); if (e) e.textContent = V.ERR_BUSY(); }}).then(o => { st = {outline: o, spec: {track: spec.track, topic: spec.topic, title: spec.title, lang: spec.lang, level: spec.level, codeLang: spec.codeLang, run: spec.run, kicker: spec.kicker}, done: {}, tests: {}, final: null, started: Date.now()}; save(); if ($("#cM")) V.render(home, {push: false}); })
          .catch(e => { if ($("#cM")) page.innerHTML = V.head("", L("المستر عنده مشكلة", "Something went wrong"), "") + `<div class="note">${esc(V.failText(e, "course/outline"))}</div><button class="btn" id="rt">${L("حاول تاني", "Try again")}</button>`; const r = $("#rt", page); if (r) r.onclick = () => V.render(home, {push: false}); }); return; }
      const o = st.outline, pct = Math.round(doneCount() / Math.max(1, totalLessons()) * 100);
      page.innerHTML = V.head(spec.kicker || L("كورس", "COURSE"), o.title || spec.title, o.description || "") +
        `<div class="stat"><div><b>${V.num(pct)}%</b><span>${L("التقدم", "Progress")}</span></div><div><b>${V.num(doneCount())}/${V.num(totalLessons())}</b><span>${L("الدروس", "Lessons")}</span></div><div><b>${V.num(st.outline.modules.filter((_, i) => modPassed(i)).length)}/${V.num(o.modules.length)}</b><span>${L("اختبارات الإتقان", "Mastery tests")}</span></div></div><div class="prog"><i style="width:${pct}%"></i></div>
        <div class="note">${L("لازم تجتاز اختبار كل وحدة بنسبة ٨٠٪ أو أكتر عشان تفتح اللي بعدها، وفي الآخر اختبار نهائي وشهادة تقدير.", "Pass each module test with 80% or more to unlock the next; at the end there is a final exam and a certificate.")}</div>` +
        o.modules.map((m, i) => `<div class="box ${locked(i) ? "dim" : ""}" style="margin-top:16px"><div class="kicker">${L("وحدة", "MODULE")} ${V.num(i + 1)} ${locked(i) ? "· " + L("مقفولة", "LOCKED") : modPassed(i) ? "· " + L("اجتزتها", "PASSED") + " " + V.num(st.tests[i].pct) + "%" : ""}</div><h2>${esc(m.title)}</h2>
          <div class="list" style="margin-top:8px">${m.lessons.map((l, j) => `<button class="tile ${locked(i) ? "dim" : ""}" data-m="${i}" data-l="${j}" ${locked(i) ? "disabled" : ""}><span class="num">${st.done[lessonKey(i, j)] ? V.ico("check", 18) : pad(j)}</span><span><span class="tt" style="font-size:18px">${esc(l.title)}</span>${l.summary ? `<span class="ds" style="display:block">${esc(l.summary)}</span>` : ""}</span><span class="ar">${locked(i) ? V.ico("lock") : V.ico("arrow")}</span></button>`).join("")}</div>
          <button class="btn ${modDone(i) && !locked(i) ? "" : "line"} block" style="margin-top:14px" data-test="${i}" ${modDone(i) && !locked(i) ? "" : "disabled"}>${V.ico("trophy")} ${L("اختبار إتقان الوحدة", "Module mastery test")}</button></div>`).join("") +
        `<div class="box" style="margin-top:16px;border-width:2px"><div class="kicker">${L("المرحلة الأخيرة", "FINAL STAGE")}</div><h2>${L("الاختبار النهائي والشهادة", "Final exam & certificate")}</h2>${st.final && st.final.pass ? `<p class="sub">${L("اجتزت الاختبار النهائي بنسبة", "You passed the final exam with")} ${V.num(st.final.pct)}%</p><button class="btn block" id="cCert">${V.ico("cert")} ${L("شهادة التقدير", "Your certificate")}</button>` : `<p class="sub">${allPassed() ? L("جاهز! الاختبار النهائي ١٥ سؤال.", "Ready! The final exam has 15 questions.") : L("يفتح بعد ما تجتاز كل اختبارات الوحدات.", "Unlocks after you pass every module test.")}</p><button class="btn block ${allPassed() ? "" : "line"}" id="cFinal" ${allPassed() ? "" : "disabled"}>${V.ico("trophy")} ${L("ابدأ الاختبار النهائي", "Start final exam")}</button>`}</div>
        <div class="row" style="margin-top:18px"><button class="btn line sm" id="cReset">${V.ico("trash")} ${L("إعادة الكورس من الأول", "Reset course")}</button></div>`;
      $$("[data-l]", page).forEach(b => b.onclick = () => V.render(p => lesson(p, +b.dataset.m, +b.dataset.l)));
      $$("[data-test]", page).forEach(b => b.onclick = () => V.render(p => test(p, +b.dataset.test)));
      if ($("#cFinal", page)) $("#cFinal", page).onclick = () => V.render(p => test(p, -1));
      if ($("#cCert", page)) $("#cCert", page).onclick = () => certificate();
      $("#cReset", page).onclick = () => { if (confirm(L("تمسح تقدمك في الكورس ده؟", "Erase your progress in this course?"))) { V.store.del(sk); st = null; V.render(home, {push: false}); } };
    };

    /* ----- lesson ----- */
    const lessonCache = {}; const lk = (m, l) => `l:${key}:${m}.${l}`;
    const lesson = (page, m, l) => {
      const mod = st.outline.modules[m], ls = mod.lessons[l]; V.setTitle(ls.title);
      page.innerHTML = V.head(`${L("وحدة", "MODULE")} ${V.num(m + 1)} · ${L("درس", "LESSON")} ${V.num(l + 1)}`, ls.title, mod.title) + `<div id="lsH"><div class="spin"></div><p class="sub mut" id="lsM" style="text-align:center">${L("بجهّز الدرس...", "Preparing the lesson...")}</p></div>`;
      const cached = V.store.get(lk(m, l), null);
      const show = d => { if ($("#lsH")) renderLesson($("#lsH"), d, m, l); };
      if (cached) return show(cached);
      V.retryCall("/api/learn/lesson", {track: spec.track, topic: spec.topic, module: mod.title, lesson: ls.title, lang: spec.lang || "ar", level: spec.level || "beginner", code_lang: spec.codeLang || ""}, {cancelled: () => !$("#lsM"), onBusy: () => { const e = $("#lsM"); if (e) e.textContent = V.ERR_BUSY(); }})
        .then(d => { try { V.store.set(lk(m, l), d); } catch (e) {} show(d); })
        .catch(e => { const h = $("#lsH"); if (h) h.innerHTML = `<div class="note">${esc(V.failText(e, "course/lesson"))}</div><button class="btn" id="rt">${L("حاول تاني", "Try again")}</button>`; if ($("#rt")) $("#rt").onclick = () => V.render(p => lesson(p, m, l), {push: false}); });
    };
    const paras = t => String(t || "").split(/\n{1,}/).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join("");
    function runnable(lang) { return spec.run && ["html", "css", "javascript", "js"].includes(String(lang).toLowerCase()); }
    function runCode(box, lang, code) {
      const l = String(lang).toLowerCase(); let doc;
      if (l === "html" || l === "css") doc = l === "css" ? `<style>${code}</style><div class="demo"><h1>Heading</h1><p>Paragraph</p><button>Button</button></div>` : code;
      else doc = `<body style="font-family:monospace;padding:8px"><pre id="o" style="margin:0;white-space:pre-wrap"></pre><script>const o=document.getElementById('o');const w=(...a)=>{o.textContent+=a.map(x=>typeof x==='object'?JSON.stringify(x):String(x)).join(' ')+'\\n'};console.log=w;console.error=(...a)=>w('Error:',...a);window.onerror=(m)=>{w('Error: '+m)};try{${code.replace(/<\/script>/gi, "<\\/script>")}}catch(e){w('Error: '+e.message)}<\/script></body>`;
      box.innerHTML = `<iframe class="iframe-box" sandbox="allow-scripts" srcdoc="${esc(doc)}" title="output"></iframe>`;
    }
    function renderLesson(host, d, m, l) {
      const mod = st.outline.modules[m];
      const lsTitle = mod.lessons[l].title;
      const toSlides = () => {
        const sl = [];
        if ((d.objectives || []).length) sl.push({kicker: L("أهداف الدرس", "OBJECTIVES"), title: lsTitle, bullets: d.objectives});
        (d.sections || []).forEach((s, i) => sl.push({kicker: `${V.num(i + 1)} / ${V.num((d.sections || []).length)}`, title: s.heading, text: s.text, bullets: s.bullets || [], code: s.code, output: s.output}));
        if ((d.key_points || []).length) sl.push({kicker: L("أهم النقاط", "KEY POINTS"), title: L("الخلاصة", "Summary"), bullets: d.key_points});
        return sl;
      };
      const startBB = () => V.openBlackboard({
        title: lsTitle,
        slides: toSlides(),
        onSwitchTeacher: () => V.launchCourseTeacher(lsTitle, toSlides(), {onDone: () => { const qz = $("#qz", host); if (qz) qz.scrollIntoView({behavior: "smooth"}); }}),
        onQuiz: (d.quiz || []).length ? () => { const qz = $("#qz", host); if (qz) qz.scrollIntoView({behavior: "smooth"}); } : null
      });
      const startTeacher = () => V.launchCourseTeacher(lsTitle, toSlides(), {onDone: () => { const qz = $("#qz", host); if (qz) qz.scrollIntoView({behavior: "smooth"}); }});
      host.innerHTML = `<div class="mode-cards" style="margin:6px 0 18px">
        <button class="mode-card mc-teacher" id="cWithTeacher"><div class="mc-ico">${V.ico("user", 22)}</div><div class="mc-body"><b>${L("تعليم مع المستر", "With a Teacher")}</b><small>${L("مدرس لايف يشرحلك الدرس ويساعدك بآلة VOLTAGE", "Live animated teacher explains & uses VOLTAGE calculator")}</small></div><span class="ar">${V.ico("arrow")}</span></button>
        <button class="mode-card mc-board" id="cBlackboard"><div class="mc-ico">${V.ico("play", 22)}</div><div class="mc-body"><b>${L("تعليم بدون مستر (سبورة سودا)", "Without Teacher (Blackboard)")}</b><small>${L("سبورة سودا بتكتب الشرح والكود مع صوت مصري سلس", "Interactive chalkboard writing text & code with voice")}</small></div><span class="ar">${V.ico("arrow")}</span></button>
      </div>
      ${(V.isSciSubject && V.isSciSubject(lsTitle + " " + (spec.title || "") + " " + (spec.id || ""))) ? `<div class="row" style="margin-bottom:14px"><button class="btn line sm" id="cOpenCalc">🧮 ${L("افتح آلة VOLTAGE", "Open VOLTAGE Calculator")}</button></div>` : ""}
      ${(d.objectives || []).length ? `<div class="box dim"><div class="kicker">${L("أهداف الدرس", "OBJECTIVES")}</div><div class="prose"><ul>${d.objectives.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div></div>` : ""}
        ${(d.sections || []).map((s, i) => `<div class="box" style="margin-top:14px"><div class="kicker">${V.num(i + 1)} / ${V.num(d.sections.length)}</div><h2>${esc(s.heading)}</h2><div class="prose">${paras(s.text)}${(s.bullets || []).length ? `<ul>${s.bullets.map(b => `<li>${esc(b)}</li>`).join("")}</ul>` : ""}${s.code && s.code.code ? `<pre class="code"><code>${esc(s.code.code)}</code></pre><div class="row" style="margin-bottom:12px"><button class="btn line sm" data-copy="${i}">${V.ico("copy")} ${L("نسخ", "Copy")}</button>${runnable(s.code.lang) ? `<button class="btn sm" data-run="${i}">${V.ico("play")} ${L("شغّل", "Run")}</button>` : ""}</div><div id="out${i}"></div>${s.output ? `<div class="note"><b>${L("الناتج", "Output")}:</b> <code>${esc(s.output)}</code></div>` : ""}` : ""}</div></div>`).join("")}
        ${(d.key_points || []).length ? `<div class="box" style="margin-top:14px;border-width:2px"><div class="kicker">${L("أهم النقاط", "KEY POINTS")}</div><div class="prose"><ul>${d.key_points.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div></div>` : ""}
        ${d.practice && d.practice.prompt ? `<div class="box" style="margin-top:14px"><div class="kicker">${L("تمرين", "PRACTICE")}</div><p>${esc(d.practice.prompt)}</p>${d.practice.hint ? `<p class="small mut">${L("تلميح", "Hint")}: ${esc(d.practice.hint)}</p>` : ""}<textarea id="pr" class="${spec.codeLang || spec.run ? "code" : ""}" placeholder="${L("اكتب إجابتك هنا", "Write your answer here")}">${esc(d.practice.starter_code || "")}</textarea><div class="row" style="margin-top:10px">${spec.run ? `<button class="btn line sm" id="prRun">${V.ico("play")} ${L("شغّل", "Run")}</button>` : ""}<button class="btn sm" id="prCk">${V.ico("sparkle")} ${L("راجع إجابتي", "Review my answer")}</button></div><div id="prOut"></div></div>` : ""}
        ${(d.quiz || []).length ? `<h2 style="margin-top:26px">${L("اختبر فهمك", "Check your understanding")}</h2><div id="qz"></div>` : ""}
        <div class="row" style="margin-top:22px"><button class="btn" id="lsDone">${V.ico("check")} ${L("خلصت الدرس", "Mark as done")}</button></div>`;
      $("#cWithTeacher", host).onclick = startTeacher;
      $("#cBlackboard", host).onclick = startBB;
      if ($("#cOpenCalc", host)) $("#cOpenCalc", host).onclick = () => V.openCalcOverlay({greet: true});
      $$("[data-copy]", host).forEach(b => b.onclick = () => V.copyText(d.sections[+b.dataset.copy].code.code));
      $$("[data-run]", host).forEach(b => b.onclick = () => { const i = +b.dataset.run; runCode($("#out" + i, host), d.sections[i].code.lang, d.sections[i].code.code); });
      if ($("#prRun", host)) $("#prRun", host).onclick = () => { const lg = (d.sections.find(s => s.code && s.code.lang) || {code: {lang: spec.codeLang || "javascript"}}).code.lang; runCode($("#prOut", host), spec.codeLang === "html" ? "html" : (runnable(lg) ? lg : "javascript"), $("#pr", host).value); };
      if ($("#prCk", host)) $("#prCk", host).onclick = async () => { const txt = $("#pr", host).value.trim(); if (!txt) return V.toast(L("اكتب إجابتك الأول", "Write your answer first")); const out = $("#prOut", host); out.innerHTML = `<div class="spin"></div>`;
        try { const r = await V.retryCall("/api/chat", {mode: "tutor", messages: [{role: "user", text: `${L("أنا بتعلم", "I am learning")}: ${spec.topic}.\n${L("التمرين", "Exercise")}: ${d.practice.prompt}\n${L("إجابتي", "My answer")}:\n${txt}\n${L("راجع إجابتي باختصار: قل لي هل هي صحيحة، وصحّح الأخطاء، وأعطني نصيحة واحدة للتحسين.", "Review it briefly: is it correct, fix mistakes, and give one improvement tip.")}`}]}); out.innerHTML = `<div class="note" style="white-space:pre-wrap">${V.md(r.reply)}</div>`; } catch (e) { out.innerHTML = `<div class="note">${esc(V.failText(e, "course/review"))}</div>`; } };
      const qh = $("#qz", host); if (qh) V.runQuiz(qh, d.quiz, {instant: true}).then(ans => { qh.innerHTML = `<div class="hero"><div class="kicker">${L("نتيجتك", "SCORE")}</div><div class="big">${V.num(V.scoreOf(d.quiz, ans))} / ${V.num(d.quiz.length)}</div></div>`; });
      $("#lsDone", host).onclick = () => { st.done[lessonKey(m, l)] = true; save(); V.toast(L("اتسجل", "Saved")); V.back(); };
    }

    /* ----- mastery / final test ----- */
    const test = (page, mi) => {
      const final = mi < 0, mod = final ? null : st.outline.modules[mi]; V.setTitle(final ? L("الاختبار النهائي", "Final exam") : mod.title);
      page.innerHTML = V.head(final ? L("اختبار نهائي", "FINAL EXAM") : `${L("وحدة", "MODULE")} ${V.num(mi + 1)}`, final ? spec.title || spec.topic : mod.title, L("لازم ٨٠٪ أو أكتر للنجاح.", "You need 80% or more to pass.")) + `<div id="tsH"><div class="spin"></div><p class="sub mut" id="tsM" style="text-align:center">${L("بجهّز الأسئلة...", "Preparing questions...")}</p></div>`;
      const scope = final ? st.outline.modules.map(m => m.title).join("; ") : `${mod.title}: ${mod.lessons.map(x => x.title).join("; ")}`;
      V.retryCall("/api/learn/test", {topic: spec.topic, scope, lang: spec.lang || "ar", count: final ? 15 : 10}, {cancelled: () => !$("#tsM"), onBusy: () => { const e = $("#tsM"); if (e) e.textContent = V.ERR_BUSY(); }}).then(t => {
        if (!$("#tsH")) return; V.onBack = () => { if (!confirm(L("تخرج من الاختبار؟", "Leave the test?"))) return true; V.onBack = null; return false; };
        V.runQuiz($("#tsH"), t.questions, {}).then(ans => { V.onBack = null; const sc = V.scoreOf(t.questions, ans), pct = Math.round(sc / t.questions.length * 100), pass = pct >= PASS * 100;
          if (final) st.final = {pass, pct, date: Date.now()}; else st.tests[mi] = {pass: pass || (st.tests[mi] && st.tests[mi].pass), pct: Math.max(pct, (st.tests[mi] && st.tests[mi].pct) || 0)}; save();
          V.render(p => { p.innerHTML = V.head(pass ? L("اجتزت", "PASSED") : L("لسه", "NOT YET"), `${V.num(sc)} / ${V.num(t.questions.length)}`, `${V.num(pct)}% — ${pass ? L("ممتاز، أنت متقن المطلوب.", "Excellent — you've mastered this.") : L("محتاج مراجعة بسيطة. راجع الدروس وجرّب تاني (الأسئلة هتتغير).", "A little review needed. Revisit the lessons and retry (new questions each time).")}`) + `<div class="prog"><i style="width:${pct}%"></i></div><div class="row" style="margin:16px 0">${pass && final ? `<button class="btn" id="tsCert">${V.ico("cert")} ${L("شهادة التقدير", "Certificate")}</button>` : ""}<button class="btn line" id="tsBack">${L("رجوع للكورس", "Back to course")}</button></div>` + V.reviewHtml(t.questions, ans); const b = $("#tsBack", p); if (b) b.onclick = () => { V.stack = V.stack.filter(f => f !== home); V.render(home, {push: false}); }; const c = $("#tsCert", p); if (c) c.onclick = certificate; }, {push: false}); });
      }).catch(e => { const h = $("#tsH"); if (h) h.innerHTML = `<div class="note">${esc(V.failText(e, "course/test"))}</div><button class="btn" id="rt">${L("حاول تاني", "Try again")}</button>`; if ($("#rt")) $("#rt").onclick = () => V.render(p => test(p, mi), {push: false}); });
    };

    /* ----- certificate ----- */
    const certificate = async () => {
      const name = V.name() || L("الطالب", "Student"); const W = 1600, H = 1131; const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d");
      g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.strokeStyle = "#fff"; g.lineWidth = 8; g.strokeRect(46, 46, W - 92, H - 92); g.lineWidth = 2; g.strokeRect(78, 78, W - 156, H - 156);
      [[78, 78], [W - 78, 78], [78, H - 78], [W - 78, H - 78]].forEach(([x, y]) => { g.fillStyle = "#fff"; g.fillRect(x - 12, y - 12, 24, 24); });
      const logo = new Image(); logo.src = "/static/v1/logo-mark.png"; await new Promise(r => { logo.onload = r; logo.onerror = r; }); if (logo.naturalWidth) g.drawImage(logo, W / 2 - 70, 120, 140, 140);
      const ctr = (t, y, font, color = "#fff") => { g.fillStyle = color; g.font = font; g.textAlign = "center"; g.fillText(t, W / 2, y); };
      ctr("C E R T I F I C A T E   O F   A C H I E V E M E N T", 330, "600 34px system-ui,sans-serif", "#cfcfcf"); ctr("شهادة تقدير", 405, "800 64px system-ui,'Noto Sans Arabic',sans-serif");
      ctr(V.lang === "en" ? "This certifies that" : "تشهد VOLTAGE EDU AI بأن", 490, "400 32px system-ui,'Noto Sans Arabic',sans-serif", "#bdbdbd");
      let fs = 96; g.font = `800 ${fs}px system-ui,'Noto Sans Arabic',sans-serif`; while (g.measureText(name).width > W - 360 && fs > 40) { fs -= 4; g.font = `800 ${fs}px system-ui,'Noto Sans Arabic',sans-serif`; } ctr(name, 600, `800 ${fs}px system-ui,'Noto Sans Arabic',sans-serif`);
      g.fillStyle = "#fff"; g.fillRect(W / 2 - 300, 630, 600, 2);
      ctr(V.lang === "en" ? "has successfully completed the course" : "قد أتمّ بنجاح كورس", 705, "400 32px system-ui,'Noto Sans Arabic',sans-serif", "#bdbdbd");
      const title = (st.outline.title || spec.title || spec.topic); let ts = 64; g.font = `700 ${ts}px system-ui,'Noto Sans Arabic',sans-serif`; while (g.measureText(title).width > W - 300 && ts > 30) { ts -= 3; g.font = `700 ${ts}px system-ui,'Noto Sans Arabic',sans-serif`; } ctr(title, 800, `700 ${ts}px system-ui,'Noto Sans Arabic',sans-serif`);
      const when = new Date(st.final.date).toLocaleDateString(V.lang === "en" ? "en-GB" : "ar-EG", {year: "numeric", month: "long", day: "numeric"}), id = "VEA-" + hash(name + title + st.final.date).toUpperCase();
      ctr(`${V.lang === "en" ? "Final score" : "الدرجة النهائية"}: ${st.final.pct}%   ·   ${when}`, 880, "500 30px system-ui,'Noto Sans Arabic',sans-serif", "#e0e0e0");
      g.fillStyle = "#fff"; g.fillRect(W / 2 - 160, 990, 320, 2); ctr("VOLTAGE EDU AI", 1030, "800 28px system-ui,sans-serif"); ctr(id, 1068, "500 20px ui-monospace,monospace", "#9a9a9a");
      ctr(V.lang === "en" ? "Internal certificate of appreciation — not an accredited qualification." : "شهادة تقدير داخلية من التطبيق وليست مؤهلاً معتمدًا رسميًا.", 1100, "400 18px system-ui,'Noto Sans Arabic',sans-serif", "#777");
      const url = cv.toDataURL("image/png");
      const m = V.modal(`<div class="kicker">${L("شهادة", "CERTIFICATE")}</div><h2>${L("مبروك!", "Congratulations!")}</h2><img src="${url}" alt="certificate" style="width:100%;border:1px solid #fff;margin:10px 0"><div class="row"><button class="btn" id="ceS">${V.ico("download")} ${L("حفظ الصورة", "Save image")}</button><button class="btn line" id="ceSh">${V.ico("share")} ${L("مشاركة", "Share")}</button></div>`);
      $("#ceS", m.box).onclick = async () => { try { if (V.A && V.A.saveImageBase64) { V.A.saveImageBase64(url.split(",")[1], `VOLTAGE-certificate-${id}.png`); V.toast(L("اتحفظت في الصور", "Saved to Pictures")); } else { const a = document.createElement("a"); a.href = url; a.download = `${id}.png`; document.body.appendChild(a); a.click(); a.remove(); } } catch (e) { V.toast(L("تعذر الحفظ", "Could not save")); } };
      $("#ceSh", m.box).onclick = async () => { try { const blob = await (await fetch(url)).blob(); const f = new File([blob], `${id}.png`, {type: "image/png"}); if (navigator.canShare && navigator.canShare({files: [f]})) await navigator.share({files: [f], title: "VOLTAGE EDU AI"}); else V.toast(L("المشاركة مش متاحة هنا، استخدم حفظ الصورة", "Sharing isn't available here — use Save")); } catch (e) {} };
    };

    V.render(home);
  }
};
})();
