/* VOLTAGE EDU AI 1.0 — Open learning (free education) */
(() => {
const {$, $$, L, esc} = V;
const pad = i => String(i + 1).padStart(2, "0");
const nm = (o, i = 0) => V.lang === "en" ? (o.en || o[2]) : (o.ar || o[1]);
let FL = null; // chosen instruction language [code, native, english]
V.mods.free = {open() { FL = D.freeLangs.find(l => l[0] === V.store.get("v_free_lang", V.lang)) || D.freeLangs[0]; V.render(langPick); }};

function langPick(page) {
  page.innerHTML = V.head(L("التعليم الحر", "OPEN LEARNING"), L("اختار لغة التعلّم", "Choose your learning language"), L("الكورسات والشرح هيكونوا بالغة اللي تختارها.", "Courses and explanations will be in the language you choose.")) + `<div class="grid">${D.freeLangs.map((l, i) => `<button class="cell" data-i="${i}"><span class="big" style="font-size:30px">${l[0].toUpperCase()}</span><span><span class="tt" style="display:block">${esc(l[1])}</span><span class="ds" style="display:block">${esc(l[2])}</span></span></button>`).join("")}</div>`;
  $$(".cell", page).forEach(b => b.onclick = () => { FL = D.freeLangs[+b.dataset.i]; V.store.set("v_free_lang", FL[0]); V.render(menu); });
}
function menu(page) {
  const items = [
    [L("إتقان لغة", "Master a language"), L("اختبار تحديد مستوى ثم مستويات من A1 لحد C1، ومتفتحش المستوى اللي بعده إلا لما تتقن.", "A placement test, then levels A1–C1; the next level unlocks only after you prove mastery."), langMastery],
    [L("كورسات المواد", "Subject courses"), L("رياضيات، علوم، تكنولوجيا، إنسانيات، أعمال، مهارات حياة، فنون، صحة.", "Maths, science, technology, humanities, business, life skills, arts, health."), cats],
    [L("كورس بموضوع من اختيارك", "Your own topic"), L("اكتب أي موضوع والمستر يصمم لك كورس كامل.", "Type any topic and get a full course."), custom],
    [L("شهاداتي", "My certificates"), L("كل الكورسات اللي أتممتها.", "All courses you have completed."), certs]
  ];
  page.innerHTML = V.head(`${L("التعليم الحر", "OPEN LEARNING")} · ${FL[1]}`, L("إيه اللي عايز تتعلمه؟", "What do you want to learn?"), L("كورسات مفصلة، اختبارات إتقان، وشهادة تقدير في الآخر.", "Detailed courses, mastery tests and a certificate at the end.")) + `<div class="list">${items.map((it, i) => V.tile(pad(i), it[0], it[1], `data-i="${i}"`)).join("")}</div>`;
  $$(".tile", page).forEach(b => b.onclick = () => V.render(p => items[+b.dataset.i][2](p)));
}
const instr = () => V.lang === "en" ? `${FL[2]} (write the whole course in ${FL[2]})` : `${FL[1]} (اكتب الكورس كله بهذه اللغة)`;

/* ---- subject courses ---- */
function cats(page) {
  page.innerHTML = V.head(L("المواد", "SUBJECTS"), L("اختار المجال", "Choose a field"), "") + `<div class="list">${D.freeCats.map((c, i) => V.tile(pad(i), nm(c), "", `data-i="${i}"`)).join("")}</div>`;
  $$(".tile", page).forEach(b => b.onclick = () => V.render(p => catPage(p, D.freeCats[+b.dataset.i])));
}
function catPage(page, c) {
  page.innerHTML = V.head(L("مجال", "FIELD"), nm(c), "") + `<div class="list">${c.courses.map((t, i) => V.tile(pad(i), V.lang === "en" ? t[1] : t[0], "", `data-i="${i}"`)).join("")}</div>`;
  $$(".tile", page).forEach(b => b.onclick = () => { const t = c.courses[+b.dataset.i]; V.render(p => levelPick(p, t[1], V.lang === "en" ? t[1] : t[0])); });
}
function levelPick(page, topicEn, title) {
  let level = "beginner";
  page.innerHTML = V.head(L("كورس", "COURSE"), title, `${L("بلغة", "in")} ${FL[1]}`) + `<div class="box" style="margin-top:18px"><div class="kicker">${L("مستواك", "YOUR LEVEL")}</div><div class="chips" id="lv">${D.coding.levels.map(l => `<button class="chip ${l[0] === level ? "on" : ""}" data-v="${l[0]}">${V.lang === "en" ? l[2] : l[1]}</button>`).join("")}</div><button class="btn block" id="go" style="margin-top:12px">${L("ابدأ الكورس", "Start the course")}</button></div>`;
  $$("#lv .chip", page).forEach(b => b.onclick = () => { level = b.dataset.v; $$("#lv .chip", page).forEach(x => x.classList.toggle("on", x === b)); });
  $("#go", page).onclick = () => V.course.open({track: "free", topic: topicEn, title: `${title} — ${FL[1]}`, lang: instr(), level, kicker: L("كورس حر", "OPEN COURSE")});
}
function custom(page) {
  page.innerHTML = V.head(L("كورس خاص", "CUSTOM COURSE"), L("اكتب الموضوع", "Type your topic"), L("أي موضوع تحب تتعلمه: من «أساسيات الفلك» لـ«إدارة الوقت».", "Anything you like: from \"basics of astronomy\" to \"time management\".")) + `<div class="box" style="margin-top:18px"><input id="ct" maxlength="100" placeholder="${L("مثال: الأمن السيبراني للمبتدئين", "e.g. Cybersecurity for beginners")}"><div class="row" style="margin-top:12px"><button class="btn" id="cg">${L("صمّم الكورس", "Design the course")}</button></div></div>`;
  $("#cg", page).onclick = () => { const t = $("#ct", page).value.trim(); if (t.length < 3) return V.toast(L("اكتب الموضوع", "Type a topic")); V.render(p => levelPick(p, t, t)); };
}
function certs(page) {
  const list = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith("c:") && k.length < 12) { const st = V.store.get(k, null); if (st && st.final && st.final.pass && st.spec) list.push(st); } } } catch (e) {}
  page.innerHTML = V.head(L("شهادات", "CERTIFICATES"), L("شهاداتي", "My certificates"), "") + (list.length ? `<div class="list">${list.map((s, i) => V.tile(pad(i), s.outline.title || s.spec.title, `${V.num(s.final.pct)}% · ${new Date(s.final.date).toLocaleDateString(V.lang === "en" ? "en-GB" : "ar-EG")}`, `data-i="${i}"`)).join("")}</div>` : `<div class="note">${L("لسه ما خلصتش أي كورس. أول شهادة بعد أول اختبار نهائي ناجح.", "No completed courses yet. Your first certificate comes after a passed final exam.")}</div>`);
  $$(".tile", page).forEach(b => b.onclick = () => V.course.open(list[+b.dataset.i].spec));
}

