/* VOLTAGE EDU AI 5.1 — app flow */
(() => {
const $ = (s, r = document) => r.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const pick = a => a[Math.floor(Math.random() * a.length)];
const A = window.VoltageAndroid || null;
const S = {stack: [], stage: null, grade: null, mode: null, subject: null, unit: null, lesson: null, teacher: null, pdf: null, name: localStorage.getItem("v_name") || "", seed: 0, qs: null, vc: 0, ver: "", exam: null};
const art = n => `/static/art/${n}.svg`;
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const PAL = [["#ff4fa3","#7a3cff"],["#00c6ff","#3a63ff"],["#00e6a8","#0a7ea4"],["#ffb020","#ff3d6e"],["#b04dff","#2f6bff"],["#2effa0","#00a2ff"],["#ff6a3d","#c2185b"],["#ffd000","#ff6a00"]];
const fmtT = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/* ---- theme: a new neon hue + a new card colour order on every launch ---- */
(function theme() {
  const n = parseInt(localStorage.getItem("v_launch") || "0", 10) + 1; localStorage.setItem("v_launch", n);
  S.seed = (n * 3 + Math.floor(Math.random() * 8)) % 8;
  const h = Math.floor(Math.random() * 360); document.documentElement.style.setProperty("--h", h); document.documentElement.style.setProperty("--h2", (h + 80 + Math.floor(Math.random() * 120)) % 360);
})();
const col = i => PAL[(i + S.seed) % PAL.length];

/* ---- background particles + motivation ---- */
(function fx() {
  const c = $("#fx"), g = c.getContext("2d"); let W, H, P = [];
  const sz = () => { W = c.width = innerWidth; H = c.height = innerHeight; }; sz(); addEventListener("resize", sz);
  const em = ["⭐", "✨", "💡", "📚", "🚀", "🎯", "💫", "🔥"];
  for (let i = 0; i < 26; i++) P.push({x: Math.random() * 2000, y: Math.random() * 1200, v: .2 + Math.random() * .7, r: 6 + Math.random() * 14, e: Math.random() < .35 ? pick(em) : null, a: Math.random() * 6, hue: 170 + Math.random() * 160});
  (function loop() { g.clearRect(0, 0, W, H); for (const p of P) { p.y -= p.v; p.a += .01; if (p.y < -30) { p.y = H + 30; p.x = Math.random() * W; } const x = (p.x % W) + Math.sin(p.a) * 14; g.globalAlpha = .55; if (p.e) { g.font = p.r * 1.8 + "px serif"; g.fillText(p.e, x, p.y); } else { g.fillStyle = `hsl(${p.hue} 100% 70%)`; g.beginPath(); g.arc(x, p.y, p.r / 3, 0, 7); g.fill(); } } g.globalAlpha = 1; requestAnimationFrame(loop); })();
  const m = $("#motiv"); let i = Math.floor(Math.random() * MOTIVATION.length); const show = () => { m.style.opacity = 0; setTimeout(() => { m.textContent = MOTIVATION[i++ % MOTIVATION.length]; m.style.opacity = 1; }, 500); }; show(); setInterval(show, 5200);
})();

/* ---- helpers ---- */
const toast = (t, ms = 2600) => { const d = document.createElement("div"); d.className = "toast"; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), ms); };
const store = {get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, set: (k, v) => localStorage.setItem(k, JSON.stringify(v))};
function notify(title, msg) { try { if (A && A.showNotification) A.showNotification(title, msg); else if ("Notification" in window && Notification.permission === "granted") new Notification(title, {body: msg}); } catch (e) {} }
function openLink(url) { try { if (A && A.openExternal) A.openExternal(url); else window.open(url, "_blank"); } catch (e) { window.open(url, "_blank"); } }

/* api(): every failure carries .code (stable error_code) and .retryable */
async function api(url, body) {
  let r;
  try { r = await fetch(url, body ? {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(body)} : {}); }
  catch (e) { const er = new Error("مفيش اتصال بالإنترنت"); er.code = "NETWORK"; er.retryable = true; throw er; }
  let d = {}; try { d = await r.json(); } catch (e) {}
  if (!r.ok) { const er = new Error(d.user_message || d.error || "خطأ"); er.data = d; er.status = r.status; er.code = d.error_code || (r.status >= 500 ? "SERVER_ERROR" : "BAD_REQUEST"); er.retryable = !!d.retryable; throw er; }
  return d;
}
/* Keeps calling until the AI answers when the server is busy / offline. Real code errors stop immediately. */
async function retryCall(url, body, ui = {}) {
  let attempt = 0, soft = 0;
  for (;;) {
    attempt++; ui.onTry && ui.onTry(attempt);
    try { return await api(url, body); }
    catch (e) {
      if (ui.cancelled && ui.cancelled()) throw e;
      if (e.code === "AI_BUSY" || e.code === "NETWORK" || e.retryable) { ui.onBusy && ui.onBusy(e.code, attempt); await sleep(Math.min(20000, 3000 + attempt * 2500)); continue; }
      if ((e.code === "AI_BAD" || e.code === "LESSON_ERROR") && soft < 2) { soft++; ui.onBusy && ui.onBusy("AI_BAD", attempt); await sleep(3000); continue; }
      throw e;
    }
  }
}
/* A real problem: tell the student, remember it, and report it so we can say when it is fixed. */
function recordIncident(code, where) {
  const a = store.get("v_incidents", []); a.push({code, where, vc: S.vc, t: Date.now()}); store.set("v_incidents", a.slice(-5));
  try { if (A && A.setIncidentPending) A.setIncidentPending(S.vc); } catch (e) {}
  api("/api/feedback", {kind: "error", code, message: `${where} — ${code} — v${S.ver}`}).catch(() => {});
}
async function checkFixed() {
  const inc = store.get("v_incidents", []); if (!inc.length) return;
  const top = Math.max(...inc.map(i => i.vc || 0));
  if (S.vc > top) { store.set("v_incidents", []); try { if (A && A.setIncidentPending) A.setIncidentPending(0); } catch (e) {}
    notify("المستر خف وبقى كويس 🎉", "المشكلة اتصلحت. يلا نكمل الحصة!");
    await new Promise(res => { const g = gate(`<p class="big">🎉</p><h2>المستر خف وبقى كويس!</h2><p>المشكلة اللي حصلت قبل كده اتصلحت. يلا نكمل مذاكرة.</p><div class="row"><button class="pill" id="fxOk">تمام</button></div>`); $("#fxOk", g).onclick = () => { g.close(); res(); }; }); }
}
function gate(html) { const g = document.createElement("div"); g.className = "gate"; g.innerHTML = `<div class="card">${html}</div>`; document.body.appendChild(g); g.close = () => g.remove(); return g; }
const gradeLabel = id => { for (const k in GRADES) for (const [i, n] of GRADES[k]) if (i === id) return n; return ""; };
function setBar(on) { $("#bar").classList.toggle("hidden", !on); }

/* ---- zigzag builder: coloured cards joined by faint dotted lines ---- */
function zigzag(items, onPick, opts = {}) {
  const box = document.createElement("div"); box.className = "zz";
  box.innerHTML = `<svg class="links"></svg>` + items.map((it, i) => { const c = col(i + (opts.off || 0)); return `<button class="node" style="--c1:${c[0]};--c2:${c[1]};--i:${i}" data-i="${i}">${it.tag ? `<span class="tag">${esc(it.tag)}</span>` : ""}<img alt="" src="${art(it.art)}" onerror="this.style.visibility='hidden'"><b>${esc(it.name)}</b>${it.sub ? `<small>${esc(it.sub)}</small>` : ""}</button>`; }).join("");
  box.querySelectorAll(".node").forEach(b => b.onclick = () => onPick(items[+b.dataset.i], +b.dataset.i));
  const link = () => { const svg = $("svg.links", box), nodes = [...box.querySelectorAll(".node")], br = box.getBoundingClientRect(); svg.setAttribute("viewBox", `0 0 ${br.width} ${br.height}`); let d = "";
    for (let i = 0; i < nodes.length - 1; i++) { const a = nodes[i].getBoundingClientRect(), b = nodes[i + 1].getBoundingClientRect();
      const ax = a.left - br.left + a.width * .12, ay = a.bottom - br.top - 4, bx = b.left - br.left + b.width * .12, by = b.top - br.top + 4; const bend = Math.max(18, Math.abs(by - ay) * .35);
      d += `<path d="M${ax},${ay} C${ax - 26},${ay + bend} ${bx - 26},${by - bend} ${bx},${by}"/>`; } svg.innerHTML = d; };
  requestAnimationFrame(() => requestAnimationFrame(link)); setTimeout(link, 700); addEventListener("resize", link);
  return box;
}

