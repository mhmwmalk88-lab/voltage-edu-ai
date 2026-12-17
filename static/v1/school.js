/* VOLTAGE EDU AI 1.0 — school education (country curricula + Azhari) */
(() => {
const {$, $$, L, esc, sleep} = V;
const S = {cur: null, azhar: false, stageIdx: 0, stage: null, grade: null, gradeIdx: 0, mode: null, subject: null, unit: null, lesson: "", lessonIdx: 1, exam: null, pdf: null, outline: null, examScope: "lesson"};
const nm = o => V.lang === "en" ? (o.en || o.ar) : o.ar;
const pad = i => String(i + 1).padStart(2, "0");
const art = n => `/static/art/${n}.svg`;
const AZ_ART = {}; ["quran","quran_t","tafsir","hadith","tawheed","fiqh","seerah","islamic","usul","mustalah","aqeedah"].forEach(k => AZ_ART[k] = "subj_religion"); ["nahw","sarf","balagha","adab","reading","imla","taabir","adab_naqd","arabic"].forEach(k => AZ_ART[k] = "subj_arabic"); ["math","science","social","english","ict","physics","chemistry","biology","history","geography","philosophy"].forEach(k => AZ_ART[k] = "subj_" + k);
V.mods.school = {};

/* ---------- selection helpers ---------- */
function applyContext() {
  const c = S.cur; V.ctx.country = c ? nm({ar: c.ar, en: c.en}) : ""; V.ctx.curriculum = c ? (V.lang === "en" ? c.cur[1] : c.cur[0]) : "";
  V.ctx.grade_label = S.grade ? `${nm(S.grade)} (${nm(S.stage)})` : "";
  V.ctx.countryId = c ? c.id : "";
  if (S.cur && S.cur.id === "EG") { V.ctx.grade_label = ""; V.ctx.country = ""; }
}
function subjectsFor() {
  const c = S.cur;
  if (S.azhar) { return D.azhar.subjects(S.stageIdx, S.gradeIdx, S.grade.id).map(k => ({id: "x:" + (V.lang === "en" ? D.AZHAR_SUBJ[k][1] : D.AZHAR_SUBJ[k][0]), name: V.lang === "en" ? D.AZHAR_SUBJ[k][1] : D.AZHAR_SUBJ[k][0], art: AZ_ART[k] || "subj_default"})); }
  if (c.special === "EG") return D.EG.subjects[S.grade.id].map(k => ({id: k, name: V.lang === "en" ? D.SUBJ[k][1] : D.SUBJ[k][0], art: "subj_" + D.SUBJ[k][2]}));
  const type = D.stageType(c, S.stageIdx, S.gradeIdx);
  return D.SETS[type].map(k => ({id: "x:" + (V.lang === "en" ? D.SUBJ[k][1] : D.SUBJ[k][0]), name: V.lang === "en" ? D.SUBJ[k][1] : D.SUBJ[k][0], art: "subj_" + D.SUBJ[k][2]}));
}
function unitsFor() {
  if (S.outline && S.outline.key === `${S.azhar}|${S.cur.id}|${S.grade.id}|${S.subject.id}`) return {units: S.outline.units, kind: S.outline.kind};
  if (S.cur.special === "EG" && D.SAMPLE_UNITS[`${S.grade.id}:${S.subject.id}`]) return {units: D.SAMPLE_UNITS[`${S.grade.id}:${S.subject.id}`], kind: "sample"};
  return {units: [], kind: ""};
}
function tilesHtml(items, ds) { return `<div class="list">${items.map((it, i) => V.tile(pad(i), it.t, it.d || "", `data-i="${i}"`)).join("")}</div>`; }
function bind(page, items, fn) { $$(".tile", page).forEach(b => b.onclick = () => fn(items[+b.dataset.i], +b.dataset.i)); }
function cells(items, big) { return `<div class="grid">${items.map((it, i) => `<button class="cell" data-i="${i}">${it.img ? `<img alt="" src="${art(it.img)}" onerror="this.style.display='none'">` : `<span class="big">${esc(it.big)}</span>`}<span><span class="tt" style="display:block">${esc(it.t)}</span>${it.d ? `<span class="ds" style="display:block">${esc(it.d)}</span>` : ""}</span></button>`).join("")}</div>`; }

/* ---------- screens ---------- */
V.mods.school.openBasic = () => { S.azhar = false; S.cur = null; V.render(scCountry); };
V.mods.school.openCountry = c => { S.azhar = false; S.cur = c; V.store.set("v_country", c.id); applyContext(); V.render(scStage); };
V.mods.school.openAzhar = () => { S.azhar = true; S.cur = D.azhar; applyContext(); V.render(scStage); };
function scCountry(page) {
  const last = V.store.get("v_country", "EG"); const list = D.countries.slice().sort((a, b) => (a.id === last ? -1 : b.id === last ? 1 : 0));
  page.innerHTML = V.head(L("التعليم الأساسي", "SCHOOL EDUCATION"), L("اختار دولتك", "Choose your country"), L("لكل دولة منهجها ومراحلها. الدروس والمواد المعروضة هيكل مقترح، والفهرس الرسمي بيظهر لما ترفع كتاب المدرسة.", "Each country has its own stages and curriculum. Lists shown are suggested structures; the official index appears when you upload your school book.")) + `<div class="row" style="margin:0 0 12px"><button class="btn line sm" id="scGlobeJump">🌍 ${L("أو اختار دولتك من كوكب الأرض", "Or pick from Planet Earth")}</button></div>` + tilesHtml(list.map(c => ({t: (c.flag ? c.flag + " " : "") + nm(c), d: (V.lang === "en" ? c.cur[1] : c.cur[0])})));
  const gj = $("#scGlobeJump", page); if (gj) gj.onclick = () => V.openGlobe && V.openGlobe({mode: "school"});
  bind(page, list, c => { S.cur = c; V.store.set("v_country", c.id); applyContext(); V.render(scStage); });
}
function stagesOf() { return S.azhar ? D.azhar.stages : (S.cur.special === "EG" ? D.EG.stages : S.cur.stages); }
function scStage(page) {
  const st = stagesOf(); V.setTitle(nm({ar: S.cur.ar, en: S.cur.en}));
  page.innerHTML = V.head(L("المرحلة الدراسية", "ACADEMIC STAGE") + " · 2026-2027", L("اختار المرحلة", "Choose the stage"), nm({ar: S.cur.cur[0], en: S.cur.cur[1]})) + tilesHtml(st.map(s => ({t: nm(s), d: `${V.num(s.grades.length)} ${L("سنوات", "years")}`})));
  bind(page, st, (s, i) => { S.stage = s; S.stageIdx = i; V.render(scGrade); });
}
function scGrade(page) {
  page.innerHTML = V.head(nm(S.stage), L("اختار الصف", "Choose the grade"), "") + cells(S.stage.grades.map((g, i) => ({big: String(i + 1), t: nm(g), d: "2026-2027"})));
  $$(".cell", page).forEach(b => b.onclick = () => { const i = +b.dataset.i; S.grade = S.stage.grades[i]; S.gradeIdx = i; applyContext(); V.store.set("v_grade_txt", nm(S.grade)); V.render(scModes); });
}
const MODES = () => [
  {id: "explain", t: L("الشرح مع المستر", "Explain with a teacher"), d: L("مدرس يدخل الفصل ويشرحلك لايف على السبورة ويسألك.", "A teacher walks in and teaches live on the board.")},
  {id: "nomentor", t: L("الشرح من غير مستر", "Explain without a teacher"), d: L("سبورة سودا تفاعلية بيتكتب عليها الشرح لايف مع صوت مصري سلس بدون تأخير.", "Interactive dark chalkboard writing explanations live with smooth streaming voice.")},
  {id: "exam", t: L("امتحان", "Exam"), d: L("إنت اللي بتحدد الأسئلة والصعوبة والوقت.", "You choose questions, difficulty and time.")},
  {id: "practice", t: L("تدريب", "Practice"), d: L("حل مع تصحيح فوري وشرح لكل إجابة.", "Instant feedback with explanations.")},
  {id: "pdf", t: L("فهم الأسئلة (PDF)", "Understand questions (PDF)"), d: L("ارفع كتاب PDF والبرنامج يفهم السؤال ويشرحه.", "Upload a PDF book and get a question explained.")},
  {id: "dict", t: L("قاموس اللغويات", "Language dictionary"), d: L("معنى ومضاد وجمع وأمثلة.", "Meaning, antonym, plural, examples.")}
];
function scModes(page) {
  const m = MODES(); V.setTitle(nm(S.grade));
  page.innerHTML = V.head(nm(S.grade), L("عايز إيه النهارده؟", "What do you need today?"), "") + tilesHtml(m);
  bind(page, m, it => { S.mode = it.id; if (it.id === "dict") V.render(scDict); else if (it.id === "pdf") V.render(scPdf); else V.render(scSubjects); });
}
function scSubjects(page) {
  const subs = subjectsFor(); const md = MODES().find(x => x.id === S.mode);
  page.innerHTML = V.head(md.t, L("اختار المادة", "Choose the subject"), nm(S.grade)) + cells(subs.map(s => ({img: s.art, t: s.name})));
  $$(".cell", page).forEach(b => b.onclick = () => { S.subject = subs[+b.dataset.i]; V.render(scUnits); });
}
function scUnits(page) {
  page.innerHTML = V.head(S.subject.name, L("الوحدات والدروس", "Units & lessons"), nm(S.grade));
  const info = unitsFor(); let units = info.units;
  const note = info.kind === "book" ? L("الدروس دي من فهرس كتابك اللي رفعته.", "These lessons come from the book you uploaded.") : info.kind === "ai" ? L("اقتراح بالذكاء الاصطناعي، مش الفهرس الرسمي. ارفع الكتاب لو عايز الفهرس الحقيقي.", "AI-suggested, not the official index. Upload your book for the real one.") : info.kind === "sample" ? L("الدروس دي مقترحة. ارفع كتاب المدرسة للفهرس الرسمي.", "Suggested lessons. Upload your school book for the official index.") : L("لسه مفيش دروس للمادة دي. اقترحها بالذكاء الاصطناعي، أو ارفع الكتاب، أو اكتب اسم الدرس.", "No lessons yet. Suggest them with AI, upload the book, or type a lesson name.");
  page.insertAdjacentHTML("beforeend", `<div class="note">${note}</div><div class="row" style="margin:14px 0"><button class="btn line sm" id="uAi">${V.ico("sparkle")} ${L("اقترح دروس بالذكاء الاصطناعي", "Suggest with AI")}</button><button class="btn line sm" id="uBook">${V.ico("file")} ${L("ارفع كتاب المنهج", "Upload book")}</button><button class="btn line sm" id="uAdd">${V.ico("plus")} ${L("اكتب اسم درس", "Type a lesson")}</button></div><div id="uHost"></div>`);
  $("#uAi", page).onclick = async () => { const b = $("#uAi", page); b.disabled = true; b.textContent = "..."; try { const r = await V.retryCall("/api/units", {subject: S.subject.id}, {cancelled: () => !$("#uAi")}); S.outline = {key: `${S.azhar}|${S.cur.id}|${S.grade.id}|${S.subject.id}`, units: r.units, kind: "ai"}; V.render(scUnits, {push: false}); } catch (e) { V.toast(V.failText(e, "units")); b.disabled = false; b.textContent = L("اقترح دروس بالذكاء الاصطناعي", "Suggest with AI"); } };
  $("#uBook", page).onclick = () => uploadBook(true);
  $("#uAdd", page).onclick = () => askText(L("اسم الدرس أو الموضوع", "Lesson or topic name"), t => { S.unit = {name: L("درس إضافي", "Extra lesson"), difficulty: 1, lessons: [t]}; S.lesson = t; S.lessonIdx = 1; V.render(scLesson); });
  const host = $("#uHost", page);
  if (units.length) { host.innerHTML = `<div class="list">${units.map((u, i) => V.tile(pad(i), u.name, `${V.num(u.lessons.length)} ${L("دروس + مراجعة وامتحان شامل", "lessons + review & final exam")}`, `data-i="${i}"`)).join("")}</div>`; $$(".tile", host).forEach(b => b.onclick = () => { S.unit = units[+b.dataset.i]; V.render(scUnit); }); }
}
function askText(title, cb, ph = "") {
  const m = V.modal(`<div class="kicker">${L("إدخال", "INPUT")}</div><h2>${esc(title)}</h2><input id="atI" maxlength="140" placeholder="${esc(ph)}" style="margin:12px 0"><div class="row"><button class="btn" id="atOk">${L("تمام", "OK")}</button></div>`);
  const go = () => { const v = $("#atI", m.box).value.trim(); if (!v) return; m.close(); cb(v); }; $("#atOk", m.box).onclick = go; $("#atI", m.box).onkeydown = e => e.key === "Enter" && go(); setTimeout(() => $("#atI", m.box).focus(), 80);
}
function scUnit(page) {
  const Lz = S.unit.lessons, items = [];
  Lz.forEach((l, i) => { items.push({k: "lesson", t: l, d: `${L("الدرس", "Lesson")} ${V.num(i + 1)}`, idx: i + 1}); if ((i + 1) % 3 === 0 && i + 1 < Lz.length) items.push({k: "review", t: L(`مراجعة شاملة على الدروس ${V.num(i - 1)} إلى ${V.num(i + 1)}`, `Review: lessons ${i - 1}–${i + 1}`), d: L("مراجعة + امتحان", "Review + exam"), ls: Lz.slice(i - 2, i + 1)}); });
  items.push({k: "final", t: L("امتحان شامل على الوحدة", "Unit comprehensive exam"), d: L("كل دروس الوحدة", "All unit lessons"), ls: Lz});
  page.innerHTML = V.head(S.subject.name, S.unit.name, L("اختار الدرس", "Choose a lesson")) + tilesHtml(items);
  bind(page, items, it => { if (it.k === "lesson") { S.lesson = it.t; S.lessonIdx = it.idx; V.render(scLesson); } else { S.lesson = (it.k === "final" ? L("امتحان شامل على وحدة: ", "Unit exam: ") + S.unit.name + " — " : L("مراجعة شاملة: ", "Review: ")) + it.ls.join(V.lang === "en" ? ", " : "، "); S.lessonIdx = 0; S.examScope = it.k === "final" ? "unit" : "lesson"; if (S.mode === "practice") startPractice(); else startExam(true); } });
}
function scLesson(page) {
  S.examScope = "lesson";
  const acts = [{id: "explain", t: L("الشرح مع المستر", "Explain with a teacher"), d: L("لايف على السبورة", "Live on the board")}, {id: "nomentor", t: L("الشرح من غير مستر", "Explain without a teacher"), d: L("سبورة سودا بصوت", "Live Blackboard")}, {id: "solve", t: L("حل أسئلة على الدرس", "Practice questions"), d: L("تصحيح فوري", "Instant feedback")}, {id: "exam", t: L("امتحان على الدرس", "Exam on this lesson"), d: L("إنت اللي بتحدد الإعدادات", "You set it up")}];
  const order = S.mode === "exam" ? [3, 2, 0, 1] : S.mode === "practice" ? [2, 0, 1, 3] : S.mode === "nomentor" ? [1, 0, 2, 3] : [0, 1, 2, 3]; const list = order.map(i => acts[i]);
  page.innerHTML = V.head(S.subject.name, S.lesson, S.unit ? S.unit.name : "") + tilesHtml(list);
  bind(page, list, it => { if (it.id === "explain") pickTeacher(); else if (it.id === "nomentor") V.render(scExplain); else if (it.id === "solve") startPractice(); else startExam(false); });
}

/* ---------- book upload / PDF / dictionary ---------- */
function uploadBook(forOutline) {
  const inp = document.createElement("input"); inp.type = "file"; inp.accept = "application/pdf,.pdf";
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return; const m = V.modal(`<h2>${L("بقرأ الكتاب", "Reading the book")}</h2><div class="spin"></div>`, {close: false}); const fd = new FormData(); fd.append("file", f);
    try { const r = await fetch("/api/upload", {method: "POST", body: fd}); const d = await r.json(); if (!r.ok) throw new Error(d.error || "Upload failed"); S.pdf = d.pdf_id; m.close(); V.toast(L("الكتاب اتحفظ", "Book saved"));
      if (forOutline) { const o = await V.api("/api/pdf/outline/" + d.pdf_id); const ls = (o.items || []).filter(x => /^(الدرس|درس|Lesson)/i.test(x)), us = (o.items || []).filter(x => /^(الوحدة|وحدة|Unit)/i.test(x));
        if (ls.length) { const units = [], names = us.length ? us : [L("الوحدة الأولى", "Unit 1")]; for (let i = 0; i < ls.length; i += 4) units.push({name: names[Math.floor(i / 4)] || L(`الوحدة ${V.num(Math.floor(i / 4) + 1)}`, `Unit ${Math.floor(i / 4) + 1}`), difficulty: 1, lessons: ls.slice(i, i + 4)}); S.outline = {key: `${S.azhar}|${S.cur.id}|${S.grade.id}|${S.subject.id}`, units, kind: "book"}; V.render(scUnits, {push: false}); } else V.toast(L("مقدرتش ألاقي عناوين دروس واضحة. اكتب اسم الدرس بنفسك.", "No clear lesson titles found. Type a lesson name."), 4000); }
      else V.render(V.cur, {push: false});
    } catch (e) { m.close(); V.toast(e.message, 4000); } };
  inp.click();
}
function scPdf(page) {
  page.innerHTML = V.head(L("فهم الأسئلة", "UNDERSTAND QUESTIONS"), L("ارفع كتابك واسأل", "Upload your book and ask"), L("البرنامج بيقرأ الكتاب ويفهم السؤال ويشرحه خطوة بخطوة.", "It reads the book and explains the question step by step.")) +
    `<div class="box" style="margin-top:18px"><button class="btn line" id="pUp">${V.ico("file")} ${L("ارفع كتاب PDF", "Upload PDF")}</button><div id="pName" class="note">${S.pdf ? L("فيه كتاب جاهز", "A book is loaded") : L("لسه ما رفعتش كتاب", "No book yet")}</div><label class="lb">${L("السؤال", "Question")}</label><textarea id="pQ" placeholder="${L("اكتب السؤال أو الصق نصه", "Type or paste the question")}"></textarea><div class="row" style="margin-top:12px"><button class="btn" id="pGo">${L("افهم السؤال", "Explain it")}</button></div></div><div id="pOut"></div>`;
  $("#pUp", page).onclick = () => { const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".pdf"; inp.onchange = async () => { const f = inp.files[0]; if (!f) return; $("#pName", page).textContent = "..."; const fd = new FormData(); fd.append("file", f); try { const r = await fetch("/api/upload", {method: "POST", body: fd}), d = await r.json(); if (!r.ok) throw new Error(d.error); S.pdf = d.pdf_id; $("#pName", page).textContent = `${d.filename} — ${d.pages}`; } catch (e) { $("#pName", page).textContent = e.message; } }; inp.click(); };
  $("#pGo", page).onclick = async () => { const q = $("#pQ", page).value.trim(); if (!S.pdf) return V.toast(L("ارفع كتاب PDF الأول", "Upload a PDF first")); if (!q) return V.toast(L("اكتب السؤال", "Type the question")); const out = $("#pOut", page); out.innerHTML = `<div class="spin"></div><p class="sub mut" id="pB" style="text-align:center"></p>`;
    try { const r = await V.retryCall("/api/pdf/solve", {pdf_id: S.pdf, question: q, subject: "x:" + (S.subject ? S.subject.name : "general")}, {onBusy: () => { const e = $("#pB"); if (e) e.textContent = V.ERR_BUSY(); }});
      out.innerHTML = `<div class="box" style="margin-top:16px"><div class="kicker">${L("المطلوب", "WHAT IS ASKED")}</div><p>${esc(r.understanding)}</p></div>${(r.givens || []).length ? `<div class="box"><div class="kicker">${L("المعطيات", "GIVEN")}</div><p>${r.givens.map(esc).join("<br>")}</p></div>` : ""}${(r.steps || []).map((s, i) => `<div class="box"><div class="kicker">${L("خطوة", "STEP")} ${V.num(i + 1)}</div><h3>${esc(s.title)}</h3><p>${esc(s.work)}</p>${s.board ? `<pre class="code" style="margin-top:8px">${esc(s.board)}</pre>` : ""}</div>`).join("")}<div class="box" style="border-width:2px"><div class="kicker">${L("الإجابة", "ANSWER")}</div><h3>${esc(r.final_answer)}</h3></div>${r.common_mistake ? `<div class="note">${esc(r.common_mistake)}</div>` : ""}`; } catch (e) { out.innerHTML = `<div class="note">${esc(V.failText(e, "pdf"))}</div>`; } };
}
function scDict(page) {
  page.innerHTML = V.head(L("قاموس اللغويات", "DICTIONARY"), L("معنى وجمع ومضاد وأمثلة", "Meaning, plural, antonym, examples"), "") + `<div class="box" style="margin-top:18px"><label class="lb">${L("لغة الكلمة", "Language")}</label><select id="dL"><option value="arabic">العربية</option><option value="english">English</option></select><label class="lb">${L("الكلمة", "Word")}</label><input id="dW"><div class="row" style="margin-top:12px"><button class="btn" id="dGo">${L("ابحث", "Search")}</button></div></div><div id="dOut"></div>`;
  const go = async () => { const w = $("#dW", page).value.trim(); if (!w) return; const out = $("#dOut", page); out.innerHTML = `<div class="spin"></div><p class="sub mut" id="dB" style="text-align:center"></p>`;
    try { const r = await V.retryCall("/api/dictionary", {word: w, language: $("#dL", page).value}, {onBusy: () => { const e = $("#dB"); if (e) e.textContent = V.ERR_BUSY(); }}); out.innerHTML = `<div class="box" style="margin-top:16px">${dictHtml(r)}</div>`; } catch (e) { out.innerHTML = `<div class="note">${esc(V.failText(e, "dict"))}</div>`; } };
  $("#dGo", page).onclick = go; $("#dW", page).onkeydown = e => e.key === "Enter" && go();
}
function dictHtml(r) { const skip = new Set(["ok", "history", "word"]); const rows = []; (function walk(o, p) { for (const k in o) { const v = o[k]; if (skip.has(k) || v == null || v === "") continue; if (Array.isArray(v)) rows.push(`<p><b>${esc(p + k)}:</b> ${v.map(x => typeof x === "object" ? esc(JSON.stringify(x)) : esc(x)).join(V.lang === "en" ? ", " : "، ")}</p>`); else if (typeof v === "object") walk(v, k + " › "); else rows.push(`<p><b>${esc(p + k)}:</b> ${esc(v)}</p>`); } })(r, ""); return rows.join(""); }

/* ---------- explain without a teacher ---------- */
function scExplain(page) {
  page.innerHTML = V.head(S.subject.name, S.lesson, L("شرح من غير مستر", "Explained without a teacher")) + `<div id="xHost"><div class="spin"></div><p class="sub mut" id="xB" style="text-align:center">${L("بجهّز الشرح...", "Preparing the explanation...")}</p></div>`;
  (async () => {
    try { const d = await V.retryCall("/api/explain", {subject: S.subject.id, lesson: S.lesson}, {cancelled: () => !$("#xHost"), onBusy: () => { const e = $("#xB"); if (e) e.textContent = V.ERR_BUSY(); }}); if (!$("#xHost")) return; renderExplain($("#xHost"), d); }
    catch (e) { const h = $("#xHost"); if (h) h.innerHTML = `<div class="note">${esc(V.failText(e, "explain"))}</div><button class="btn" id="xRe">${L("حاول تاني", "Try again")}</button>`; if ($("#xRe")) $("#xRe").onclick = () => V.render(scExplain, {push: false}); }
  })();
}
function renderExplain(host, d) {
  const nar = V.TEACHERS[0]; let reading = false;
  const buildSlides = () => {
    const sl = [];
    if (d.hook) sl.push({kicker: L("البداية", "HOOK"), title: S.lesson, text: d.hook, speak: d.hook});
    if (d.intro) sl.push({kicker: L("مقدمة", "INTRO"), title: L("فكرة الدرس", "Lesson Overview"), text: d.intro, speak: d.intro});
    (d.sections || []).forEach((sec, i) => sl.push({kicker: `${V.num(i + 1)} / ${V.num((d.sections || []).length)}`, title: sec.heading, text: sec.text, bullets: sec.bullets || [], example: sec.example, tip: sec.tip}));
    if ((d.summary || []).length) sl.push({kicker: L("الخلاصة", "SUMMARY"), title: L("أهم ما في الدرس", "Key Takeaways"), bullets: d.summary});
    if ((d.memory_tricks || []).length) sl.push({kicker: L("حيل للحفظ", "MEMORY TRICKS"), title: L("احفظها بسهولة", "Remember Easily"), bullets: d.memory_tricks});
    return sl;
  };
  const launchBB = () => V.openBlackboard({
    title: S.lesson,
    slides: buildSlides(),
    teacher: nar,
    onSwitchTeacher: () => pickTeacher(),
    onQuiz: (d.mini_quiz || []).length ? () => { const qh = $("#xQuiz", host); if (qh) qh.scrollIntoView({behavior: "smooth"}); } : null
  });
  host.innerHTML = `<div class="mode-cards" style="margin:12px 0 18px">
    <button class="mode-card mc-board" id="xLaunchBB"><div class="mc-ico">${V.ico("play", 24)}</div><div class="mc-body"><b>${L("افتح السبورة السودا لايف", "Open Live Blackboard")}</b><small>${L("شرح مكتوب لايف خطوة بخطوة مع صوت مصري سلس", "Animated chalkboard with streaming Egyptian voice")}</small></div><span class="ar">${V.ico("arrow")}</span></button>
    <button class="mode-card mc-teacher" id="xSwitchT"><div class="mc-ico">${V.ico("user", 24)}</div><div class="mc-body"><b>${L("شرح مع المستر", "Switch to Teacher")}</b><small>${L("مدرس لايف يشرح ويسألك ويستخدم آلة VOLTAGE", "Animated teacher + interactive questions + calculator")}</small></div><span class="ar">${V.ico("arrow")}</span></button>
  </div>${d.hook ? `<div class="hero"><div class="kicker">${L("البداية", "HOOK")}</div><p style="font-size:20px;line-height:1.7;font-weight:700">${esc(d.hook)}</p></div>` : ""}
    <div class="row" style="margin:16px 0"><button class="btn line sm" id="xRead">${V.ico("volume")} ${L("اسمع الشرح", "Read aloud")}</button></div>
    ${d.intro ? `<div class="prose"><p>${esc(d.intro)}</p></div>` : ""}
    ${(d.sections || []).map((s, i) => `<div class="box" data-sec="${i}" style="margin-top:14px"><div class="kicker">${V.num(i + 1)} / ${V.num(d.sections.length)}</div><h2>${esc(s.heading)}</h2><div class="prose"><p>${esc(s.text)}</p>${(s.bullets || []).length ? `<ul>${s.bullets.map(b => `<li>${esc(b)}</li>`).join("")}</ul>` : ""}${s.example ? `<div class="note"><b>${L("مثال", "Example")}:</b> ${esc(s.example)}</div>` : ""}${s.tip ? `<div class="note"><b>${L("خلي بالك", "Watch out")}:</b> ${esc(s.tip)}</div>` : ""}</div></div>`).join("")}
    ${(d.summary || []).length ? `<div class="box" style="margin-top:14px;border-width:2px"><div class="kicker">${L("الخلاصة", "SUMMARY")}</div><div class="prose"><ul>${d.summary.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div></div>` : ""}
    ${(d.memory_tricks || []).length ? `<div class="box dim" style="margin-top:14px"><div class="kicker">${L("حيل للحفظ", "MEMORY TRICKS")}</div><div class="prose"><ul>${d.memory_tricks.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div></div>` : ""}
    ${d.note ? `<div class="note">${esc(d.note)}</div>` : ""}
    ${(d.mini_quiz || []).length ? `<h2 style="margin-top:28px">${L("اختبر فهمك", "Check your understanding")}</h2><div id="xQuiz"></div>` : ""}`;
  $("#xLaunchBB", host).onclick = launchBB;
  $("#xSwitchT", host).onclick = () => pickTeacher();
  setTimeout(() => { if ($("#xLaunchBB", host)) launchBB(); }, 180);
  $("#xRead", host).onclick = async () => { if (reading) { reading = false; V.voice.stop(); $("#xRead", host).innerHTML = `${V.ico("volume")} ${L("اسمع الشرح", "Read aloud")}`; return; } reading = true; V.voice.unlock(); $("#xRead", host).innerHTML = `${V.ico("pause")} ${L("إيقاف", "Stop")}`;
    const parts = [d.hook, d.intro, ...(d.sections || []).map(s => s.heading + ". " + s.text)].filter(Boolean);
    for (let i = 0; i < parts.length && reading; i++) { const sec = i >= (d.hook ? 1 : 0) + (d.intro ? 1 : 0) ? $$("[data-sec]", host)[i - (d.hook ? 1 : 0) - (d.intro ? 1 : 0)] : null; if (sec) { sec.scrollIntoView({behavior: "smooth", block: "center"}); sec.style.borderWidth = "3px"; } await V.voice.speak(parts[i], nar); if (sec) sec.style.borderWidth = "1px"; }
    reading = false; $("#xRead", host).innerHTML = `${V.ico("volume")} ${L("اسمع الشرح", "Read aloud")}`; };
  V.onBack = () => { V.voice.stop(); V.onBack = null; return false; };
  const qh = $("#xQuiz", host); if (qh) V.runQuiz(qh, d.mini_quiz, {instant: true}).then(ans => { const sc = V.scoreOf(d.mini_quiz, ans); qh.innerHTML = `<div class="hero"><div class="kicker">${L("نتيجتك", "YOUR SCORE")}</div><div class="big">${V.num(sc)} / ${V.num(d.mini_quiz.length)}</div></div>`; });
}

/* ---------- exam builder / runner ---------- */
const EX = {count: 20, mode: "graded", dist: {easy: 6, medium: 8, hard: 6}, time: "auto", style: "mixed", focus: ""};
const chips = (id, opts, cur) => `<div class="chips" id="${id}">${opts.map(([v, t]) => `<button class="chip ${String(v) === String(cur) ? "on" : ""}" data-v="${v}">${t}</button>`).join("")}</div>`;
function startExam(comp) { S.comprehensive = !!comp; S.exam = {...EX, dist: {...EX.dist}, count: comp ? 25 : 20}; V.render(scExamSetup); }
function autoMin() { const e = S.exam, d = S.unit ? S.unit.difficulty || 0 : 1, f = {easy: .8, medium: 1, hard: 1.3, graded: 1, custom: 1}[e.mode] || 1; return Math.max(5, Math.round(e.count * 1.5 * f * (.85 + .15 * d))); }
function scExamSetup(page) {
  const e = S.exam; page.innerHTML = V.head(L("الامتحان", "EXAM"), L("جهّز امتحانك", "Build your exam"), S.lesson) + `<div id="exSet"></div>`;
  const draw = () => { const sum = e.dist.easy + e.dist.medium + e.dist.hard, mins = e.time === "auto" ? autoMin() : e.time === "none" ? 0 : +e.time;
    $("#exSet", page).innerHTML = `<div class="box" style="margin-top:18px">
      <label class="lb">${L("عدد الأسئلة", "Questions")}</label>${chips("cC", [10, 15, 20, 25, 30].map(n => [n, V.num(n)]), e.count)}
      <label class="lb">${L("الصعوبة", "Difficulty")}</label>${chips("cM", [["easy", L("سهل", "Easy")], ["medium", L("متوسط", "Medium")], ["hard", L("صعب", "Hard")], ["graded", L("متدرج", "Graded")], ["custom", L("مخصص", "Custom")]], e.mode)}
      ${e.mode === "custom" ? `<div class="stat">${[["easy", L("سهل", "Easy")], ["medium", L("متوسط", "Medium")], ["hard", L("صعب", "Hard")]].map(([k, n]) => `<div><span>${n}</span><b>${V.num(e.dist[k])}</b><button class="btn line sm" data-k="${k}" data-d="-1">−</button> <button class="btn line sm" data-k="${k}" data-d="1">+</button></div>`).join("")}</div><div class="note">${L("المجموع", "Total")} ${V.num(sum)} / ${V.num(e.count)}</div>` : ""}
      <label class="lb">${L("الوقت", "Time")}</label>${chips("cT", [["auto", L(`تلقائي (${V.num(autoMin())} د)`, `Auto (${autoMin()} min)`)], [10, L("١٠ د", "10 min")], [20, L("٢٠ د", "20 min")], [30, L("٣٠ د", "30 min")], [45, L("٤٥ د", "45 min")], ["none", L("بدون وقت", "No timer")]], e.time)}
      <label class="lb">${L("نوع الأسئلة", "Question style")}</label>${chips("cS", [["mixed", L("متنوعة", "Mixed")], ["understanding", L("فهم واستنتاج", "Understanding")], ["application", L("تطبيق ومسائل", "Application")], ["recall", L("حفظ ومعلومات", "Recall")]], e.style)}
      <label class="lb">${L("عايز تركّز على إيه؟ (اختياري)", "Focus on (optional)")}</label><textarea id="cF" maxlength="300">${esc(e.focus)}</textarea>
      <div class="note">${L("الأسئلة بيألفها الذكاء الاصطناعي وممكن يغلط أحيانًا، راجع الإجابات مع المدرس أو الكتاب.", "Questions are AI-generated and can contain mistakes; check with your teacher or book.")}</div>
      <button class="btn block" id="cGo" ${e.mode === "custom" && sum !== e.count ? "disabled" : ""}>${L("ابدأ الامتحان", "Start exam")} · ${mins ? V.num(mins) + L(" دقيقة", " min") : L("بدون وقت", "no timer")}</button></div>`;
    const bd = (id, fn) => $$(`#${id} .chip`, page).forEach(b => b.onclick = () => { fn(b.dataset.v); draw(); });
    bd("cC", v => { e.count = +v; if (e.mode === "custom") e.dist = {easy: 0, medium: e.count, hard: 0}; }); bd("cM", v => { e.mode = v; if (v === "custom") { const a = Math.round(e.count * .3); e.dist = {easy: a, medium: e.count - 2 * a, hard: a}; } }); bd("cT", v => e.time = v); bd("cS", v => e.style = v);
    $$(".stat button", page).forEach(b => b.onclick = () => { const k = b.dataset.k, nv = e.dist[k] + (+b.dataset.d); if (nv >= 0 && nv <= e.count) e.dist[k] = nv; draw(); });
    $("#cF", page).oninput = ev => e.focus = ev.target.value; $("#cGo", page).onclick = buildExam; };
  draw();
}
async function buildExam() {
  const e = S.exam, mins = e.time === "auto" ? autoMin() : e.time === "none" ? 0 : +e.time;
  V.render(p => { p.innerHTML = V.head(L("الامتحان", "EXAM"), L("بجهّز الامتحان", "Preparing the exam"), `${V.num(e.count)} ${L("سؤال", "questions")}`) + `<div class="spin"></div><p class="sub mut" id="bM" style="text-align:center">${L("المستر بيألف الأسئلة...", "The teacher is writing the questions...")}</p>`; });
  const guard = () => !$("#bM");
  try { const q = await V.retryCall("/api/quiz", {subject: S.subject.id, lesson: S.lesson, exam_mode: true, count: e.count, level_mode: e.mode, distribution: e.dist, style: e.style, focus: e.focus, scope: S.examScope}, {cancelled: guard, onBusy: () => { const m = $("#bM"); if (m) m.textContent = V.ERR_BUSY(); }}); if (guard()) return;
    S.qs = q; runExam(mins * 60);
  } catch (er) { if (guard()) return; V.render(p => { p.innerHTML = V.head("", L("المستر عنده مشكلة", "Something went wrong"), "") + `<div class="note">${esc(V.failText(er, "exam"))}</div><button class="btn" id="rt">${L("حاول تاني", "Try again")}</button>`; $("#rt", p).onclick = buildExam; }, {push: false}); }
}
function runExam(totalSec) {
  const q = S.qs; let left = totalSec, timer = null, finished = false; const noTimer = totalSec === 0; const mm = s => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  V.render(page => {
    page.innerHTML = V.head(L("الامتحان", "EXAM"), q.title || S.lesson, "") + `<div id="eqHost"></div>`;
    const done = ans => { if (finished) return; finished = true; clearInterval(timer); V.onBack = null; showResult(q.questions, ans); };
    const host = $("#eqHost", page);
    const timerHtml = `<span class="badge fill" id="eqT">${noTimer ? "∞" : mm(left)}</span>`;
    // runQuiz handles one-at-a-time; time-up forces submission of what exists
    let current = []; const origRun = V.runQuiz(host, q.questions, {timerHtml}); origRun.then(done);
    timer = noTimer ? null : setInterval(() => { left--; const t = $("#eqT"); if (t) t.textContent = mm(Math.max(0, left)); if (left <= 0) { clearInterval(timer); if (!finished) { finished = true; V.onBack = null; showResult(q.questions, q.questions.map(() => null), true); } } }, 1000);
    V.onBack = () => { if (!confirm(L("تخرج من الامتحان؟ مش هيتحفظ.", "Leave the exam? Progress will be lost."))) return true; finished = true; clearInterval(timer); V.onBack = null; return false; };
  });
}
async function showResult(questions, ans, timeUp) {
  const sc = V.scoreOf(questions, ans), pct = Math.round(sc / questions.length * 100);
  try { await V.api("/api/submit-quiz", {subject: S.subject.id, title: S.qs.title, questions, answers: questions.map((_, i) => ans[i] ?? null)}); } catch (e) {}
  V.render(page => { page.innerHTML = V.head(timeUp ? L("الوقت خلص", "TIME IS UP") : L("النتيجة", "RESULT"), `${V.num(sc)} / ${V.num(questions.length)}`, `${V.num(pct)}% — ${pct >= 85 ? L("ممتاز", "Excellent") : pct >= 60 ? L("كويس، شوية مراجعة", "Good — a little review") : L("مفيش مشكلة، هنشرحها تاني", "No problem — let's review")}`) + `<div class="prog"><i style="width:${pct}%"></i></div>` + V.reviewHtml(questions, ans); }, {push: false});
}
async function startPractice() {
  V.render(p => { p.innerHTML = V.head(L("تدريب", "PRACTICE"), L("بجهّز الأسئلة", "Preparing questions"), "") + `<div class="spin"></div><p class="sub mut" id="bM" style="text-align:center"></p>`; });
  try { const q = await V.retryCall("/api/quiz", {subject: S.subject.id, lesson: S.lesson, exam_mode: false, count: 10, level: "متوسط"}, {cancelled: () => !$("#bM"), onBusy: () => { const m = $("#bM"); if (m) m.textContent = V.ERR_BUSY(); }}); if (!$("#bM")) return;
    V.render(p => { p.innerHTML = V.head(L("تدريب", "PRACTICE"), S.lesson, "") + `<div id="prH"></div>`; V.runQuiz($("#prH", p), q.questions, {instant: true}).then(ans => { const sc = V.scoreOf(q.questions, ans); $("#prH", p).innerHTML = `<div class="hero"><div class="kicker">${L("نتيجتك", "YOUR SCORE")}</div><div class="big">${V.num(sc)} / ${V.num(q.questions.length)}</div></div>`; }); }, {push: false});
  } catch (e) { if ($("#bM")) { V.toast(V.failText(e, "practice"), 4000); V.back(); } }
}

/* ---------- teacher choice + live player ---------- */
function pickTeacher() {
  const last = V.store.get("v_teacher", "m1");
  const m = V.modal(`<div class="kicker">${L("المدرسين", "TEACHERS")}</div><h2>${L("اختار مدرسك", "Choose your teacher")}</h2><p class="sub">${L("كل مدرس بشكل وصوت مختلف.", "Each teacher has a different look and voice.")}</p><div class="tgrid" id="tg"></div>`);
  const tg = $("#tg", m.box); tg.innerHTML = V.TEACHERS.map(t => `<div class="tcard ${t.id === last ? "sel" : ""}" data-id="${t.id}"><canvas width="220" height="260"></canvas><b>${esc(nm(t))}</b><small>${esc(V.lang === "en" ? t.dEn : t.dAr)}</small><button class="try" data-t="${t.id}">${L("جرّب الصوت", "Try voice")}</button></div>`).join("");
  $$(".tcard", tg).forEach(c => { try { V.previewTeacher($("canvas", c), c.dataset.id); } catch (e) { console.error(e); } });
  $$(".try", tg).forEach(b => b.onclick = e => { e.stopPropagation(); V.voice.unlock(); const t = V.TEACHERS.find(x => x.id === b.dataset.t); V.voice.speak(L(`أهلاً يا ${V.name() || "بطل"}، أنا ${t.ar}. يلا نذاكر سوا!`, `Hello ${V.name() || "there"}, I'm ${t.en}. Let's learn together!`), t); });
  $$(".tcard", tg).forEach(c => c.onclick = () => { S.teacher = V.TEACHERS.find(x => x.id === c.dataset.id); V.store.set("v_teacher", S.teacher.id); V.voice.stop(); V.voice.unlock(); window.SFX && SFX.unlock(); m.close(); openPlayer(); });
}
let room = null, gen = 0;
function closePlayer() { const p = $("#player"); if (!p) return; gen++; if (room) { room.stopSpeech(); room.stop(); room = null; } V.voice.stop(); try { if (V.A && V.A.restoreOrientation) V.A.restoreOrientation(); } catch (e) {} p.remove(); V.onBack = null; V.onHome = null; }
async function openPlayer() {
  const my = ++gen, alive = () => my === gen && $("#player");
  const p = document.createElement("div"); p.id = "player";
  p.innerHTML = `<div class="pl-top"><button id="plX">${V.ico("x")}</button><span class="live"><i></i>LIVE</span><span class="ttl">${esc(S.lesson)}</span><button id="plCalc" class="pl-calc-btn" title="VOLTAGE" style="display:${(V.isSciSubject && V.isSciSubject((S.subject && S.subject.name) || S.lesson)) ? "inline-flex" : "none"}">🧮 VOLTAGE</button></div><div class="stagebox" id="stb"><canvas id="cv"></canvas><div class="say" id="say" style="display:none"></div><div class="bubble" id="bubble" style="display:none"></div><div class="ctl" id="ctl"><div class="seek"><i id="sk" style="width:0"></i></div><div class="r"><button id="pp">${V.ico("pause")}</button><span id="tmr">0:00</span><span class="sp"></span><button id="fs">${V.ico("expand")}</button></div></div><div class="prep" id="prep"><div class="spin" id="psp"></div><div class="msg2" id="pmsg"></div><strong id="pcnt">0:00</strong><small class="mut" id="psub"></small></div></div>`;
  document.body.appendChild(p); V.onBack = () => { closePlayer(); return true; }; V.onHome = () => { closePlayer(); return false; };
  $("#plX", p).onclick = closePlayer; $("#plCalc", p).onclick = () => V.openCalcOverlay({teacher: S.teacher, greet: true}); try { if (V.A && V.A.setLandscape) V.A.setLandscape(); } catch (e) {}
  const box = $("#stb", p), cv = $("#cv", p), say = $("#say", p), ctl = $("#ctl", p); let ht; const show = () => { ctl.classList.remove("off"); clearTimeout(ht); ht = setTimeout(() => ctl.classList.add("off"), 3000); }; box.addEventListener("pointerdown", show); show();
  $("#fs", p).onclick = () => { box.classList.toggle("fs"); setTimeout(() => room && room.resize(), 80); try { if (!document.fullscreenElement && box.requestFullscreen) box.requestFullscreen().catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} };
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) { box.classList.remove("fs"); setTimeout(() => room && room.resize(), 80); } }); addEventListener("resize", () => room && room.resize());
  let paused = false; $("#pp", p).onclick = () => { paused = !paused; $("#pp", p).innerHTML = V.ico(paused ? "play" : "pause"); room && room.pause(paused); };
  const t0 = Date.now(), tk = setInterval(() => { if (!$("#player")) return clearInterval(tk); const s = Math.floor((Date.now() - t0) / 1000); $("#tmr", p).textContent = V.fmtT(s); $("#sk", p).style.width = Math.min(96, s / 6) + "%"; }, 1000);
  /* preparation counter counts UP and freezes while there is a problem */
  const preps = [L("المستر بيرتّب الكوباية على الترابيزة", "The teacher is setting his cup down"), L("المستر بيدوّر على المقلمة", "The teacher is looking for his pencil case"), L("المستر بيمسح السبورة", "The teacher is cleaning the board"), L("المستر بيسخّن صوته", "The teacher is warming up his voice")];
  let secs = 0, counting = true; const setPrep = (msg, sub) => { const m = $("#pmsg", p), s = $("#psub", p); if (m) m.textContent = msg; if (s) s.textContent = sub; }; setPrep(V.pick(preps), L("المستر بيحضّر الحصة", "Preparing the lesson"));
  const ct = setInterval(() => { if (counting) { secs++; const e = $("#pcnt", p); if (e) e.textContent = V.fmtT(secs); if (secs % 4 === 0) { const m = $("#pmsg", p); if (m) m.textContent = V.pick(preps); } } }, 1000);
  let data;
  try { data = await V.retryCall("/api/lesson/start", {subject: S.subject.id, lesson: S.lesson, grade_id: S.cur && S.cur.special === "EG" ? S.grade.id : "p6"}, {cancelled: () => !alive(), onTry: n => { counting = true; setPrep(V.pick(preps), n > 1 ? `${L("محاولة رقم", "Attempt")} ${V.num(n)}` : L("المستر بيحضّر الحصة", "Preparing the lesson")); }, onBusy: (code, n) => { counting = false; setPrep(code === "NETWORK" ? L("مفيش اتصال بالإنترنت، بنحاول تاني", "No internet — retrying") : V.ERR_BUSY(), `${L("محاولة رقم", "Attempt")} ${V.num(n)} — ${L("العداد واقف لحد ما المستر يرد", "the counter pauses until the teacher answers")}`); }}); }
  catch (e) { clearInterval(ct); counting = false; if (!alive()) return; const key = e.code === "AI_SETUP"; $("#prep", p).innerHTML = `<div class="kicker">${key ? L("المفتاح", "KEY") : L("المستر", "TEACHER")}</div><div class="msg2">${key ? L("المستر مش قادر يتصل. راجع مفتاح Gemini من الإعدادات.", "Can't reach the AI. Check your Gemini key.") : V.ERR_TIRED()}</div><strong style="font-size:30px">${V.fmtT(secs)}</strong><div class="row mid"><button class="btn" id="pr">${L("حاول تاني", "Try again")}</button>${key ? `<button class="btn line" id="pset">${L("الإعدادات", "Settings")}</button>` : ""}</div>`; if (!key) V.recordIncident(e.code || "SERVER_ERROR", "lesson/start"); $("#pr", p).onclick = () => { closePlayer(); openPlayer(); }; if ($("#pset", p)) $("#pset", p).onclick = () => { closePlayer(); V.dataForm(false); }; return; }
  clearInterval(ct); if (!alive()) return;
  // Pre-download ALL initial lesson audio chunks with a visible progress bar BEFORE the teacher speaks!
  try {
    const _nm = V.name() || L("يا بطل", "there"), _tn = nm(S.teacher);
    const _greet = L(`أهلاً أهلاً يا ${_nm}! أنا ${_tn}. النهارده هنذاكر سوا ${S.lesson}. جاهز؟`, `Hello ${_nm}! I'm ${_tn}. Today we'll study ${S.lesson}. Ready?`);
    const _objs = (data.objectives && data.objectives.length) ? (L("أهداف الدرس: ", "Lesson goals: ") + data.objectives.slice(0, 3).join(V.lang === "en" ? ", " : "، ")) : "";
    const _seg = data.segment || {};
    const _initTexts = [_greet, _objs, _seg.explanation || "", (_seg.checkpoint && _seg.checkpoint.question) || ""].filter(Boolean);
    const prepEl = $("#prep", p);
    if (prepEl && V.voice && V.voice.prepareAll && _initTexts.length) {
      prepEl.innerHTML = `<div class="kicker">✨ GEMINI TTS</div><div class="msg2">${L("جاري تنزيل صوت الدرس بالكامل...", "Downloading full lesson audio...")}</div><div class="prog" style="width:min(82%,320px);margin:12px auto 8px;height:10px;border-radius:99px;background:rgba(255,255,255,.12);overflow:hidden"><i id="vpBar" style="display:block;height:100%;width:4%;background:linear-gradient(90deg,#00f0ff,#38f59a);transition:width .25s"></i></div><strong id="vpPct" style="font-size:24px;color:#7ef9ff">0%</strong><small class="mut" id="vpSub">${L("يتم التجهيز عشان الشرح يشتغل بدون تقطيع", "Preparing smooth uninterrupted audio")}</small>`;
      const _res = await V.voice.prepareAll(_initTexts, S.teacher, (done, total, ok = 0, fail = 0) => {
        const pct = Math.round((ok / Math.max(1, total)) * 100);
        const br = $("#vpBar", p), pc = $("#vpPct", p), sb = $("#vpSub", p);
        if (br) {
          br.style.width = Math.max(4, pct) + "%";
          br.style.background = fail > 0 ? "linear-gradient(90deg,#f59e0b,#ef4444)" : "linear-gradient(90deg,#00f0ff,#38f59a)";
        }
        if (pc) pc.textContent = pct + "%";
        if (sb) sb.textContent = fail > 0
          ? L(`برجاء وضع مفتاح جديد (نجح ${ok} • تعذّر ${fail})`, `Please add a new API key (ok ${ok} • failed ${fail})`)
          : `${ok} / ${total}`;
      });
      if (_res && _res.ok === 0 && _res.fail > 0) await new Promise(r => setTimeout(r, 1200));
    }
  } catch (e) {}
  if (!alive()) return;
  const _prepDone = $("#prep", p); if (_prepDone) _prepDone.remove();
  try { if (V.A && V.A.markLessonAttended) V.A.markLessonAttended(); } catch (e) {}
  room = new V.Classroom(cv, {subtitle: t => { say.style.display = t ? "block" : "none"; say.textContent = t; }}); room.setTeacher(S.teacher.id); room.resize(); room.start(); room.resetCancel();
  try { await runLesson(room, data, alive); } catch (e) { if (!alive()) return; console.error(e); V.recordIncident("CLIENT_ERROR", "lesson/run"); const b = $("#bubble"); if (b) { b.style.display = "block"; b.textContent = V.ERR_TIRED(); } }
}
async function lessonCall(url, body, alive) { const b = $("#bubble"); try { return await V.retryCall(url, body, {cancelled: () => !alive(), onBusy: () => { if (b) { b.style.display = "block"; b.textContent = V.ERR_BUSY(); } }, onTry: () => { if (b) b.style.display = "none"; }}); } finally { if (b) b.style.display = "none"; } }
const ask = (q, opts) => new Promise(res => { const b = document.createElement("div"); b.className = "qbox"; b.innerHTML = `<h4>${esc(q)}</h4>${opts.map((o, i) => `<button class="opt" data-i="${i}">${esc(o)}</button>`).join("")}`; $("#stb").appendChild(b); $$(".opt", b).forEach(x => x.onclick = () => { $$(".opt", b).forEach(y => y.disabled = true); res({i: +x.dataset.i, el: x, box: b}); }); });
const yesno = q => new Promise(res => { const b = document.createElement("div"); b.className = "qbox"; b.innerHTML = `<h4>${esc(q)}</h4><div class="row2"><button class="pri" id="yy">${L("أيوه فهمت", "Yes, I got it")}</button><button id="nn">${L("لأ، اشرح تاني", "No, explain again")}</button></div>`; $("#stb").appendChild(b); $("#yy", b).onclick = () => { b.remove(); res(true); }; $("#nn", b).onclick = () => { b.remove(); res(false); }; });
async function runLesson(R, d, alive) {
  const name = V.name() || L("يا بطل", "there"), colors = ["blue", "green", "purple", "orange"], tn = nm(S.teacher);
  await R.enter(); if (!alive()) return;
  await R.faceClass(); await R.ahem(); await R.say(L(`أهلاً أهلاً يا ${name}! أنا ${tn}. النهارده هنذاكر سوا ${S.lesson}. جاهز؟`, `Hello ${name}! I'm ${tn}. Today we'll study ${S.lesson}. Ready?`)); await R.laugh();
  await R.write(d.title || S.lesson, "blue");
  if (d.objectives && d.objectives.length) { await R.faceClass(); await R.say(L("أهداف الدرس: ", "Lesson goals: ") + d.objectives.slice(0, 3).join(V.lang === "en" ? ", " : "، ")); }
  let idx = 0, seg = d.segment;
  while (seg && alive()) {
    await teachSegment(R, seg, colors, idx, name, alive); if (!alive()) return;
    let ok = false, cp = seg.checkpoint;
    while (!ok && alive()) {
      await R.faceClass(); await R.say(L(`${name}، ركّز معايا في السؤال ده.`, `${name}, focus on this question.`));
      const a = await ask(cp.question, cp.options), right = a.i === cp.correct_index; a.el.classList.add(right ? "ok" : "no");
      if (right) { SFX.ding(); ok = true; await R.laugh(); await R.say(cp.feedback || L("برافو عليك!", "Well done!")); a.box.remove(); }
      else { SFX.oops(); a.box.remove(); R.T.brow = 1; await R.say(L("قربت! خلّيني أعيد الجزء ده بسرعة.", "Close! Let me go over this part again.")); await R.say((seg.explanation || "").split(/[.؟!]/).slice(0, 2).join(". ")); if (cp.hint) await R.say(L("تلميح: ", "Hint: ") + cp.hint);
        try { const nq = await lessonCall("/api/lesson/checkpoint", {session_id: d.session_id, index: idx, avoid: cp.question}, alive); cp = nq.checkpoint; } catch (e) { if (!alive()) return; } }
    }
    if (!alive()) return;
    const got = await yesno(L("فهمت الجزء ده؟", "Did you understand this part?")); await R.say(got ? L("عفارم عليك!", "Great job!") : L("ولا يهمك، هشرحها بطريقة تانية خالص.", "No worries, I'll explain it a different way."));
    if (!got) { try { const rt = await lessonCall("/api/lesson/reteach", {session_id: d.session_id, index: idx}, alive); await R.eraseBoard(); await teachSegment(R, rt.segment, colors, idx, name, alive); } catch (e) { if (!alive()) return; await R.say(V.failText(e, "lesson/reteach")); } continue; }
    let nx; try { nx = await lessonCall("/api/lesson/next", {session_id: d.session_id, index: idx}, alive); } catch (e) { if (!alive()) return; await R.say(V.failText(e, "lesson/next")); break; }
    if (nx.completed) break; seg = nx.segment; idx = nx.index;
    if (idx % 2 === 0) { await R.faceClass(); await R.sip(); await R.cough(); }
  }
  if (!alive()) return;
  await R.faceClass(); await R.say(L(`خلصنا الدرس يا ${name}! كنت ممتاز. امتحن نفسك بعد الحصة.`, `We're done, ${name}! You were great. Test yourself now.`)); await R.laugh();
  const m = V.modal(`<div class="kicker">${L("انتهت الحصة", "CLASS ENDED")}</div><h2>${L("تحب تمتحن نفسك؟", "Want to test yourself?")}</h2><div class="stack" style="margin-top:14px"><button class="btn block" id="gEx">${L("امتحان على الدرس", "Exam on this lesson")}</button><button class="btn line block" id="gBk">${L("رجوع", "Back")}</button></div>`, {close: false});
  $("#gEx", m.box).onclick = () => { m.close(); closePlayer(); startExam(false); }; $("#gBk", m.box).onclick = () => { m.close(); closePlayer(); };
}
async function teachSegment(R, seg, colors, idx, name, alive) {
  await R.eraseBoard(); await R.faceClass();
  if (idx % 2 === 1 && Math.random() < .6) await R.say(L(`يا ${name}، الجزء ده مهم أوي!`, `${name}, this part is important!`));
  const fullTxt = `${seg.title || ""} ${seg.explanation || ""} ${seg.example || ""} ${(seg.board_lines || []).join(" ")}`;
  const calcBtn = $("#plCalc");
  if (seg.needs_calculator || (V.needsCalc && V.needsCalc(fullTxt))) {
    if (calcBtn) { calcBtn.style.display = "inline-flex"; calcBtn.classList.add("pulse-neon"); }
    await R.faceClass();
    await R.say(L(`الجزء ده هتحتاج فيه تستخدم آلة VOLTAGE عشان تحسبها معايا! اضغط على زرار VOLTAGE فوق وأنا هكمّل معاك وإنت بتحسب.`, `You'll need the VOLTAGE calculator for this part! Tap the VOLTAGE button above and I'll guide you while you calculate.`));
  } else if (calcBtn) { calcBtn.classList.remove("pulse-neon"); }
  if (V.voice && V.voice.prepareAll && seg.explanation) {
    try { await V.voice.prepareAll([seg.explanation, (seg.checkpoint && seg.checkpoint.question) || ""], S.teacher); } catch(e){}
  }
  const talk = R.say(seg.explanation || seg.title);
  const lines = [seg.title, ...(seg.board_lines || []).slice(0, 3)]; if (seg.example) lines.push(L("مثال: ", "Example: ") + String(seg.example).slice(0, 60));
  for (let i = 0; i < lines.length; i++) { if (!alive()) return; await R.write(lines[i], i === 0 ? "red" : colors[(i + idx) % colors.length]); }
  await talk;
}
})();