/* ---- language mastery with placement + gated CEFR levels ---- */
function langMastery(page) {
  page.innerHTML = V.head(L("إتقان لغة", "LANGUAGE MASTERY"), L("اختار اللغة اللي عايز تتقنها", "Pick the language to master"), L("هنحدد مستواك الأول، وبعدين تعدي كل مستوى باختبار إتقان.", "We'll find your level, then you pass each level with a mastery test.")) + `<div class="grid">${D.learnLangs.map((l, i) => `<button class="cell" data-i="${i}"><span class="big" style="font-size:30px">${l[0].toUpperCase()}</span><span><span class="tt" style="display:block">${esc(V.lang === "en" ? l[2] : l[1])}</span></span></button>`).join("")}</div>`;
  $$(".cell", page).forEach(b => b.onclick = () => V.render(p => langPath(p, D.learnLangs[+b.dataset.i])));
}
const lvSpec = (target, c) => { const tn = V.lang === "en" ? target[2] : target[1]; return {track: "free", topic: `${target[2]} — CEFR ${c[0]} (${c[2]})`, title: `${tn} — ${c[0]} · ${V.lang === "en" ? c[2] : c[1]}`, lang: V.lang === "en" ? `English for explanations, ${target[2]} for examples and dialogues` : `العربية للشرح و${target[1]} للأمثلة والحوارات`, level: c[0], kicker: `${L("إتقان لغة", "LANGUAGE MASTERY")} · ${c[0]}`}; };
function langPath(page, target) {
  const key = "lm:" + target[0], st = V.store.get(key, {start: null});
  const tn = V.lang === "en" ? target[2] : target[1];
  const unlocked = i => st.start !== null && (i === st.start || (i > st.start && V.course.passed(lvSpec(target, D.cefr[i - 1]))));
  const skipped = i => st.start !== null && i < st.start;
  page.innerHTML = V.head(L("إتقان لغة", "LANGUAGE MASTERY"), tn, L("المستويات حسب الإطار الأوروبي (CEFR).", "Levels follow the CEFR framework.")) +
    (st.start === null ? `<div class="box" style="margin-top:18px"><div class="kicker">${L("البداية", "START")}</div><h2>${L("اختبار تحديد المستوى", "Placement test")}</h2><p class="sub">${L("١٢ سؤال متدرجين. ده بيحدد تبدأ من فين، ومش بيأثر على الشهادة.", "12 graded questions to decide where you start. It doesn't affect the certificate.")}</p><div class="row" style="margin-top:12px"><button class="btn" id="pl">${L("ابدأ الاختبار", "Start the test")}</button><button class="btn line" id="pz">${L("ابدأ من A1 مباشرة", "Start from A1")}</button></div></div>` :
      `<div class="note">${L("مستوى البداية:", "Start level:")} ${D.cefr[st.start][0]} — ${L("وكل مستوى بعده بيتفتح بعد اجتياز اختبار الإتقان النهائي للمستوى اللي قبله.", "each next level unlocks after you pass the final exam of the previous one.")}</div><div class="list">${D.cefr.map((c, i) => `<button class="tile ${unlocked(i) || skipped(i) ? "" : "dim"}" data-i="${i}" ${unlocked(i) ? "" : "disabled"}><span class="num">${c[0]}</span><span><span class="tt">${esc(V.lang === "en" ? c[2] : c[1])}</span><span class="ds" style="display:block">${skipped(i) ? L("تجاوزتها بنتيجة الاختبار", "skipped by placement") : V.course.passed(lvSpec(target, c)) ? L("اجتزت المستوى", "Level passed") : unlocked(i) ? L("مفتوح", "Open") : L("مقفول", "Locked")}</span></span><span class="ar">${unlocked(i) ? V.ico("arrow") : V.ico("lock")}</span></button>`).join("")}</div><div class="row" style="margin-top:16px"><button class="btn line sm" id="rs">${V.ico("refresh")} ${L("إعادة تحديد المستوى", "Redo placement")}</button></div>`);
  const go = start => { V.store.set(key, {start}); V.render(p => langPath(p, target), {push: false}); };
  if ($("#pz", page)) $("#pz", page).onclick = () => go(0);
  if ($("#pl", page)) $("#pl", page).onclick = () => V.render(p => placement(p, target, go));
  $$(".tile[data-i]", page).forEach(b => b.onclick = () => V.course.open(lvSpec(target, D.cefr[+b.dataset.i])));
  if ($("#rs", page)) $("#rs", page).onclick = () => { V.store.del(key); V.render(p => langPath(p, target), {push: false}); };
}
function placement(page, target, go) {
  const tn = V.lang === "en" ? target[2] : target[1];
  page.innerHTML = V.head(L("اختبار تحديد المستوى", "PLACEMENT TEST"), tn, "") + `<div id="plH"><div class="spin"></div><p class="sub mut" id="plM" style="text-align:center">${L("بجهّز الأسئلة...", "Preparing questions...")}</p></div>`;
  V.retryCall("/api/learn/test", {topic: `${target[2]} placement test`, scope: `${target[2]} language levels CEFR A1 to C1, mixing vocabulary, grammar, reading and usage; the questions in ${target[2]} with options in ${target[2]}; easy first, hard last; explanations in ${V.lang === "en" ? "English" : "Arabic"}`, lang: `${target[2]}`, count: 12}, {cancelled: () => !$("#plM"), onBusy: () => { const e = $("#plM"); if (e) e.textContent = V.ERR_BUSY(); }}).then(t => {
    if (!$("#plH")) return; V.onBack = () => { if (!confirm(L("تخرج من الاختبار؟", "Leave the test?"))) return true; V.onBack = null; return false; };
    V.runQuiz($("#plH"), t.questions, {}).then(ans => { V.onBack = null; const sc = V.scoreOf(t.questions, ans), n = t.questions.length, r = sc / n, lvl = r < .25 ? 0 : r < .45 ? 1 : r < .65 ? 2 : r < .85 ? 3 : 4;
      V.render(p => { p.innerHTML = V.head(L("مستواك المقترح", "SUGGESTED LEVEL"), D.cefr[lvl][0], `${V.num(sc)} / ${V.num(n)} — ${V.lang === "en" ? D.cefr[lvl][2] : D.cefr[lvl][1]}`) + `<div class="note">${L("ده تقدير مبدئي. تقدر تبدأ من مستوى أقل لو عايز تثبّت الأساس.", "This is a rough estimate. You can start lower to strengthen the basics.")}</div><div class="row" style="margin-top:14px"><button class="btn" id="ok">${L("ابدأ من", "Start from")} ${D.cefr[lvl][0]}</button>${lvl > 0 ? `<button class="btn line" id="lo">${L("ابدأ من", "Start from")} ${D.cefr[lvl - 1][0]}</button>` : ""}</div>`; $("#ok", p).onclick = () => go(lvl); if ($("#lo", p)) $("#lo", p).onclick = () => go(lvl - 1); }, {push: false}); });
  }).catch(e => { const h = $("#plH"); if (h) h.innerHTML = `<div class="note">${esc(V.failText(e, "placement"))}</div><button class="btn" id="rt">${L("حاول تاني", "Try again")}</button>`; if ($("#rt")) $("#rt").onclick = () => V.render(p => placement(p, target, go), {push: false}); });
}
})();