/* ---- navigation ---- */
function render(fn, push = true) { const sc = $("#screen"); if (push && S.cur) S.stack.push(S.cur); S.cur = fn; sc.innerHTML = ""; sc.classList.remove("screen-in"); void sc.offsetWidth; sc.classList.add("screen-in"); sc.scrollTop = 0; fn(sc); setBar(true); }
function back() { if ($("#player")) return closePlayer(); if (S.examTimer) { if (!confirm("تخرج من الامتحان؟ مش هيتحفظ.")) return; clearInterval(S.examTimer); S.examTimer = null; } const f = S.stack.pop(); if (f) render(f, false); else toast("إنت في الشاشة الأولى 🙂"); }
$("#backBtn").onclick = back;
$("#settingsBtn").onclick = () => openSettings();
$("#feedbackBtn").onclick = () => openFeedback();
addEventListener("keydown", e => { if (e.key === "Escape") back(); });

/* ---- startup: notifications -> updates -> tutorial -> student data -> year ---- */
async function startup() {
  setBar(false);
  try { const st = await api("/api/status"); S.vc = st.version_code || 0; S.ver = st.version || ""; } catch (e) {}
  await askNotifications(); await checkUpdates(); await checkFixed(); await tutorial(false);
  if (!localStorage.getItem("v_profile_done")) await dataForm(true);
  render(screenYear, false); S.stack = [];
}
function askNotifications() {
  if (localStorage.getItem("v_notif_asked")) return Promise.resolve();
  return new Promise(res => {
    const g = gate(`<p class="big">🔔</p><h2>نبّهك على مذاكرتك؟</h2><p>هبعتلك رسائل تحفيزية لو فاتك يوم مذاكرة، وأقولك لو فيه تحديث جديد أو لما المستر يخف. تقدر تقفلها في أي وقت.</p><div class="row"><button class="pill" id="nOk">تمام، فعّل الإشعارات</button><button class="pill ghost" id="nNo">مش دلوقتي</button></div>`);
    const done = () => { localStorage.setItem("v_notif_asked", "1"); g.close(); res(); };
    $("#nOk", g).onclick = async () => { try { if (A && A.requestNotifications) { A.requestNotifications(); localStorage.setItem("v_reminders", "1"); } else if ("Notification" in window) await Notification.requestPermission(); } catch (e) {} done(); };
    $("#nNo", g).onclick = done;
  });
}
async function checkUpdates(interactive) {
  const g = gate(`<p class="big">🔄</p><h2>بنشوف التحديثات...</h2><div class="spin"></div><p id="uMsg">ثواني وراجعلك</p>`); await sleep(700);
  let st = null; try { st = await api("/api/update/check"); } catch (e) {}
  if (st && st.update_available) {
    const inc = store.get("v_incidents", []).length > 0;
    await new Promise(res => { $(".card", g).innerHTML = `<p class="big">🎁</p><h2>في تحديث جديد! ${esc(st.version)}</h2><p>${esc(st.notes || "")}${inc ? "<br><b>التحديث ده فيه إصلاح للمشكلة اللي حصلت 🤒➡️😊</b>" : ""}</p><div id="uProg"></div><div class="row"><button class="pill" id="uGo">حمّل التحديث</button><button class="pill ghost" id="uLater">بعدين</button></div>`;
      window.onVoltageUpdateProgress = (p, m) => { const e = $("#uProg", g); if (e) e.innerHTML = `<div class="pg"><i style="width:${p}%"></i></div><p>${esc(m)}</p>`; };
      window.onVoltageUpdateFinished = (ok, m) => { const e = $("#uProg", g); if (e) e.innerHTML = `<p>${esc(m)}</p>`; if (!ok) $("#uGo", g).disabled = false; };
      $("#uGo", g).onclick = () => { $("#uGo", g).disabled = true; try { if (A && A.downloadAndInstall) A.downloadAndInstall(st.apk_url, st.sha256, st.size_bytes); else window.open(st.apk_url, "_blank"); } catch (e) {} }; $("#uLater", g).onclick = res; });
  } else { $("#uMsg", g).textContent = st && st.ok ? "إنت على أحدث نسخة ✅" : (interactive ? "مقدرتش أتحقق دلوقتي، اتأكد من النت" : "مفيش تحديثات دلوقتي ✅"); await sleep(900); }
  g.close(); return st;
}
function tutorial(force) {
  if (!force && localStorage.getItem("v_tut")) return Promise.resolve();
  const steps = [["🎨", "اختار طريقك", "ابدأ من مرحلتك الدراسية، وبعدين الصف، وبعدها اللي محتاجه النهارده."], ["👨‍🏫", "اختار مدرسك", "عندنا ٨ مدرسين بأشكال وأصوات مختلفة. اختار اللي يعجبك وهو يشرحلك لايف على السبورة ويسألك عشان يتأكد إنك فهمت."], ["📝", "امتحن نفسك", "إنت اللي بتحدد الامتحان: عدد الأسئلة والصعوبة والوقت. وفيه مراجعة شاملة كل ٣ دروس."], ["💬", "رأيك يهمنا", "لو واجهتك مشكلة أو عندك فكرة، اضغط زرار الرأي تحت وقولنا."]];
  return new Promise(res => { let i = 0; const g = gate(""); const draw = () => { const [em, t, p] = steps[i]; $(".card", g).innerHTML = `<p class="big">${em}</p><h2>${t}</h2><p>${p}</p><div class="dots">${steps.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("")}</div><div class="row"><button class="pill" id="tNext">${i < steps.length - 1 ? "التالي ←" : "يلا نبدأ 🚀"}</button><button class="pill ghost" id="tSkip">تخطي</button></div>`; $("#tNext", g).onclick = () => { if (i < steps.length - 1) { i++; draw(); } else fin(); }; $("#tSkip", g).onclick = fin; }; const fin = () => { localStorage.setItem("v_tut", "1"); g.close(); res(); }; draw(); });
}

/* ---- student data (+ Gemini key) and the key tutorial ---- */
const GOVS = ["القاهرة","الجيزة","الإسكندرية","القليوبية","الشرقية","الدقهلية","الغربية","المنوفية","البحيرة","كفر الشيخ","دمياط","بورسعيد","الإسماعيلية","السويس","شمال سيناء","جنوب سيناء","الفيوم","بني سويف","المنيا","أسيوط","سوهاج","قنا","الأقصر","أسوان","البحر الأحمر","الوادي الجديد","مطروح"];
async function dataForm(first) {
  let p = {}; try { p = await api("/api/profile"); } catch (e) {}
  return new Promise(res => {
    const gradeOpts = Object.keys(GRADES).map(k => `<optgroup label="${STAGES.find(s => s.id === k).name}">${GRADES[k].map(([id, n]) => `<option value="${id}" ${id === (p.grade_id || S.grade || "p6") ? "selected" : ""}>${n}</option>`).join("")}</optgroup>`).join("");
    const g = gate(`<h2>📋 بياناتك</h2><p>${first ? "عشان المستر يعرفك ويناديك باسمك." : "تقدر تعدّل بياناتك من هنا."}</p>
      <label>إنت؟</label><select id="dType"><option value="student" ${p.student_type === "student" ? "selected" : ""}>طالب / طالبة</option><option value="parent" ${p.student_type === "parent" ? "selected" : ""}>ولي أمر</option><option value="other" ${p.student_type === "other" ? "selected" : ""}>أخرى</option></select>
      <label>الاسم</label><input id="dName" maxlength="40" value="${esc(p.name || S.name)}" placeholder="اسمك">
      <label>الصف الدراسي</label><select id="dGrade">${gradeOpts}</select>
      <label>المدرسة (اختياري)</label><input id="dSchool" maxlength="80" value="${esc(p.school || "")}">
      <label>المحافظة (اختياري)</label><select id="dGov"><option value="">— اختار —</option>${GOVS.map(x => `<option ${x === p.governorate ? "selected" : ""}>${x}</option>`).join("")}</select>
      <label>هدفك</label><input id="dTarget" maxlength="80" value="${esc(p.target || "")}" placeholder="مثال: أجيب مجموع كبير">
      <label>مفتاح Gemini (عشان المستر يشتغل) ${p.ai_ready ? "✅ متسجل" : ""}</label><input id="dKey" type="password" autocomplete="off" placeholder="${p.ai_ready ? "سيبه فاضي لو مش عايز تغيّره" : "AIza..."}">
      <div class="row" style="margin:6px 0"><button class="pill ghost" id="dHow">❓ إزاي أجيب المفتاح؟</button><button class="pill ghost" id="dTest">🧪 اختبر المفتاح</button></div><div id="dMsg" class="note" style="display:none"></div>
      <div class="row" style="margin-top:8px"><button class="pill" id="dSave">حفظ ✅</button>${first ? "" : `<button class="pill ghost" id="dClose">إغلاق</button>`}</div>`);
    const msg = (t, ok) => { const m = $("#dMsg", g); m.style.display = "block"; m.textContent = t; m.style.borderColor = ok ? "#4cf0a0" : "#ff8fa3"; };
    const saveKey = async () => { const k = $("#dKey", g).value.trim(); if (!k) return true; try { if (A && A.saveGeminiApiKey) { A.saveGeminiApiKey(k); await sleep(400); } await api("/api/settings/api-key", {api_key: k}); return true; } catch (e) { msg("المفتاح شكله مش صحيح. راجعه أو اضغط إزاي أجيب المفتاح.", false); return false; } };
    $("#dHow", g).onclick = () => keyGuide();
    $("#dTest", g).onclick = async () => { msg("بجرّب المفتاح...", true); if (!(await saveKey())) return; try { await api("/api/ai/test", {}); msg("المفتاح شغال تمام ✅ المستر جاهز!", true); } catch (e) { msg(e.code === "AI_SETUP" ? "المفتاح مش مقبول. تأكد إنك نسخته كامل." : e.code === "AI_BUSY" ? "الخدمة مشغولة دلوقتي، المفتاح غالبًا سليم. جرّب بعد شوية." : e.message, e.code === "AI_BUSY"); } };
    $("#dSave", g).onclick = async () => { const name = $("#dName", g).value.trim(); if (!name) return msg("اكتب اسمك الأول.", false); if (!(await saveKey())) return;
      try { await api("/api/profile", {name, grade_id: $("#dGrade", g).value, target: $("#dTarget", g).value.trim() || "تحسين الفهم والتحصيل", school: $("#dSchool", g).value.trim(), governorate: $("#dGov", g).value, student_type: $("#dType", g).value}); } catch (e) { return msg("تعذر حفظ البيانات: " + e.message, false); }
      S.name = name; localStorage.setItem("v_name", name); localStorage.setItem("v_profile_done", "1"); g.close(); res(); };
    if ($("#dClose", g)) $("#dClose", g).onclick = () => { g.close(); res(); };
  });
}
function keyGuide() {
  const steps = [["🌐", "افتح موقع جوجل", "هتفتح الرابط ده من المتصفح:", "aistudio.google.com/apikey"], ["👤", "سجّل دخول", "سجّل بحساب Gmail بتاعك (أي حساب جوجل)."], ["➕", "اعمل مفتاح", "اضغط الزرار اللي مكتوب عليه Create API key (إنشاء مفتاح API)."], ["📁", "اختار مشروع", "لو سألك، اختار Create API key in new project أو أي مشروع موجود."], ["📋", "انسخ المفتاح", "هيظهرلك كلام طويل بيبدأ بـ AIza. اضغط أيقونة النسخ جنبه."], ["📲", "ارجع هنا والصق", "ارجع للتطبيق، الصق المفتاح في خانة المفتاح، واضغط «اختبر المفتاح»."], ["🔒", "خلي بالك", "المفتاح بتاعك لوحدك: متبعتوش لحد ومتنشرهوش. وجوجل بتحط حدود على الاستخدام، فلو ظهرت رسالة ازدحام جرّب بعد شوية."]];
  let i = 0; const g = gate(""); const draw = () => { const [em, t, p, link] = steps[i];
    $(".card", g).innerHTML = `<p class="big">${em}</p><h2>الخطوة ${i + 1} من ${steps.length}: ${t}</h2><p>${p}</p>${link ? `<div class="note" dir="ltr" style="user-select:all">${link}</div><div class="row"><button class="pill" id="kOpen">افتح الرابط</button><button class="pill ghost" id="kCopy">نسخ الرابط</button></div>` : ""}<div class="dots">${steps.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("")}</div><div class="row"><button class="pill ghost" id="kPrev" ${i === 0 ? "disabled" : ""}>→ السابق</button><button class="pill" id="kNext">${i < steps.length - 1 ? "التالي ←" : "تمام فهمت"}</button></div>`;
    if (link) { $("#kOpen", g).onclick = () => openLink("https://" + link); $("#kCopy", g).onclick = () => { try { navigator.clipboard.writeText("https://" + link); toast("اتنسخ ✅"); } catch (e) { toast("انسخه من الصندوق ده بإيدك"); } }; }
    $("#kPrev", g).onclick = () => { i--; draw(); }; $("#kNext", g).onclick = () => { if (i < steps.length - 1) { i++; draw(); } else g.close(); }; };
  draw();
}

/* ---- screens ---- */
function head(sc, t, sub) { sc.insertAdjacentHTML("beforeend", `<h1 class="title">${esc(t)}</h1>${sub ? `<p class="sub">${esc(sub)}</p>` : ""}`); }
function screenYear(sc) {
  head(sc, "المرحلة الدراسية", "اختار مرحلتك"); sc.insertAdjacentHTML("beforeend", `<span class="year-chip">${YEAR_LABEL}</span>`);
  sc.appendChild(zigzag(STAGES.map(s => ({...s, sub: s.sub})), it => { S.stage = it.id; render(screenGrades); }));
}
function screenGrades(sc) {
  head(sc, "اختار السنة الدراسية", STAGES.find(s => s.id === S.stage).name);
  sc.appendChild(zigzag(GRADES[S.stage].map(([id, name]) => ({id, name, art: "grade_" + id, sub: YEAR_LABEL})), it => { S.grade = it.id; api("/api/profile", {name: S.name, grade_id: it.id, target: "تحسين الفهم والتحصيل"}).catch(() => {}); render(screenModes); }, {off: 1}));
}
function screenModes(sc) {
  head(sc, "عايز إيه النهارده؟", gradeLabel(S.grade));
  sc.appendChild(zigzag(MODES, it => { S.mode = it.id; if (it.id === "dict") render(screenDict); else if (it.id === "pdf") render(screenPdf); else render(screenSubjects); }, {off: 2}));
}
function screenSubjects(sc) {
  const m = MODES.find(x => x.id === S.mode); head(sc, "اختار المادة", `${m.name} • ${gradeLabel(S.grade)}`);
  sc.appendChild(zigzag((SUBJECTS_BY_GRADE[S.grade] || []).map(id => ({id, name: SUBJECT_NAMES[id], art: "subj_" + id})), it => { S.subject = it.id; render(screenUnits); }, {off: 3}));
}
function unitsFor() { const k = `${S.grade}:${S.subject}`; return SAMPLE_UNITS[k] ? SAMPLE_UNITS[k] : []; }
function screenUnits(sc) {
  head(sc, "الوحدات والدروس", `${SUBJECT_NAMES[S.subject]} • ${gradeLabel(S.grade)}`);
  const holder = document.createElement("div"); sc.appendChild(holder);
  let units = unitsFor(), official = false;
  if (S.bookOutline && S.bookOutline.subject === S.subject && S.bookOutline.grade === S.grade) { units = S.bookOutline.units; official = true; }
  holder.insertAdjacentHTML("beforeend", `<div class="note">${official ? "الدروس دي من فهرس كتابك اللي رفعته 📘" : "الدروس دي مقترحة. ارفع كتاب المدرسة PDF عشان نعرض الفهرس الرسمي بتاعه."}</div><div style="text-align:center;margin-bottom:12px"><button class="pill ghost" id="upBook">📤 ارفع كتاب المنهج</button> <button class="pill ghost" id="addLesson">➕ اكتب اسم درس</button></div>`);
  $("#upBook", holder).onclick = () => uploadBook(true); $("#addLesson", holder).onclick = () => { const t = prompt("اكتب اسم الدرس أو الموضوع"); if (t && t.trim()) { S.unit = {name: "درس إضافي", difficulty: 1, lessons: [t.trim()]}; S.lesson = t.trim(); S.lessonIdx = 1; render(screenLesson); } };
  if (!units.length) { holder.insertAdjacentHTML("beforeend", `<div class="note">لسه مفيش دروس متسجلة للمادة دي. ارفع الكتاب أو اكتب اسم الدرس وهنبدأ فورًا.</div>`); return; }
  holder.appendChild(zigzag(units.map((u, ui) => ({u, ui, name: u.name, sub: `${u.lessons.length} دروس + مراجعة وامتحان شامل`, art: "misc_units", tag: "الوحدة"})), it => { S.unit = it.u; S.unitIdx = it.ui; render(screenUnit); }, {off: 4}));
}
function screenUnit(sc) {
  head(sc, S.unit.name, S.mode === "explain" ? "اختار الدرس" : "اختار الدرس أو الامتحان الشامل");
  const items = [], L = S.unit.lessons;
  L.forEach((l, i) => { items.push({kind: "lesson", name: l, idx: i + 1, sub: `الدرس ${i + 1}`, art: `lesson_${S.subject}_${i + 1}`}); if ((i + 1) % 3 === 0 && i + 1 < L.length) items.push({kind: "review", name: `مراجعة شاملة على الدروس ${i - 1} إلى ${i + 1}`, sub: "مراجعة + امتحان", art: "misc_review", lessons: L.slice(i - 2, i + 1)}); });
  items.push({kind: "final", name: "امتحان شامل على الوحدة", sub: "كل دروس الوحدة", art: "misc_final", lessons: L});
  sc.appendChild(zigzag(items, it => { if (it.kind === "lesson") { S.lesson = it.name; S.lessonIdx = it.idx; render(screenLesson); } else { S.lesson = (it.kind === "final" ? "امتحان شامل على وحدة: " + S.unit.name + " — " : "مراجعة شاملة: ") + it.lessons.join("، "); S.lessonIdx = 0; S.comprehensive = true; S.examScope = it.kind === "final" ? "unit" : "lesson"; if (S.mode === "practice") startPractice(); else startExam(true); } }, {off: 5}));
}
function screenLesson(sc) {
  S.comprehensive = false; S.examScope = "lesson"; head(sc, S.lesson, `${SUBJECT_NAMES[S.subject]} • ${S.unit ? S.unit.name : ""}`);
  const acts = [{id: "explain", name: S.lesson, sub: "الشرح مع المستر", art: `lesson_${S.subject}_${S.lessonIdx || 1}`, tag: "شرح"}, {id: "solve", name: "حل أسئلة على الدرس", sub: "تدريب بتصحيح فوري", art: "mode_practice"}, {id: "exam", name: "امتحان على الدرس", sub: "إنت اللي بتحدد الإعدادات", art: "mode_exam"}];
  const order = S.mode === "exam" ? [2, 1, 0] : S.mode === "practice" ? [1, 0, 2] : [0, 1, 2];
  sc.appendChild(zigzag(order.map(i => acts[i]), it => { if (it.id === "explain") pickTeacher(); else if (it.id === "solve") startPractice(); else startExam(false); }, {off: 6}));
}

/* ---- PDF / dictionary modes ---- */
function uploadBook(forOutline) {
  const inp = document.createElement("input"); inp.type = "file"; inp.accept = "application/pdf,.pdf"; inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return; const g = gate(`<h2>بقرأ الكتاب 📘</h2><div class="spin"></div><p>ممكن ياخد شوية لو الكتاب كبير</p>`); const fd = new FormData(); fd.append("file", f);
    try { const r = await fetch("/api/upload", {method: "POST", body: fd}); const d = await r.json(); if (!r.ok) throw new Error(d.error || "تعذر رفع الكتاب"); S.pdf = d.pdf_id; g.close(); toast("الكتاب اتحفظ ✅");
      if (forOutline) { const o = await api("/api/pdf/outline/" + d.pdf_id); const lessons = (o.items || []).filter(x => /^(الدرس|درس|Lesson)/i.test(x)); const unitsR = (o.items || []).filter(x => /^(الوحدة|وحدة|Unit)/i.test(x));
        if (lessons.length) { const chunk = 4, units = []; const names = unitsR.length ? unitsR : ["الوحدة الأولى"]; for (let i = 0; i < lessons.length; i += chunk) units.push({name: names[Math.floor(i / chunk)] || `الوحدة ${Math.floor(i / chunk) + 1}`, difficulty: 1, lessons: lessons.slice(i, i + chunk)}); S.bookOutline = {subject: S.subject, grade: S.grade, units}; render(screenUnits, false); } else toast("مقدرتش ألاقي عناوين دروس واضحة في الكتاب. تقدر تكتب اسم الدرس بنفسك.", 4000); }
      else render(S.cur, false);
    } catch (e) { g.close(); toast(e.message, 4000); } }; inp.click();
}
function screenPdf(sc) {
  head(sc, "فهم الأسئلة", "ارفع كتاب PDF واكتب السؤال والمستر يفهمه ويشرحه");
  sc.insertAdjacentHTML("beforeend", `<div class="zz" style="gap:14px"><div class="card" style="width:100%;max-width:560px;text-align:right"><button class="pill" id="pUp">📤 ارفع كتاب PDF</button><div id="pName" class="note">${S.pdf ? "فيه كتاب متحمّل جاهز ✅" : "لسه ما رفعتش كتاب"}</div><label>المادة</label><select id="pSub">${(SUBJECTS_BY_GRADE[S.grade] || []).map(i => `<option value="${i}">${SUBJECT_NAMES[i]}</option>`).join("")}</select><label>السؤال</label><textarea id="pQ" placeholder="اكتب السؤال أو الصق نصه هنا"></textarea><button class="pill" id="pGo">افهم السؤال ✨</button></div><div id="pOut" style="width:100%;max-width:560px"></div></div>`);
  $("#pUp", sc).onclick = () => { const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".pdf"; inp.onchange = async () => { const f = inp.files[0]; if (!f) return; $("#pName", sc).textContent = "بقرأ الكتاب..."; const fd = new FormData(); fd.append("file", f); try { const r = await fetch("/api/upload", {method: "POST", body: fd}), d = await r.json(); if (!r.ok) throw new Error(d.error); S.pdf = d.pdf_id; $("#pName", sc).textContent = `✅ ${d.filename} (${d.pages} صفحة)`; } catch (e) { $("#pName", sc).textContent = "❌ " + e.message; } }; inp.click(); };
  $("#pGo", sc).onclick = async () => { const q = $("#pQ", sc).value.trim(); if (!S.pdf) return toast("ارفع كتاب PDF الأول"); if (!q) return toast("اكتب السؤال"); const out = $("#pOut", sc); out.innerHTML = `<div class="spin"></div><p class="sub" id="pBusy"></p>`;
    try { const r = await retryCall("/api/pdf/solve", {pdf_id: S.pdf, question: q, subject: $("#pSub", sc).value}, {onBusy: () => { const e = $("#pBusy"); if (e) e.textContent = ERROR_BUSY; }});
      out.innerHTML = `<div class="solve"><b>المطلوب:</b> ${esc(r.understanding)}</div>${(r.givens || []).length ? `<div class="solve"><b>المعطيات:</b><br>${r.givens.map(esc).join("<br>")}</div>` : ""}${(r.steps || []).map(s => `<div class="solve"><b>${esc(s.title)}</b><br>${esc(s.work)}${s.board ? `<br><code>${esc(s.board)}</code>` : ""}</div>`).join("")}<div class="solve"><b>الإجابة:</b> ${esc(r.final_answer)}</div>${r.common_mistake ? `<div class="solve">⚠️ ${esc(r.common_mistake)}</div>` : ""}${r.check_question ? `<div class="solve">🤔 ${esc(r.check_question)}</div>` : ""}`; } catch (e) { out.innerHTML = `<div class="note">${esc(failText(e, "pdf"))}</div>`; } };
}
function screenDict(sc) {
  head(sc, "قاموس اللغويات", "معنى، مضاد، جمع، وأمثلة");
  sc.insertAdjacentHTML("beforeend", `<div class="zz"><div class="card" style="width:100%;max-width:560px;text-align:right"><label>لغة الكلمة</label><select id="dL"><option value="arabic">العربية</option><option value="english">English</option></select><label>الكلمة</label><input id="dW" placeholder="اكتب الكلمة"><button class="pill" id="dGo">ابحث 🔎</button></div><div id="dOut" style="width:100%;max-width:560px"></div></div>`);
  const go = async () => { const w = $("#dW", sc).value.trim(); if (!w) return; const out = $("#dOut", sc); out.innerHTML = `<div class="spin"></div><p class="sub" id="dBusy"></p>`; try { const r = await retryCall("/api/dictionary", {word: w, language: $("#dL", sc).value}, {onBusy: () => { const e = $("#dBusy"); if (e) e.textContent = ERROR_BUSY; }}); out.innerHTML = `<div class="solve">${renderDict(r)}</div>`; } catch (e) { out.innerHTML = `<div class="note">${esc(failText(e, "dict"))}</div>`; } };
  $("#dGo", sc).onclick = go; $("#dW", sc).onkeydown = e => e.key === "Enter" && go();
}
function renderDict(r) { const skip = new Set(["ok", "history", "word"]); const rows = []; (function walk(o, p) { for (const k in o) { const v = o[k]; if (skip.has(k) || v == null || v === "") continue; if (Array.isArray(v)) rows.push(`<b>${esc(p + k)}:</b> ${v.map(x => typeof x === "object" ? esc(JSON.stringify(x)) : esc(x)).join("، ")}`); else if (typeof v === "object") walk(v, k + " › "); else rows.push(`<b>${esc(p + k)}:</b> ${esc(v)}`); } })(r, ""); return rows.join("<br>"); }
/* friendly text for a final (non-retryable) failure + incident report for real code errors */
function failText(e, where) {
  if (e.code === "AI_SETUP") return "المستر مش قادر يتصل. راجع مفتاح Gemini من الضبط ⚙️";
  if (e.code === "BAD_REQUEST") return e.message;
  recordIncident(e.code || "SERVER_ERROR", where || "app"); return ERROR_TIRED;
}

/* ---- exam builder (the student decides) + exam runner ---- */
const EX_DEFAULT = {count: 20, mode: "graded", dist: {easy: 6, medium: 8, hard: 6}, time: "auto", style: "mixed", focus: ""};
function chips(id, opts, cur) { return `<div class="chips" id="${id}">${opts.map(([v, t]) => `<button class="chip ${String(v) === String(cur) ? "on" : ""}" data-v="${v}">${t}</button>`).join("")}</div>`; }
function startExam(comp) {
  S.comprehensive = !!comp; S.exam = {...EX_DEFAULT, dist: {...EX_DEFAULT.dist}, count: comp ? 25 : 20}; render(screenExamSetup);
}
function autoMinutes() { const e = S.exam, d = S.unit ? S.unit.difficulty || 0 : 1, f = {easy: .8, medium: 1, hard: 1.3, graded: 1, custom: 1}[e.mode] || 1; return Math.max(5, Math.round(e.count * 1.5 * f * (.85 + .15 * d))); }
function screenExamSetup(sc) {
  const e = S.exam; head(sc, "جهّز امتحانك 🛠️", S.lesson);
  const draw = () => {
    const sum = e.dist.easy + e.dist.medium + e.dist.hard, minutes = e.time === "auto" ? autoMinutes() : e.time === "none" ? 0 : +e.time;
    sc.querySelector(".exset")?.remove();
    sc.insertAdjacentHTML("beforeend", `<div class="exset"><div class="card" style="max-width:560px;margin:0 auto;text-align:right">
      <label>عدد الأسئلة</label>${chips("cCount", [[10, "١٠"], [15, "١٥"], [20, "٢٠"], [25, "٢٥"], [30, "٣٠"]], e.count)}
      <label>مستوى الصعوبة</label>${chips("cMode", [["easy", "سهل"], ["medium", "متوسط"], ["hard", "صعب"], ["graded", "متدرج"], ["custom", "مخصص"]], e.mode)}
      ${e.mode === "custom" ? `<div class="steppers">${[["easy", "سهل"], ["medium", "متوسط"], ["hard", "صعب"]].map(([k, n]) => `<div><span>${n}</span><button data-k="${k}" data-d="-1">−</button><b>${e.dist[k]}</b><button data-k="${k}" data-d="1">+</button></div>`).join("")}</div><div class="note" style="color:${sum === e.count ? "#7dffb0" : "#ff8fa3"}">المجموع ${sum} من ${e.count}</div>` : ""}
      <label>الوقت</label>${chips("cTime", [["auto", `تلقائي (${autoMinutes()} د)`], [10, "١٠ د"], [20, "٢٠ د"], [30, "٣٠ د"], [45, "٤٥ د"], ["none", "بدون وقت"]], e.time)}
      <label>نوع الأسئلة</label>${chips("cStyle", [["mixed", "متنوعة"], ["understanding", "فهم واستنتاج"], ["application", "تطبيق ومسائل"], ["recall", "حفظ ومعلومات"]], e.style)}
      <label>عايز تركّز على إيه؟ (اختياري)</label><textarea id="cFocus" maxlength="300" placeholder="مثال: ركّز على التواريخ المهمة، أو على المسائل الصعبة...">${esc(e.focus)}</textarea>
      <div class="note">الأسئلة بيألفها الذكاء الاصطناعي وممكن يغلط أحيانًا، راجع الإجابات مع المدرس أو الكتاب.</div>
      <div class="row"><button class="pill" id="cGo" ${e.mode === "custom" && sum !== e.count ? "disabled" : ""}>ابدأ الامتحان (${minutes ? minutes + " دقيقة" : "بدون وقت"}) 🚀</button></div></div></div>`);
    const bind = (id, fn) => sc.querySelectorAll(`#${id} .chip`).forEach(b => b.onclick = () => { fn(b.dataset.v); draw(); });
    bind("cCount", v => { e.count = +v; if (e.mode === "custom") { e.dist = {easy: 0, medium: e.count, hard: 0}; } });
    bind("cMode", v => { e.mode = v; if (v === "custom") { const a = Math.round(e.count * .3); e.dist = {easy: a, medium: e.count - 2 * a, hard: a}; } });
    bind("cTime", v => e.time = v); bind("cStyle", v => e.style = v);
    sc.querySelectorAll(".steppers button").forEach(b => b.onclick = () => { const k = b.dataset.k, nv = e.dist[k] + (+b.dataset.d); if (nv >= 0 && nv <= e.count) e.dist[k] = nv; draw(); });
    $("#cFocus", sc).oninput = ev => e.focus = ev.target.value;
    $("#cGo", sc).onclick = () => buildExam();
  };
  draw();
}
async function buildExam() {
  const e = S.exam; const mins = e.time === "auto" ? autoMinutes() : e.time === "none" ? 0 : +e.time;
  render(sc => { head(sc, "بجهّز الامتحان 📝", `${e.count} سؤال`); sc.insertAdjacentHTML("beforeend", `<div class="spin"></div><p class="sub" id="bMsg">المستر بيألف الأسئلة...</p>`); });
  const guard = () => !$("#bMsg");
  try {
    const q = await retryCall("/api/quiz", {subject: S.subject, lesson: S.lesson, exam_mode: true, count: e.count, level_mode: e.mode, distribution: e.dist, style: e.style, focus: e.focus, scope: S.examScope || "lesson"}, {cancelled: guard, onTry: () => { const m = $("#bMsg"); if (m) m.textContent = "المستر بيألف الأسئلة..."; }, onBusy: () => { const m = $("#bMsg"); if (m) m.textContent = ERROR_BUSY; }});
    if (guard()) return; S.qs = q; S.ans = []; S.qi = 0; S.noTimer = mins === 0; S.left = mins * 60; S.total = S.left; render(screenExam, false);
  } catch (er) { if (guard()) return; render(sc => { head(sc, "المستر عنده مشكلة", ""); sc.insertAdjacentHTML("beforeend", `<div class="note">${esc(failText(er, "exam"))}</div><div style="text-align:center"><button class="pill" id="rt">حاول تاني</button></div>`); $("#rt", sc).onclick = () => buildExam(); }, false); }
}
const LV = [["سهل", "#7dffb0"], ["متوسط", "#ffd36e"], ["صعب", "#ff8fa3"]];
function levelOf(i) { const e = S.exam, n = S.qs.questions.length, d = e.mode === "custom" ? e.dist : e.mode === "easy" ? {easy: n, medium: 0, hard: 0} : e.mode === "medium" ? {easy: 0, medium: n, hard: 0} : e.mode === "hard" ? {easy: 0, medium: 0, hard: n} : null; if (!d) { const a = Math.round(n * .3); return i < a ? 0 : i < n - a ? 1 : 2; } return i < d.easy ? 0 : i < d.easy + d.medium ? 1 : 2; }
function screenExam(sc) {
  const q = S.qs, i = S.qi, n = q.questions.length, [ln, lc] = LV[levelOf(i)]; const mm = s => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  sc.innerHTML = `<div class="exam"><div class="bar"><span>سؤال ${i + 1} / ${n}</span><strong id="tm">${S.noTimer ? "∞" : mm(S.left)}</strong></div><div class="pg"><i style="width:${(i / n) * 100}%"></i></div><div class="q"><span class="lv" style="background:${lc}">${ln}</span><h3>${esc(q.questions[i].question)}</h3>${q.questions[i].options.map((o, k) => `<button class="o ${S.ans[i] === k ? "sel" : ""}" data-k="${k}">${esc(o)}</button>`).join("")}</div><div style="display:flex;gap:10px;margin-top:14px;justify-content:center"><button class="pill ghost" id="pv" ${i === 0 ? "disabled" : ""}>→ السابق</button><button class="pill" id="nx">${i === n - 1 ? "تسليم ✅" : "التالي ←"}</button></div></div>`;
  sc.querySelectorAll(".o").forEach(b => b.onclick = () => { S.ans[i] = +b.dataset.k; sc.querySelectorAll(".o").forEach(x => x.classList.toggle("sel", x === b)); });
  $("#pv", sc).onclick = () => { S.qi--; screenExam(sc); }; $("#nx", sc).onclick = () => { if (i === n - 1) { if (S.ans.filter(x => x != null).length < n && !confirm("فيه أسئلة ما جاوبتهاش، تسلّم؟")) return; finishExam(); } else { S.qi++; screenExam(sc); } };
  if (!S.examTimer) S.examTimer = setInterval(() => { if (S.noTimer) return; S.left--; const t = $("#tm"); if (t) t.textContent = mm(Math.max(0, S.left)); if (S.left <= 0) finishExam(true); }, 1000);
}
async function finishExam(timeUp) {
  clearInterval(S.examTimer); S.examTimer = null; const q = S.qs; let r;
  try { r = await retryCall("/api/submit-quiz", {subject: S.subject, title: q.title, questions: q.questions, answers: q.questions.map((_, i) => S.ans[i] ?? null)}); } catch (e) { toast(failText(e, "submit"), 4000); return; }
  render(sc => { sc.innerHTML = `<h1 class="title">${timeUp ? "الوقت خلص ⏰" : "خلصت الامتحان 🎉"}</h1><div class="res">${r.score} / ${r.total}</div><p class="sub">${r.percent}% — ${r.percent >= 85 ? "ممتاز يا بطل! 🏆" : r.percent >= 60 ? "كويس، شوية مراجعة وتبقى تمام 💪" : "مفيش مشكلة، المستر هيشرحلك تاني ❤️"}</p><div class="exam">${r.review.map((x, i) => `<div class="q" style="margin:10px 0"><span class="lv" style="background:${x.correct === x.chosen ? "#7dffb0" : "#ff8fa3"}">${x.correct === x.chosen ? "صح" : "غلط"}</span><h3>${esc(x.question)}</h3>${(q.questions[i].options || []).map((o, k) => `<div class="o ${k === x.correct ? "ok" : k === x.chosen ? "no" : ""}">${esc(o)}</div>`).join("")}<div class="note">${esc(x.explanation)}</div></div>`).join("")}</div>`; }, false);
}
async function startPractice() {
  render(sc => { head(sc, "بجهّز التدريب ✏️", ""); sc.insertAdjacentHTML("beforeend", `<div class="spin"></div><p class="sub" id="bMsg"></p>`); });
  try { const q = await retryCall("/api/quiz", {subject: S.subject, lesson: S.lesson, exam_mode: false, count: 10, level: "متوسط"}, {cancelled: () => !$("#bMsg"), onBusy: () => { const m = $("#bMsg"); if (m) m.textContent = ERROR_BUSY; }}); let i = 0, score = 0;
    const show = () => render(sc => { if (i >= q.questions.length) { sc.innerHTML = `<h1 class="title">خلصت التدريب 🎯</h1><div class="res">${score} / ${q.questions.length}</div>`; return; } const it = q.questions[i]; sc.innerHTML = `<div class="exam"><div class="pg"><i style="width:${i / q.questions.length * 100}%"></i></div><div class="q"><h3>${esc(it.question)}</h3>${it.options.map((o, k) => `<button class="o" data-k="${k}">${esc(o)}</button>`).join("")}<div id="fb"></div></div></div>`;
      sc.querySelectorAll(".o").forEach(b => b.onclick = () => { if (sc.dataset.d) return; sc.dataset.d = 1; const k = +b.dataset.k; sc.querySelectorAll(".o").forEach((x, j) => { if (j === it.correct_index) x.classList.add("ok"); else if (x === b) x.classList.add("no"); }); if (k === it.correct_index) { score++; SFX.ding(); } else SFX.oops(); $("#fb", sc).innerHTML = `<div class="note">${esc(it.explanation)}</div><button class="pill" id="nq">${i === q.questions.length - 1 ? "النتيجة" : "السؤال التالي ←"}</button>`; $("#nq", sc).onclick = () => { i++; show(); }; }); }, false);
    show();
  } catch (e) { if ($("#bMsg")) { toast(failText(e, "practice"), 4000); back(); } }
}

/* ---- settings + feedback ---- */
function openSettings() {
  const rem = localStorage.getItem("v_reminders") === "1";
  const g = gate(`<h2>⚙️ الضبط</h2><div class="menu"><button class="pill ghost" id="sData">📋 بياناتي والمفتاح</button><button class="pill ghost" id="sFb">💬 رأيك يهمنا</button><button class="pill ghost" id="sUpd">🔄 شوف التحديثات</button><button class="pill ghost" id="sTut">🎓 إعادة الجولة</button>${A ? `<button class="pill ghost" id="sRem">${rem ? "🔕 وقّف تذكيرات المستر" : "🔔 فعّل تذكيرات المستر"}</button>` : ""}</div><p class="sub">النسخة ${esc(S.ver)}</p><div class="row"><button class="pill" id="sClose">إغلاق</button></div>`);
  $("#sClose", g).onclick = () => g.close(); $("#sTut", g).onclick = async () => { g.close(); await tutorial(true); };
  $("#sData", g).onclick = async () => { g.close(); await dataForm(false); }; $("#sFb", g).onclick = () => { g.close(); openFeedback(); };
  $("#sUpd", g).onclick = async () => { g.close(); await checkUpdates(true); };
  if ($("#sRem", g)) $("#sRem", g).onclick = () => { const on = localStorage.getItem("v_reminders") === "1"; try { if (on) A.cancelDailyReminder(); else { A.requestNotifications(); A.scheduleDailyReminder(10, 0); } } catch (e) {} localStorage.setItem("v_reminders", on ? "0" : "1"); g.close(); toast(on ? "اتوقفت التذكيرات" : "اتفعلت التذكيرات ✅"); };
}
function openFeedback() {
  let kind = "idea", rating = 0;
  const g = gate(`<h2>💬 رأيك يهمنا</h2><p>قولنا أي مشكلة واجهتك أو فكرة تحسّن البرنامج.</p><div class="chips" id="fKind"><button class="chip" data-v="problem">🐞 مشكلة</button><button class="chip on" data-v="idea">💡 اقتراح</button><button class="chip" data-v="love">❤️ إعجاب</button></div><div class="stars" id="fStars">${[1, 2, 3, 4, 5].map(n => `<button data-n="${n}">☆</button>`).join("")}</div><textarea id="fMsg" maxlength="1500" placeholder="اكتب هنا..."></textarea><input id="fContact" maxlength="100" placeholder="رقم أو إيميل للتواصل (اختياري)"><div class="row" style="margin-top:8px"><button class="pill" id="fSend">إرسال</button><button class="pill ghost" id="fClose">إغلاق</button></div>`);
  g.querySelectorAll("#fKind .chip").forEach(b => b.onclick = () => { kind = b.dataset.v; g.querySelectorAll("#fKind .chip").forEach(x => x.classList.toggle("on", x === b)); });
  g.querySelectorAll("#fStars button").forEach(b => b.onclick = () => { rating = +b.dataset.n; g.querySelectorAll("#fStars button").forEach(x => x.textContent = +x.dataset.n <= rating ? "★" : "☆"); });
  $("#fClose", g).onclick = () => g.close();
  $("#fSend", g).onclick = async () => { const message = $("#fMsg", g).value.trim(); if (message.length < 3) return toast("اكتب رأيك بكلمتين على الأقل"); $("#fSend", g).disabled = true;
    try { const r = await api("/api/feedback", {kind, rating, message, contact: $("#fContact", g).value.trim()}); g.close(); toast(r.remote ? "وصلنا رأيك، شكرًا ليك 🙏" : "اتسجّل رأيك وهيتبعت أول ما الخدمة تتفعل 🙏", 3500); } catch (e) { $("#fSend", g).disabled = false; toast(e.message || "تعذر الإرسال، جرّب بعد شوية"); } };
}

/* ---- teacher choice + live player ---- */
function pickTeacher() {
  const last = localStorage.getItem("v_teacher") || "m1";
  const g = gate(`<h2>👩‍🏫 اختار مدرسك</h2><p>كل مدرس بشكل وصوت مختلف.</p><div class="tgrid" id="tg"></div><button class="pill ghost" id="vx" style="margin-top:8px">رجوع</button>`);
  const tg = $("#tg", g); tg.innerHTML = TEACHERS.map(t => `<div class="tcard ${t.id === last ? "sel" : ""}" data-id="${t.id}"><canvas width="220" height="230"></canvas><b>${t.name}</b><small>${t.desc}</small><button class="try" data-t="${t.id}">🔊 جرّب الصوت</button></div>`).join("");
  tg.querySelectorAll(".tcard").forEach(c => { try { Classroom.preview(c.querySelector("canvas"), c.dataset.id); } catch (e) { console.error(e); } });
  $("#vx", g).onclick = () => g.close();
<<<<<<< HEAD
  let _tryAudio = null; tg.querySelectorAll(".try").forEach(b => b.onclick = async e => { e.stopPropagation(); const v = TEACHERS.find(x => x.id === b.dataset.t); try { if (_tryAudio) { _tryAudio.pause(); _tryAudio = null; } const r = await fetch("/api/tts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: "أهلا يا " + (S.name || "بطل") + "، أنا " + v.name + "، يلا نذاكر سوا!", teacher_id: v.id, speed: Math.max(0.75, Math.min(1.2, Number(v.rate) || 1.08)), lang: "ar" }) }); if (!r.ok) return; const bl = await r.blob(); _tryAudio = new Audio(URL.createObjectURL(bl)); _tryAudio.play().catch(() => {}); } catch (er) {} });
  tg.querySelectorAll(".tcard").forEach(c => c.onclick = () => { S.teacher = TEACHERS.find(x => x.id === c.dataset.id); localStorage.setItem("v_teacher", S.teacher.id); g.close(); openPlayer(); });
}
let room = null, playerGen = 0;
function closePlayer() { const p = $("#player"); if (!p) return; playerGen++; if (room) { room.stopSpeech(); room.stop(); room = null; } if (A && A.restoreOrientation) A.restoreOrientation(); p.remove(); setBar(true); }
=======
  tg.querySelectorAll(".try").forEach(b => b.onclick = e => { e.stopPropagation(); const v = TEACHERS.find(x => x.id === b.dataset.t); try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance("أهلا يا " + (S.name || "بطل") + "، أنا " + v.name + "، يلا نذاكر سوا!"); u.lang = "ar-EG"; u.pitch = v.pitch; u.rate = v.rate; speechSynthesis.speak(u); } catch (er) {} });
  tg.querySelectorAll(".tcard").forEach(c => c.onclick = () => { S.teacher = TEACHERS.find(x => x.id === c.dataset.id); localStorage.setItem("v_teacher", S.teacher.id); try { speechSynthesis.cancel(); } catch (e) {} g.close(); openPlayer(); });
}
let room = null, playerGen = 0;
function closePlayer() { const p = $("#player"); if (!p) return; playerGen++; if (room) { room.stopSpeech(); room.stop(); room = null; } try { speechSynthesis.cancel(); } catch (e) {} if (A && A.restoreOrientation) A.restoreOrientation(); p.remove(); setBar(true); }
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
async function openPlayer() {
  const gen = ++playerGen; const alive = () => gen === playerGen && $("#player");
  setBar(false); const p = document.createElement("div"); p.id = "player"; p.innerHTML = `<div class="pl-top"><button id="plBack">✕</button><span class="live">● LIVE</span><span class="ttl">${esc(S.lesson)}</span><span id="viewers">👀 1</span></div><div class="stagebox" id="stbox"><canvas id="cv"></canvas><div class="say" id="say" style="display:none"></div><div class="bubble" id="bubble" style="display:none"></div><div class="ctl" id="ctl"><div class="seek"><i id="sk" style="width:0"></i><u id="skd" style="left:0"></u></div><div class="r"><button id="pp">⏸</button><span id="tmr">0:00</span><span class="livebtn">● LIVE</span><span class="sp"></span><button id="fs">⛶</button></div></div><div class="prep" id="prep"><div class="spin" id="pspin"></div><div class="msg" id="pmsg">${pick(FUNNY_PREP)}</div><strong id="pcnt">0:00</strong><small id="psub">المستر بيحضّر الحصة</small></div></div>`;
  document.body.appendChild(p); $("#plBack", p).onclick = closePlayer;
  if (A && A.setLandscape) { try { A.setLandscape(); } catch (e) {} }
  const box = $("#stbox", p), cv = $("#cv", p), say = $("#say", p), ctl = $("#ctl", p); let hideT;
  const showCtl = () => { ctl.classList.remove("hide"); clearTimeout(hideT); hideT = setTimeout(() => ctl.classList.add("hide"), 3000); }; box.addEventListener("pointerdown", showCtl); showCtl();
  $("#fs", p).onclick = () => { box.classList.toggle("fs"); setTimeout(() => room && room.resize(), 60); try { if (!document.fullscreenElement && box.requestFullscreen) box.requestFullscreen().catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} };
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) { box.classList.remove("fs"); setTimeout(() => room && room.resize(), 60); } });
  addEventListener("resize", () => room && room.resize());
  let paused = false; $("#pp", p).onclick = () => { paused = !paused; $("#pp", p).textContent = paused ? "▶" : "⏸"; room && room.pause(paused); };
  const t0 = Date.now(); const tk = setInterval(() => { if (!$("#player")) return clearInterval(tk); const s = Math.floor((Date.now() - t0) / 1000); $("#tmr", p).textContent = fmtT(s); const pr = Math.min(96, s / 6); $("#sk", p).style.width = pr + "%"; $("#skd", p).style.left = pr + "%"; $("#viewers", p).textContent = "👀 " + (1 + (s % 3)); }, 1000);

  /* preparation counter counts UP, and freezes while there is a problem */
  let secs = 0, counting = true; const ct = setInterval(() => { if (counting) { secs++; const e = $("#pcnt", p); if (e) e.textContent = fmtT(secs); if (secs % 4 === 0) { const m = $("#pmsg", p); if (m && counting) m.textContent = pick(FUNNY_PREP); } } }, 1000);
  const setPrep = (msg, sub) => { const m = $("#pmsg", p), s = $("#psub", p); if (m) m.textContent = msg; if (s) s.textContent = sub; };
  let data;
  try {
    data = await retryCall("/api/lesson/start", {subject: S.subject, lesson: S.lesson, grade_id: S.grade}, {
      cancelled: () => !alive(),
      onTry: n => { counting = true; setPrep(pick(FUNNY_PREP), n > 1 ? `محاولة رقم ${n}` : "المستر بيحضّر الحصة"); },
      onBusy: (code, n) => { counting = false; setPrep(code === "NETWORK" ? "مفيش اتصال بالإنترنت، بنحاول تاني ☎️" : ERROR_BUSY, `محاولة رقم ${n} — العداد واقف لحد ما المستر يرد`); }
    });
  } catch (e) {
    clearInterval(ct); counting = false; if (!alive()) return;
    const keyProblem = e.code === "AI_SETUP"; const m = $("#prep", p);
    m.innerHTML = `<div style="font-size:58px">${keyProblem ? "🔑" : "🤒"}</div><div class="msg">${keyProblem ? "المستر مش قادر يتصل. راجع مفتاح Gemini من الضبط." : ERROR_TIRED}</div><strong style="font-size:30px">${fmtT(secs)}</strong><div class="row"><button class="pill" id="pr">حاول تاني</button>${keyProblem ? `<button class="pill ghost" id="pset">افتح الضبط</button>` : ""}</div>`;
    if (!keyProblem) recordIncident(e.code || "SERVER_ERROR", "lesson/start");
    $("#pr", p).onclick = () => { closePlayer(); openPlayer(); }; if ($("#pset", p)) $("#pset", p).onclick = () => { closePlayer(); dataForm(false); }; return;
  }
  clearInterval(ct); if (!alive()) return; $("#prep", p).remove();
  try { if (A && A.markLessonAttended) A.markLessonAttended(); } catch (e) {}
  room = new Classroom(cv, {subtitle: t => { say.style.display = t ? "block" : "none"; say.textContent = t; }}); room.setLook(S.teacher.id); room.resize(); room.setPersona(S.teacher); room.start(); room.resetCancel();
  try { await runLesson(room, data, alive); } catch (e) { if (!alive()) return; console.error(e); recordIncident("CLIENT_ERROR", "lesson/run"); const b = $("#bubble"); if (b) { b.style.display = "block"; b.textContent = ERROR_TIRED; } }
}
/* in-lesson calls: same retry policy, with a small bubble while the teacher is "being called" */
async function lessonCall(url, body, alive) {
  const b = $("#bubble");
  try { return await retryCall(url, body, {cancelled: () => !alive(), onBusy: () => { if (b) { b.style.display = "block"; b.textContent = ERROR_BUSY; } }, onTry: () => { if (b) b.style.display = "none"; }}); }
  finally { if (b) b.style.display = "none"; }
}
function ask(question, options) {
  return new Promise(res => { const b = document.createElement("div"); b.className = "qbox"; b.innerHTML = `<h4>${esc(question)}</h4>${options.map((o, i) => `<button class="opt" data-i="${i}">${esc(o)}</button>`).join("")}`; $("#stbox").appendChild(b); b.querySelectorAll(".opt").forEach(x => x.onclick = () => { b.querySelectorAll(".opt").forEach(y => y.disabled = true); res({i: +x.dataset.i, el: x, box: b}); }); });
}
function yesno(q) { return new Promise(res => { const b = document.createElement("div"); b.className = "qbox"; b.innerHTML = `<h4>${esc(q)}</h4><div class="row"><button id="yy">أيوه فهمت ✅</button><button id="nn" class="no">لأ، اشرح تاني 🙋</button></div>`; $("#stbox").appendChild(b); $("#yy", b).onclick = () => { b.remove(); res(true); }; $("#nn", b).onclick = () => { b.remove(); res(false); }; }); }
async function runLesson(R, d, alive) {
  const name = S.name || "يا بطل"; const colors = PENCOLORS.filter(c => c !== "black"); const tn = S.teacher.name;
  await R.enter(); if (!alive()) return;
  await R.faceClass(); await R.ahem(); await R.say(`أهلا أهلا يا ${name}! أنا ${tn}. النهارده هنذاكر سوا ${S.lesson}. جاهز؟`); await R.laugh();
  await R.write(d.title || S.lesson, "blue");
  if (d.objectives && d.objectives.length) { await R.faceClass(); await R.say("أهداف الدرس: " + d.objectives.slice(0, 3).join("، ")); }
  let idx = 0, seg = d.segment;
  while (seg && alive()) {
    await teachSegment(R, seg, colors, idx, name, alive); if (!alive()) return;
    let ok = false, cp = seg.checkpoint;
    while (!ok && alive()) {
      await R.faceClass(); await R.say(`${name}، ركّز معايا في السؤال ده.`);
      const a = await ask(cp.question, cp.options); const right = a.i === cp.correct_index; a.el.classList.add(right ? "ok" : "no");
      if (right) { SFX.ding(); ok = true; await R.laugh(); await R.say(cp.feedback || "برافو عليك!"); a.box.remove(); }
      else { SFX.oops(); a.box.remove(); R.T.brow = 1; await R.say("قربت! خلّيني أعيد الجزء ده بسرعة."); await R.say((seg.explanation || "").split(/[.؟!]/).slice(0, 2).join(". ")); if (cp.hint) await R.say("تلميح: " + cp.hint);
        try { const nq = await lessonCall("/api/lesson/checkpoint", {session_id: d.session_id, index: idx, avoid: cp.question}, alive); cp = nq.checkpoint; } catch (e) { if (!alive()) return; } }
    }
    if (!alive()) return;
    const got = await yesno("فهمت الجزء ده؟"); await R.say(got ? "عفارم عليك!" : "ولا يهمك، هشرحها بطريقة تانية خالص.");
    if (!got) { try { const rt = await lessonCall("/api/lesson/reteach", {session_id: d.session_id, index: idx}, alive); await R.eraseBoard(); await teachSegment(R, rt.segment, colors, idx, name, alive); } catch (e) { if (!alive()) return; await R.say(failText(e, "lesson/reteach")); } continue; }
    let nx; try { nx = await lessonCall("/api/lesson/next", {session_id: d.session_id, index: idx}, alive); } catch (e) { if (!alive()) return; await R.say(failText(e, "lesson/next")); break; }
    if (nx.completed) break; seg = nx.segment; idx = nx.index;
    if (idx % 2 === 0) { await R.faceClass(); await R.sip(); await R.cough(); }
  }
  if (!alive()) return;
  await R.faceClass(); await R.say(`خلصنا الدرس يا ${name}! كنت ممتاز. اتفضل امتحن نفسك بعد الحصة.`); await R.laugh();
  const g = gate(`<p class="big">🎉</p><h2>الحصة خلصت!</h2><p>تحب تمتحن نفسك على الدرس؟</p><div class="row"><button class="pill" id="gEx">امتحان على الدرس</button><button class="pill ghost" id="gBk">رجوع</button></div>`);
  $("#gEx", g).onclick = () => { g.close(); closePlayer(); startExam(false); }; $("#gBk", g).onclick = () => { g.close(); closePlayer(); };
}
async function teachSegment(R, seg, colors, idx, name, alive) {
  await R.eraseBoard(); await R.faceClass();
  if (idx % 2 === 1 && Math.random() < .6) await R.say(`يا ${name}، الجزء ده مهم أوي!`);
  R.say(seg.explanation || seg.title);
  const lines = [seg.title, ...(seg.board_lines || []).slice(0, 4)]; if (seg.example) lines.push("مثال: " + String(seg.example).slice(0, 70));
  for (let i = 0; i < lines.length; i++) { if (!alive()) return; await R.write(lines[i], i === 0 ? "red" : colors[(i + idx) % colors.length]); }
  while (R.T.talking && alive()) await sleep(250);
}
window.addEventListener("load", () => startup());
})();
