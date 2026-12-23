/* VOLTAGE EDU AI 1.0 — startup, hub, settings, feedback */
(() => {
const {$, $$, L, esc, sleep} = V;

/* ---------- fee notice (once per session, before entering any section) ---------- */
V.cfg = {};
V.feeNotice = () => new Promise(res => {
  if (V.noticeShown) return res(); V.noticeShown = true;
  const custom = V.lang === "en" ? V.cfg.notice_en : V.cfg.notice;
  const m = V.modal(`<div class="kicker">${L("إشعار", "NOTICE")}</div><h2>${L("المستر هيحتاج مصاريف الحصة قريبًا", "The teacher will soon need lesson fees")}</h2><p class="sub" style="margin:10px 0 20px">${esc(custom || L("التطبيق مجاني حاليًا. قريبًا هنحتاج مصاريف رمزية للحصص عشان نقدر نكمّل التطوير ونغطّي تكلفة التشغيل، وهنبلّغك قبلها بوقت كافي.", "The app is free for now. Soon we will need small lesson fees to keep developing and cover running costs. We will tell you well in advance."))}</p><button class="btn block" id="fnOk">${L("تمام، فاهم", "OK, understood")}</button>`, {close: false, onClose: res});
  $("#fnOk", m.el).onclick = () => m.close();
});
V.enter = async fn => { await V.feeNotice(); fn(); };

/* ---------- startup pieces ---------- */
function askLanguage() {
  return new Promise(res => {
    const m = V.modal(`<div class="kicker">LANGUAGE · اللغة</div><h2>اختار لغة البرنامج<br>Choose your language</h2><div class="list" style="margin-top:18px"><button class="tile" data-l="ar"><span class="num">AR</span><span><span class="tt">العربية</span><span class="ds" style="display:block">مصري مبسّط · RTL</span></span><span class="ar">${V.ico("arrow")}</span></button><button class="tile" data-l="en" dir="ltr"><span class="num">EN</span><span><span class="tt">English</span><span class="ds" style="display:block">Clear and simple · LTR</span></span><span class="ar">${V.ico("arrow")}</span></button></div>`, {close: false});
    $$(".tile", m.el).forEach(b => b.onclick = () => { V.setLang(b.dataset.l); V.store.set("v_lang_set", 1); m.close(); res(); });
  });
}
function askNotifications() {
  if (V.store.get("v_notif_asked")) return Promise.resolve();
  return new Promise(res => {
    const m = V.modal(`<div class="kicker">${L("الإشعارات", "NOTIFICATIONS")}</div><h2>${L("نبّهك على مذاكرتك؟", "Remind you to study?")}</h2><p class="sub" style="margin:10px 0 20px">${L("رسائل تحفيزية لو فاتك يوم مذاكرة، وتنبيه بالتحديثات، وأذان الصلاة لو فعّلته. تقدر تقفلها في أي وقت.", "Motivational reminders if you miss a day, update alerts, and prayer-time adhan if you enable it. You can turn them off any time.")}</p><div class="stack"><button class="btn block" id="nOk">${L("فعّل الإشعارات", "Enable notifications")}</button><button class="btn line block" id="nNo">${L("مش دلوقتي", "Not now")}</button></div>`, {close: false});
    const done = () => { V.store.set("v_notif_asked", 1); m.close(); res(); };
    $("#nOk", m.el).onclick = async () => { try { if (V.A && V.A.requestNotifications) { V.A.requestNotifications(); V.store.set("v_reminders", 1); } else if ("Notification" in window) await Notification.requestPermission(); } catch (e) {} done(); };
    $("#nNo", m.el).onclick = done;
  });
}
async function applyFullOta() {
  try {
    const info = await V.api("/api/ota/check");
    if (!info || !info.ok || !info.update_available) return;
    const result = await V.api("/api/ota/apply", {});
    if (result && result.ok) {
      V.toast(L("تم تحديث ملفات البرنامج", "App files updated"), 3000);
      location.reload();
    }
  } catch (e) {
    console.warn("Full OTA check failed");
  }
}
async function checkUpdates(interactive) {
  const m = V.modal(`<div class="kicker">${L("التحديثات", "UPDATES")}</div><h2>${L("بنفحص التحديثات", "Checking for updates")}</h2><div class="spin"></div><p class="sub" id="uMsg" style="text-align:center">…</p>`, {close: false});
  await sleep(350);
  let apk = null, style = null;
  try {
    let installedCode = 0;
    try { if (V.A && V.A.getAppVersionCode) installedCode = Number(V.A.getAppVersionCode()) || 0; } catch (e) {}
    const suffix = installedCode > 0 ? ("?current_version_code=" + encodeURIComponent(installedCode)) : "";
    apk = await V.api("/api/update/check" + suffix);
  } catch (e) {}
  try { style = await V.api("/api/style/check"); } catch (e) {}
  const hasApk = !!(apk && apk.update_available);
  const hasStyle = !!(style && style.update_available);
  if (!hasApk && !hasStyle) {
    const good = !!((apk && apk.ok) || (style && style.ok));
    m.box.innerHTML = `<div class="kicker">${L("التحديثات", "UPDATES")}</div><h2>${L("كل حاجة محدثة", "Everything is up to date")}</h2><p class="sub">${good ? L("مفيش تحديثات جديدة حاليًا.", "No new updates right now.") : (interactive ? L("مقدرتش أتحقق من التحديثات. اتأكد من الإنترنت وحاول تاني.", "Could not check for updates. Check your connection and try again.") : L("مفيش تحديثات متاحة حاليًا.", "No updates are available right now."))}</p><button class="btn block" id="uDone">${L("تمام", "Done")}</button>`;
    $("#uDone", m.box).onclick = () => m.close();
    if (!interactive) await sleep(850);
    return;
  }
  const inc = V.store.get("v_incidents", []).length > 0;
  m.box.innerHTML = `<div class="kicker">${L("التحديثات", "UPDATES")}</div><h2>${L("فيه حاجات جديدة", "New updates available")}</h2>
    ${hasStyle ? `<div class="box" style="margin:14px 0"><b>${L("تحديث شكل التطبيق", "App design update")}</b><p class="sub">${esc(style.notes || L("تحسينات في الواجهة والحركات والألوان.", "Interface, motion and color improvements."))}</p><p class="small mut">${L("التصميم", "Design")} ${esc(style.version)} · ${(style.size_bytes / 1024).toFixed(0)} KB</p><button class="btn block" id="uStyle">${L("طبّق تحديث التصميم", "Apply design update")}</button></div>` : ""}
    ${hasApk ? `<div class="box" style="margin:14px 0"><b>${L("تحديث البرنامج", "App update")}</b><p class="sub">${esc(apk.notes || "")}</p><p class="small mut">${esc(apk.version)} · ${(apk.size_bytes / 1024 / 1024).toFixed(1)} MB</p><div id="uProg"></div><button class="btn block" id="uGo">${L("حمّل وثبّت التحديث", "Download & install")}</button></div>` : ""}
    ${inc && hasApk ? `<div class="note">${L("التحديث ده فيه إصلاح للمشكلة اللي حصلت.", "This update fixes the problem you hit.")}</div>` : ""}
    <button class="btn line block" id="uLater" style="margin-top:12px">${L("بعدين", "Later")}</button>`;
  if (hasStyle) {
    $("#uStyle", m.box).onclick = async () => {
      const b = $("#uStyle", m.box); b.disabled = true; b.textContent = L("جاري تطبيق التصميم...", "Applying design...");
      try {
        const r = await V.api("/api/style/apply", {});
        if (!r.ok) throw new Error(r.message || "Apply failed");
        const old = document.querySelector('link[href*="/api/style/current.css"]');
        if (old) old.href = "/api/style/current.css?v=" + Date.now();
        b.textContent = L("تم تطبيق التصميم بنجاح", "Design updated successfully");
        V.toast(L("اتحدّث شكل البرنامج من غير تنزيل APK", "App design updated without downloading an APK"), 3500);
      } catch (e) { b.disabled = false; b.textContent = L("حاول تطبيق التصميم تاني", "Retry design update"); V.toast(e.message || "Update failed"); }
    };
  }
  if (hasApk) {
    window.onVoltageUpdateProgress = (p, msg) => { const e = $("#uProg", m.box); if (e) e.innerHTML = `<div class="prog"><i style="width:${p}%"></i></div><p class="small mut">${esc(msg)}</p>`; };
    window.onVoltageUpdateFinished = (ok, msg) => { const e = $("#uProg", m.box); if (e) e.innerHTML = `<p class="small">${esc(msg)}</p>`; if (!ok && $("#uGo", m.box)) $("#uGo", m.box).disabled = false; };
    $("#uGo", m.box).onclick = () => { $("#uGo", m.box).disabled = true; try { if (V.A && V.A.downloadAndInstall) V.A.downloadAndInstall(apk.apk_url, apk.sha256, apk.size_bytes); else window.open(apk.apk_url, "_blank"); } catch (e) { $("#uGo", m.box).disabled = false; } };
  }
  $("#uLater", m.box).onclick = () => m.close();
}
async function checkFixed() {
  const inc = V.store.get("v_incidents", []); if (!inc.length) return;
  const top = Math.max(...inc.map(i => i.vc || 0));
  if (V.vc > top) { V.store.set("v_incidents", []); try { if (V.A && V.A.setIncidentPending) V.A.setIncidentPending(0); } catch (e) {}
    V.notify(L("المستر خف وبقى كويس", "The teacher is better!"), L("المشكلة اتصلحت. يلا نكمل.", "The problem is fixed. Let's continue."));
    await new Promise(res => { const m = V.modal(`<div class="kicker">${L("تم الإصلاح", "FIXED")}</div><h2>${L("المستر خف وبقى كويس", "The teacher is feeling better")}</h2><p class="sub" style="margin:10px 0 20px">${L("المشكلة اللي حصلت قبل كده اتصلحت. يلا نكمل مذاكرة.", "The earlier problem has been fixed. Let's keep studying.")}</p><button class="btn block" id="fxOk">${L("تمام", "OK")}</button>`, {close: false}); $("#fxOk", m.el).onclick = () => { m.close(); res(); }; }); }
}
function tutorial(force) {
  if (!force && V.store.get("v_tut")) return Promise.resolve();
  const steps = [
    [L("اختار مجالك", "Pick your track"), L("تعليم أساسي بمنهج بلدك، أزهري، ديني، برمجة، تعليم حر، مساعد ذكي، ورحلة فضائية.", "School curriculum for your country, Azhari, Islamic, coding, free learning, an AI assistant and a space journey.")],
    [L("اختار مدرسك", "Choose your teacher"), L("٨ مدرسين بأشكال وأصوات مختلفة يشرحوا لايف على السبورة، أو اقرأ الشرح من غير مستر.", "Eight teachers with different looks and voices teach live on the board — or read the explanation without a teacher.")],
    [L("امتحن نفسك", "Test yourself"), L("إنت اللي بتحدد الامتحان: عدد الأسئلة والصعوبة والوقت.", "You design the exam: number of questions, difficulty and time.")],
    [L("رأيك يهمنا", "We want your feedback"), L("زرار «رأيك» تحت بيوصل مباشرة للمطوّر.", "The Feedback button below goes straight to the developer.")]
  ];
  return new Promise(res => { let i = 0; const m = V.modal("", {close: false});
    const draw = () => { const [t, p] = steps[i]; m.box.innerHTML = `<div class="kicker">${L("جولة سريعة", "QUICK TOUR")} · ${V.num(i + 1)}/${V.num(steps.length)}</div><h2>${t}</h2><p class="sub" style="margin:10px 0 22px">${p}</p><div class="prog"><i style="width:${((i + 1) / steps.length) * 100}%"></i></div><div class="row" style="margin-top:16px"><button class="btn" id="tN">${i < steps.length - 1 ? L("التالي", "Next") : L("يلا نبدأ", "Start")}</button><button class="btn line" id="tS">${L("تخطي", "Skip")}</button></div>`; $("#tN", m.box).onclick = () => { if (i < steps.length - 1) { i++; draw(); } else fin(); }; $("#tS", m.box).onclick = fin; };
    const fin = () => { V.store.set("v_tut", 1); m.close(); res(); }; draw(); });
}
const GOVS = ["القاهرة","الجيزة","الإسكندرية","القليوبية","الشرقية","الدقهلية","الغربية","المنوفية","البحيرة","كفر الشيخ","دمياط","بورسعيد","الإسماعيلية","السويس","شمال سيناء","جنوب سيناء","الفيوم","بني سويف","المنيا","أسيوط","سوهاج","قنا","الأقصر","أسوان","البحر الأحمر","الوادي الجديد","مطروح"];
V.name = () => V.store.get("v_name", "");
async function dataForm(first) {
  let p = {}; try { p = await V.api("/api/profile"); } catch (e) {}
  return new Promise(res => {
    const m = V.modal(`<div class="kicker">${L("حسابك", "YOUR PROFILE")}</div><h2>${L("بياناتك", "Your details")}</h2><p class="sub">${first ? L("عشان المستر يعرفك ويناديك باسمك.", "So the teacher can greet you by name.") : ""}</p>
      <label class="lb">${L("إنت؟", "You are")}</label><select id="dType"><option value="student" ${p.student_type === "student" ? "selected" : ""}>${L("طالب / طالبة", "Student")}</option><option value="parent" ${p.student_type === "parent" ? "selected" : ""}>${L("ولي أمر", "Parent")}</option><option value="other" ${p.student_type === "other" ? "selected" : ""}>${L("أخرى", "Other")}</option></select>
      <label class="lb">${L("الاسم", "Name")}</label><input id="dName" maxlength="40" value="${esc(p.name || V.name())}">
      <label class="lb">${L("الصف / المستوى", "Grade / level")}</label><input id="dGrade" maxlength="40" value="${esc(V.store.get("v_grade_txt", ""))}" placeholder="${L("مثال: السادس الابتدائي", "e.g. Grade 6")}">
      <label class="lb">${L("المدرسة (اختياري)", "School (optional)")}</label><input id="dSchool" maxlength="80" value="${esc(p.school || "")}">
      <label class="lb">${L("المحافظة / المدينة (اختياري)", "City / governorate (optional)")}</label><input id="dGov" maxlength="60" list="govs" value="${esc(p.governorate || "")}"><datalist id="govs">${GOVS.map(x => `<option value="${x}">`).join("")}</datalist>
      <label class="lb">${L("هدفك", "Your goal")}</label><input id="dTarget" maxlength="80" value="${esc(p.target || "")}" placeholder="${L("مثال: مجموع كبير", "e.g. top grades")}">
      <label class="lb">⚡ ${L("مفتاح Groq (سريع جداً ومجاني — الأفضل)", "Groq API key (Fastest & Free — Recommended)")}</label><input id="dGroqKey" type="password" autocomplete="off" placeholder="gsk_..."><div class="small mut" style="margin:2px 0 8px">${L("جيبه مجاناً من: console.groq.com/keys", "Get it free at: console.groq.com/keys")}</div>
<<<<<<< HEAD
      <label class="lb">🎙️ ${L("مفتاح ElevenLabs (الصوت الأساسي فائق السرعة)", "ElevenLabs API key (Ultra-Fast Primary Voice)")}</label><input id="dElevenKey" type="password" autocomplete="off" placeholder="sk_..."><div class="small" style="margin:2px 0 8px;color:#38f3ff;font-weight:700">⚡ ${L("يعمل بموديل Flash v2.5 الأسرع (~75ms) — تم إلغاء Edge وصوت الجهاز نهائياً.", "Powered by ultra-fast Flash v2.5 (~75ms) — Edge & device voice removed.")}</div>
      <label class="lb">${L("مفتاح Gemini (احتياطي للصوت + الشرح)", "Gemini API key (Voice fallback + AI)")} ${p.ai_ready ? "— " + L("متسجل", "saved") : ""}</label><input id="dKey" type="password" autocomplete="off" placeholder="${p.ai_ready ? L("سيبه فاضي لو مش عايز تغيّره", "leave empty to keep") : "AIza..."}">
      <div class="row" style="margin:10px 0"><button class="btn line sm" id="dHowEleven">🎙️ ${L("إزاي أجيب مفتاح ElevenLabs؟", "ElevenLabs key?")}</button><button class="btn line sm" id="dHowGroq">⚡ ${L("إزاي أجيب مفتاح Groq؟", "How to get Groq key?")}</button><button class="btn line sm" id="dHow">${L("مفتاح Gemini؟", "Gemini key?")}</button><button class="btn line sm" id="dTest">${L("اختبر المفتاح", "Test key")}</button></div><div id="dMsg" class="note" style="display:none"></div>
=======
      <label class="lb">${L("مفتاح Gemini (عشان المستر يشتغل)", "Gemini API key (powers the teacher)")} ${p.ai_ready ? "— " + L("متسجل", "saved") : ""}</label><input id="dKey" type="password" autocomplete="off" placeholder="${p.ai_ready ? L("سيبه فاضي لو مش عايز تغيّره", "leave empty to keep") : "AIza..."}"><div class="small" style="margin:3px 0 8px;color:#fbbf24;font-weight:700">⚠️ ${L("معلومة: الصوت المصري شغال مجانًا وبدون حدود (edge-tts) — مفتاح Gemini احتياطي فقط.", "Note: A new key is required for each lesson (free Gemini TTS quota is limited).")}</div>
      <div class="row" style="margin:10px 0"><button class="btn line sm" id="dHowGroq">⚡ ${L("إزاي أجيب مفتاح Groq؟", "How to get Groq key?")}</button><button class="btn line sm" id="dHow">${L("مفتاح Gemini؟", "Gemini key?")}</button><button class="btn line sm" id="dTest">${L("اختبر المفتاح", "Test key")}</button></div><div id="dMsg" class="note" style="display:none"></div>
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
      <div class="row" style="margin-top:12px"><button class="btn" id="dSave">${L("حفظ", "Save")}</button>${first ? "" : `<button class="btn line" id="dClose">${L("إغلاق", "Close")}</button>`}</div>`, {close: false});
    const msg = (t, ok) => { const e = $("#dMsg", m.box); e.style.display = "block"; e.textContent = t; };
    const saveKey = async () => {
      const gk = $("#dGroqKey", m.box) ? $("#dGroqKey", m.box).value.trim() : "";
      if (gk) {
        try { await V.api("/api/settings/groq-key", {api_key: gk}); }
        catch (e) { msg(L("مفتاح Groq شكله مش صحيح (لازم يبدأ بـ gsk_).", "Invalid Groq API key (must start with gsk_)."), false); return false; }
      }
<<<<<<< HEAD
      const ek = $("#dElevenKey", m.box) ? $("#dElevenKey", m.box).value.trim() : "";
      if (ek) {
        try { await V.api("/api/settings/eleven-key", {api_key: ek}); }
        catch (e) { msg(L("مفتاح ElevenLabs شكله مش صحيح.", "Invalid ElevenLabs API key."), false); return false; }
      }
      const k = $("#dKey", m.box).value.trim(); if (!k) return true; try { if (V.A && V.A.saveGeminiApiKey) { V.A.saveGeminiApiKey(k); await sleep(400); } await V.api("/api/settings/api-key", {api_key: k}); return true; } catch (e) { msg(L("المفتاح شكله مش صحيح. اضغط «إزاي أجيب المفتاح؟»", "The key looks invalid. Tap \"How do I get a key?\""), false); return false; } };
    $("#dHowEleven", m.box).onclick = elevenGuide;
=======
      const k = $("#dKey", m.box).value.trim(); if (!k) return true; try { if (V.A && V.A.saveGeminiApiKey) { V.A.saveGeminiApiKey(k); await sleep(400); } await V.api("/api/settings/api-key", {api_key: k}); return true; } catch (e) { msg(L("المفتاح شكله مش صحيح. اضغط «إزاي أجيب المفتاح؟»", "The key looks invalid. Tap \"How do I get a key?\""), false); return false; } };
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
    $("#dHowGroq", m.box).onclick = groqGuide;
    $("#dHow", m.box).onclick = keyGuide;
    $("#dTest", m.box).onclick = async () => { msg(L("بجرّب المفتاح...", "Testing key..."), true); if (!(await saveKey())) return; try { await V.api("/api/ai/test", {}); msg(L("المفتاح شغال والمستر جاهز.", "Key works — the teacher is ready."), true); } catch (e) { msg(e.code === "AI_SETUP" ? L("المفتاح مش مقبول، اتأكد إنك نسخته كامل.", "Key rejected — make sure you copied all of it.") : e.code === "AI_BUSY" ? L("الخدمة مشغولة دلوقتي، المفتاح غالبًا سليم.", "Service is busy; the key is probably fine.") : e.message, false); } };
    $("#dSave", m.box).onclick = async () => { const name = $("#dName", m.box).value.trim(); if (!name) return msg(L("اكتب اسمك الأول.", "Enter your name first."), false); if (!(await saveKey())) return;
      try { await V.api("/api/profile", {name, grade_id: "p6", target: $("#dTarget", m.box).value.trim() || "—", school: $("#dSchool", m.box).value.trim(), governorate: $("#dGov", m.box).value.trim(), student_type: $("#dType", m.box).value}); } catch (e) { return msg(L("تعذر حفظ البيانات: ", "Could not save: ") + e.message, false); }
      V.store.set("v_name", name); V.store.set("v_grade_txt", $("#dGrade", m.box).value.trim()); V.store.set("v_profile_done", 1); m.close(); res(); };
    if ($("#dClose", m.box)) $("#dClose", m.box).onclick = () => { m.close(); res(); };
  });
}
function keyGuide() {
  const steps = [
    [L("افتح موقع جوجل", "Open Google's site"), L("افتح الرابط ده من المتصفح:", "Open this link in your browser:"), "aistudio.google.com/apikey"],
    [L("سجّل دخول", "Sign in"), L("سجّل بحساب Gmail بتاعك (أي حساب جوجل).", "Sign in with any Google account.")],
    [L("اعمل مفتاح", "Create a key"), L("اضغط الزرار المكتوب عليه Create API key.", "Tap the button labelled Create API key.")],
    [L("اختار مشروع", "Pick a project"), L("لو سألك، اختار Create API key in new project أو أي مشروع موجود.", "If asked, choose Create API key in new project or an existing project.")],
    [L("انسخ المفتاح", "Copy the key"), L("هيظهرلك كلام طويل بيبدأ بـ AIza. اضغط أيقونة النسخ جنبه.", "A long text starting with AIza appears. Tap the copy icon next to it.")],
    [L("ارجع والصق", "Come back and paste"), L("الصق المفتاح في خانة المفتاح هنا واضغط «اختبر المفتاح».", "Paste it into the key field and tap Test key.")],
    [L("خلي بالك", "Keep it private"), L("المفتاح بتاعك لوحدك: متبعتوش لحد ومتنشرهوش. جوجل بتحط حدود استخدام، فلو ظهرت رسالة ازدحام جرّب بعد شوية.", "Your key is yours alone — never share it. Google applies usage limits; if you see a busy message, try again shortly.")]
  ];
  let i = 0; const m = V.modal("");
  const draw = () => { const [t, p, link] = steps[i]; m.box.innerHTML = `<div class="kicker">${L("الخطوة", "STEP")} ${V.num(i + 1)} / ${V.num(steps.length)}</div><h2>${t}</h2><p class="sub">${p}</p>${link ? `<div class="box" dir="ltr" style="margin:14px 0;user-select:all">${link}</div><div class="row"><button class="btn sm" id="kO">${L("افتح الرابط", "Open link")}</button><button class="btn line sm" id="kC">${L("نسخ", "Copy")}</button></div>` : ""}<div class="prog" style="margin-top:18px"><i style="width:${((i + 1) / steps.length) * 100}%"></i></div><div class="row" style="margin-top:14px"><button class="btn line" id="kP" ${i === 0 ? "disabled" : ""}>${L("السابق", "Back")}</button><button class="btn" id="kN">${i < steps.length - 1 ? L("التالي", "Next") : L("تمام", "Done")}</button></div>`;
    if (link) { $("#kO", m.box).onclick = () => V.openLink("https://" + link); $("#kC", m.box).onclick = () => V.copyText("https://" + link); }
    $("#kP", m.box).onclick = () => { i--; draw(); }; $("#kN", m.box).onclick = () => { if (i < steps.length - 1) { i++; draw(); } else m.close(); }; };
  draw();
}

<<<<<<< HEAD
function elevenGuide() {
  const steps = [
    [L("افتح موقع ElevenLabs", "Open ElevenLabs"), L("افتح الرابط ده من المتصفح:", "Open this link in your browser:"), "elevenlabs.io/app/settings/api-keys"],
    [L("سجّل دخول أو اعمل حساب", "Sign in or sign up"), L("سجّل بحساب Google أو الإيميل بتاعك (في باقة مجانية بتكفي للاستخدام).", "Sign in with Google or email (a free tier is included).")],
    [L("اعمل مفتاح API", "Create an API key"), L("اضغط زرار Create API Key، واكتب اسم ليه زي VOLTAGE.", "Click Create API Key and give it a name like VOLTAGE.")],
    [L("تفعيل صلاحية الصوت", "Enable Text-to-Speech"), L("لو ظهرتلك صلاحيات (Permissions)، فعّل Text to Speech = Access.", "If permissions appear, enable Text to Speech = Access.")],
    [L("انسخ المفتاح", "Copy the key"), L("هيظهرلك مفتاح طويل بيبدأ بـ sk_ — انسخه كامل فوراً لأنه مش هيظهر تاني.", "A long key starting with sk_ appears — copy it right away.")],
    [L("الصقه في الإعدادات", "Paste it in Settings"), L("ارجع للضبط هنا، الصق المفتاح في خانة ElevenLabs واضغط «حفظ»، وهيشتغل الصوت فائق السرعة تلقائياً.", "Return to Settings, paste it into the ElevenLabs box, and tap Save.")]
  ];
  let i = 0; const m = V.modal("");
  const draw = () => {
    const [t, p, link] = steps[i];
    m.box.innerHTML = `<div class="kicker">${L("الخطوة", "STEP")} ${V.num(i + 1)} / ${V.num(steps.length)}</div><h2>${t}</h2><p class="sub">${p}</p>${link ? `<div class="box" dir="ltr" style="margin:14px 0;user-select:all">${link}</div><div class="row"><button class="btn sm" id="eO">${L("افتح الرابط", "Open link")}</button><button class="btn line sm" id="eC">${L("نسخ", "Copy")}</button></div>` : ""}<div class="prog" style="margin-top:18px"><i style="width:${((i + 1) / steps.length) * 100}%"></i></div><div class="row" style="margin-top:14px"><button class="btn line" id="eP" ${i === 0 ? "disabled" : ""}>${L("السابق", "Back")}</button><button class="btn" id="eN">${i < steps.length - 1 ? L("التالي", "Next") : L("تمام", "Done")}</button></div>`;
    if (link) { $("#eO", m.box).onclick = () => V.openLink("https://" + link); $("#eC", m.box).onclick = () => V.copyText("https://" + link); }
    $("#eP", m.box).onclick = () => { i--; draw(); }; $("#eN", m.box).onclick = () => { if (i < steps.length - 1) { i++; draw(); } else m.close(); };
  };
  draw();
}

=======
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
/* ---------- settings + feedback ---------- */
function openSettings() {
  const rem = V.store.get("v_reminders") === 1, tts = V.store.get("v_tts", 1) === 1;
  const m = V.modal(`<div class="kicker">${L("الضبط", "SETTINGS")}</div><h2>VOLTAGE EDU AI 1.0</h2><p class="small mut">${L("النسخة", "Build")} ${esc(V.ver)} · ${V.vc}</p>
    <div class="list" style="margin-top:14px">
      <button class="tile" id="sData"><span class="num">01</span><span><span class="tt">${L("بياناتي والمفتاح", "Profile & key")}</span></span><span class="ar">${V.ico("arrow")}</span></button>
      <button class="tile" id="sLang"><span class="num">02</span><span><span class="tt">${L("اللغة", "Language")}: ${V.lang === "en" ? "English → العربية" : "العربية → English"}</span></span><span class="ar">${V.ico("arrow")}</span></button>
<<<<<<< HEAD
      <button class="tile" id="sTts"><span class="num">03</span><span><span class="tt">${L("صوت المستر الطبيعي", "Natural teacher voice")}: ${tts ? L("شغّال", "ON") : L("مقفول", "OFF")}</span><span class="ds" style="display:block">${L("بيستخدم ElevenLabs Flash v2.5 فائق السرعة (وGemini احتياطي فقط).", "Uses ultra-fast ElevenLabs Flash v2.5 (Gemini fallback only).")}</span></span><span class="ar">${V.ico("arrow")}</span></button>
      <div class="card" style="padding:12px;margin:4px 0;border:1px solid rgba(56,243,255,.35);background:rgba(10,18,38,.75)">
        <div class="tt" style="font-size:13.5px;margin-bottom:6px">🎙️ ${L("مفتاح صوت ElevenLabs (فائق السرعة)", "ElevenLabs Voice Key (Ultra-Fast)")}</div>
        <div class="row" style="gap:6px;margin-bottom:8px">
          <input id="sElevenIn" type="password" autocomplete="off" dir="ltr" placeholder="sk_..." style="flex:1;min-width:0">
          <button class="btn sm" id="sElevenSave">${L("حفظ", "Save")}</button>
        </div>
        <button class="btn line sm" id="sElevenHow" style="width:100%">🔑 ${L("إزاي أجيب مفتاح ElevenLabs؟", "How do I get an ElevenLabs key?")}</button>
        <div id="sElevenMsg" class="small" style="margin-top:6px;display:none;font-weight:700"></div>
      </div>
=======
      <button class="tile" id="sTts"><span class="num">03</span><span><span class="tt">${L("صوت المستر الطبيعي", "Natural teacher voice")}: ${tts ? L("شغّال", "ON") : L("مقفول", "OFF")}</span><span class="ds" style="display:block">${L("بيستخدم Gemini للصوت الطبيعي، ويعيد المحاولة تلقائيًا عند حدوث مشكلة.", "Uses Gemini natural voice and automatically retries if a problem occurs.")}</span></span><span class="ar">${V.ico("arrow")}</span></button>
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
      <button class="tile" id="sUpd"><span class="num">04</span><span><span class="tt">${L("شوف التحديثات", "Check for updates")}</span></span><span class="ar">${V.ico("arrow")}</span></button>
      <button class="tile" id="sTut"><span class="num">05</span><span><span class="tt">${L("إعادة الجولة", "Replay tour")}</span></span><span class="ar">${V.ico("arrow")}</span></button>
      ${V.A ? `<button class="tile" id="sRem"><span class="num">06</span><span><span class="tt">${L("تذكيرات المستر", "Study reminders")}: ${rem ? L("شغّالة", "ON") : L("مقفولة", "OFF")}</span></span><span class="ar">${V.ico("arrow")}</span></button>` : ""}
      <button class="tile" id="sFb"><span class="num">07</span><span><span class="tt">${L("رأيك يهمنا", "Send feedback")}</span></span><span class="ar">${V.ico("arrow")}</span></button>
      <button class="tile" id="sTheme"><span class="num">🎨</span><span><span class="tt">${L("ستايل الواجهة (الثيمات)", "UI Theme Switcher")}</span><span class="ds" style="display:block">${L("Aurora Bento · Cyber HUD · Solar Dark", "Aurora Bento · Cyber HUD · Solar Dark")}</span></span><span class="ar">${V.ico("arrow")}</span></button>
      <button class="tile" id="sDb"><span class="num">08</span><span><span class="tt">${L("قاعدة البيانات (المسجلين ورأيك)", "Database (Users & Feedback)")}</span><span class="ds" style="display:block">${L("شوف كل اللي سجّل اسمه وكل الآراء والتقييمات وصدّرها CSV.", "View registered users, feedback and export CSV.")}</span></span><span class="ar">${V.ico("arrow")}</span></button>
    </div>`);
  const on = (id, fn) => { const e = $(id, m.box); if (e) e.onclick = fn; };
  on("#sData", async () => { m.close(); await dataForm(false); });
  on("#sLang", () => { V.setLang(V.lang === "en" ? "ar" : "en"); m.close(); V.home(); });
  on("#sTts", () => { V.store.set("v_tts", tts ? 0 : 1); m.close(); openSettings(); });
<<<<<<< HEAD
  on("#sElevenHow", () => elevenGuide());
  on("#sElevenSave", async () => {
    const inp = $("#sElevenIn", m.box), msgEl = $("#sElevenMsg", m.box);
    const key = (inp && inp.value || "").trim();
    if (!key) { msgEl.style.display = "block"; msgEl.style.color = "#fbbf24"; msgEl.textContent = L("الصق المفتاح الأول.", "Paste the key first."); return; }
    try {
      const r = await V.api("/api/settings/eleven-key", {api_key: key});
      msgEl.style.display = "block"; msgEl.style.color = "#34d399";
      msgEl.textContent = L("تم حفظ مفتاح ElevenLabs بنجاح! الموديل: ", "ElevenLabs key saved! Model: ") + (r.model || "eleven_flash_v2_5");
      inp.value = "";
      V.toast && V.toast(L("تم تفعيل صوت ElevenLabs فائق السرعة ⚡", "Ultra-fast ElevenLabs voice enabled ⚡"), 2200);
    } catch (e) {
      msgEl.style.display = "block"; msgEl.style.color = "#f87171";
      msgEl.textContent = e.message || L("تعذر حفظ المفتاح.", "Could not save key.");
    }
  });
=======
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
  on("#sUpd", async () => { m.close(); await checkUpdates(true); });
  on("#sTut", async () => { m.close(); await tutorial(true); });
  on("#sRem", () => { try { if (rem) V.A.cancelDailyReminder(); else { V.A.requestNotifications(); V.A.scheduleDailyReminder(10, 0); } } catch (e) {} V.store.set("v_reminders", rem ? 0 : 1); m.close(); V.toast(rem ? L("اتوقفت", "Turned off") : L("اتفعلت", "Turned on")); });
  on("#sFb", () => { m.close(); openFeedback(); });
  on("#sTheme", () => { m.close(); V.theme && V.theme.openPicker(); });
  on("#sDb", () => { m.close(); V.mods.admin && V.mods.admin.open(); });
}
function openFeedback() {
  let kind = "idea", rating = 0;
  const m = V.modal(`<div class="kicker">${L("للمطوّر", "TO THE DEVELOPER")}</div><h2>${L("رأيك يهمنا", "Your feedback")}</h2><p class="sub">${L("بيوصل مباشرة لمطوّر البرنامج.", "Delivered straight to the app's developer.")}</p>
    <div class="chips" id="fK" style="margin-top:14px"><button class="chip" data-v="problem">${L("مشكلة", "Problem")}</button><button class="chip on" data-v="idea">${L("اقتراح", "Idea")}</button><button class="chip" data-v="love">${L("إعجاب", "Love it")}</button></div>
    <div class="row" id="fS" style="margin:12px 0">${[1, 2, 3, 4, 5].map(n => `<button class="chip" data-n="${n}" style="min-width:48px;text-align:center">${n}</button>`).join("")}</div>
    <textarea id="fM" maxlength="1500" placeholder="${L("اكتب هنا...", "Write here...")}"></textarea><label class="lb">${L("للتواصل (اختياري)", "Contact (optional)")}</label><input id="fC" maxlength="100" placeholder="${L("رقم أو إيميل", "phone or email")}">
    <div class="row" style="margin-top:14px"><button class="btn" id="fSend">${L("إرسال", "Send")}</button></div>`);
  $$("#fK .chip", m.box).forEach(b => b.onclick = () => { kind = b.dataset.v; $$("#fK .chip", m.box).forEach(x => x.classList.toggle("on", x === b)); });
  $$("#fS .chip", m.box).forEach(b => b.onclick = () => { rating = +b.dataset.n; $$("#fS .chip", m.box).forEach(x => x.classList.toggle("on", +x.dataset.n <= rating)); });
  $("#fSend", m.box).onclick = async () => { const message = $("#fM", m.box).value.trim(); if (message.length < 3) return V.toast(L("اكتب رأيك بكلمتين على الأقل", "Write at least a few words")); $("#fSend", m.box).disabled = true;
    try { const r = await V.api("/api/feedback", {kind, rating, message, contact: $("#fC", m.box).value.trim(), student_name: V.name()}); m.close(); V.toast(r.remote ? L("وصل للمطوّر، شكرًا ليك", "Delivered — thank you") : L("اتسجّل وهيتبعت أول ما الخدمة تتفعل", "Saved; it will be sent once delivery is configured"), 3500); } catch (e) { $("#fSend", m.box).disabled = false; V.toast(e.message || "Error"); } };
}
V.openSettings = openSettings; V.openFeedback = openFeedback; V.dataForm = dataForm;

/* ---------- hub ---------- */
const SECTIONS = () => [
  {id: "basic", t: L("التعليم الأساسي", "School Education"), d: L("منهج بلدك من الابتدائي للثانوي: شرح لايف، امتحانات، تدريب.", "Your country's curriculum: live lessons, exams, practice."), open: () => V.mods.school.openBasic()},
  {id: "azhar", t: L("التعليم الأزهري", "Azhari Education"), d: L("المنهج الأزهري لكل السنين: القرآن والعلوم الشرعية واللغة والعلوم.", "The Azhari curriculum for every year."), open: () => V.mods.school.openAzhar()},
  {id: "islam", t: L("التعليم الديني", "Islamic Hub"), d: L("مواقيت الصلاة والأذان، الأذكار، القرآن، القبلة، السبحة، التقويم الهجري.", "Prayer times & adhan, azkar, Quran, qibla, tasbeeh, Hijri calendar."), open: () => V.mods.islamic.open()},
  {id: "code", t: L("التعليم البرمجي", "Programming"), d: L("مسارات ولغات برمجة، دروس عملية، ملعب تجارب، واختبارات.", "Paths, languages, hands-on lessons, playground and tests."), open: () => V.mods.coding.open()},
  {id: "free", t: L("التعليم الحر", "Open Learning"), d: L("اختار لغة التعلم وكورسات في كل المواد، مع اختبارات إتقان وشهادة تقدير.", "Pick a language, take courses in every subject, mastery tests and a certificate."), open: () => V.mods.free.open()},
  {id: "ai", t: "Edu AI", d: L("اسأله أو صوّر له مسألة وهو يرد عليك.", "Ask a question or photograph a problem."), open: () => V.mods.eduai.open()},
  {id: "calc", t: L("الآلة الحاسبة", "Calculator"), d: L("آلة VOLTAGE HYBRID العلمية المتطورة: كسور، دوال، تكامل، مشتقات وحل معادلات.", "VOLTAGE HYBRID scientific calculator: fractions, trig, calculus & equation solver."), open: () => V.mods.calc.open()},
  {id: "space", t: L("التعليم الفضائي", "Space Education"), d: L("ارتحل بصاروخ من الأرض عبر الكواكب والمجرات واتعلم في كل محطة.", "Fly a rocket from Earth through planets and galaxies."), open: () => V.mods.space.open()}
];
V.hub = page => {
  const name = V.name();
  const now = new Date();
  let hijri = "";
  try { hijri = new Intl.DateTimeFormat(V.lang === "en" ? "en-u-ca-islamic-umalqura" : "ar-EG-u-ca-islamic-umalqura", {day: "numeric", month: "long", year: "numeric"}).format(now); } catch (e) {}
  const greg = new Intl.DateTimeFormat(V.lang === "en" ? "en-GB" : "ar-EG", {weekday: "long", day: "numeric", month: "long"}).format(now);
  const next = V.mods.islamic && V.mods.islamic.nextLine ? V.mods.islamic.nextLine() : null;
  const rk = V.xp ? V.xp.rank() : {cur: {ico: "⚡", ar: "مبتدئ", en: "Starter", color: "#00f0ff"}, pct: 10, xp: 0};
  const streak = V.xp ? V.xp.streak() : 1;

  const bento = [
    {id: "basic", span: "wide", ico: "🌍", col: "#00f0ff", t: L("كوكب الأرض · مناهج العالم", "Planet Earth · World Curricula"), d: L("لف الكوكب وابحث عن أي دولة وادخل منهجها!", "Spin Earth, search any country & open its curriculum"), fn: () => V.mods.school.openBasic()},
    {id: "culture", span: "wide", ico: "🗽", col: "#ff6b35", t: L("التعليم الثقافي (سياحة 3D)", "Cultural Tourism 3D"), d: L("اختار دولة واتمشى في معالمها بمنظور اللاعب مع مستر!", "Walk through world landmarks in 3D POV with a guide"), fn: () => V.openGlobe ? V.openGlobe({mode: "culture"}) : V.mods.culture?.open()},
    {id: "code", span: "", ico: "💻", col: "#22f5a0", t: L("التعليم البرمجي", "Programming"), d: L("مسارات ولغات · ملعب كود · سبورة", "Paths, languages & playground"), fn: () => V.mods.coding.open()},
    {id: "exams", span: "", ico: "📄", col: "#0ea5e9", t: L("النماذج الاسترشادية", "Model Exams"), d: L("امتحانات مجمّعة وجاهزة للطباعة بعلامة مائية", "Compact printable exams with watermark"), fn: () => V.mods.exams && V.mods.exams.open()},
    {id: "online", span: "b-wide", ico: "🏫", col: "#00f0ff", t: L("سنتر VOLTAGE (أونلاين)", "VOLTAGE Center Online"), d: L("ادخل من الباب، اتحرك، اقعد ع الديسك، ونافس صحابك!", "Walk in, sit at desks, talk & compete live!"), fn: () => V.openOnline && V.openOnline("servers")},
    {id: "globe_big", span: "", ico: "🌍", col: "#22c55e", t: L("كوكب الأرض 3D", "Planet Earth 3D"), d: L("استكشف الدول والأعلام والمناهج العالمية", "Explore countries, flags & world schools"), fn: () => V.openGlobe && V.openGlobe({mode: "school"})},
    {id: "arena", span: "", ico: "🏆", col: "#f59e0b", t: L("المسابقات والمتصدرين", "Quiz Arena"), d: L("تحديات أونلاين وسكور بورد مباشر", "Live competitions & leaderboard"), fn: () => V.openOnline && V.openOnline("quiz")},
    {id: "teach_apply", span: "", ico: "👨‍🏫", col: "#10b981", t: L("قدّم كمدرس", "Apply as Teacher"), d: L("سجّل صوتك وابعت تقديمك للأدمن", "Record voice demo & apply"), fn: () => V.openOnline && V.openOnline("teacher")},
    {id: "friends_chat", span: "", ico: "💬", col: "#8b5cf6", t: L("الأصدقاء والشات", "Friends & Chat"), d: L("ضيف صحابك وابعت رسائل وروحوا حصص سوا", "Add friends, DM & join classes"), fn: () => V.openOnline && V.openOnline("friends")},
    {id: "games", span: "", ico: "🎮", col: "#ff2e97", t: L("صالة الألعاب 3D", "3D Games Arcade"), d: L("3 ألعاب 3D POV + 6 ألعاب ذكية!", "3 POV Science Games + 6 smart games"), fn: () => V.mods.games && V.mods.games.open()},
    {id: "lab", span: "", ico: "🧠", col: "#a855f7", t: L("مختبر المذاكرة", "Study Lab"), d: L("خرائط ذهنية · فلاش كاردز · بومودورو", "Mind Maps · Cards · Focus"), fn: () => V.mods.lab && V.mods.lab.open()},
    {id: "calc", span: "", ico: "🧮", col: "#38bdf8", t: L("الآلة الحاسبة", "Calculator"), d: L("VOLTAGE HYBRID العلمية", "VOLTAGE HYBRID V3"), fn: () => V.mods.calc && V.mods.calc.open()},
    {id: "ai", span: "", ico: "🤖", col: "#ffd166", t: "Edu AI", d: L("اسأل أو صوّر أي مسألة", "Ask or scan any problem"), fn: () => V.mods.eduai.open()},
    {id: "azhar", span: "", ico: "📖", col: "#2dd4bf", t: L("التعليم الأزهري", "Azhari"), d: L("قرآن · شرعي · لغوي · علمي", "Full Azhari curriculum"), fn: () => V.mods.school.openAzhar()},
    {id: "islam", span: "", ico: "🕌", col: "#f59e0b", t: L("التعليم الديني", "Islamic Hub"), d: L("صلاة · قرآن · أذكار · قبلة", "Prayers · Quran · Azkar"), fn: () => V.mods.islamic.open()},
    {id: "free", span: "", ico: "🌍", col: "#818cf8", t: L("التعليم الحر", "Open Learning"), d: L("كورسات لغات ومهارات وشهادات", "Languages & open courses"), fn: () => V.mods.free.open()},
    {id: "space", span: "", ico: "🚀", col: "#fb7185", t: L("التعليم الفضائي", "Space Journey"), d: L("رحلة تفاعلية عبر الكواكب", "Interactive space voyage"), fn: () => V.mods.space.open()}
  ];

  page.innerHTML = `
    <div class="bento-hero" id="bhRank" style="--rk:${rk.cur.color};background-image:linear-gradient(135deg,rgba(10,16,38,.86),rgba(14,116,144,.62)),url(/static/art/voltage_home_banner.jpg);background-size:cover;background-position:center">
      <div class="bh-top">
        <div>
          <div class="kicker">VOLTAGE EDU AI · v2</div>
          <h1 class="bh-name">${name ? L(`أهلًا ${esc(name)}`, `Hey, ${esc(name)}`) : L("أهلًا بيك", "Welcome")}</h1>
          <div class="bh-date">${esc(greg)}${hijri ? " · " + esc(hijri) : ""}</div>
        </div>
        <button class="bh-rank-pill" id="bhOpenProg">
          <span class="bh-rico">${rk.cur.ico}</span>
          <div>
            <b>${V.lang === "en" ? rk.cur.en : rk.cur.ar}</b>
            <small>${V.num(rk.xp)} XP · 🔥 ${V.num(streak)}</small>
          </div>
        </button>
      </div>
      <div class="prog bh-prog"><i style="width:${rk.pct}%"></i></div>
      ${next ? `<div class="bh-prayer"><span>🕌 ${L("الصلاة القادمة", "Next Prayer")}</span><b dir="ltr">${esc(next)}</b></div>` : ""}
    </div>

    <div class="flags-marquee" aria-label="World flags">
      <div class="flags-track">
        ${((V.WORLD || []).slice(0, 14).concat((V.WORLD || []).slice(0, 14))).map(c =>
          `<button class="flag-chip" data-fc="${c.id}" title="${esc(c.ar)}"><span>${c.flag}</span><small>${esc(V.lang === "en" ? c.en : c.ar)}</small></button>`
        ).join("")}
      </div>
    </div>

    <div class="quick-strip">
      <button class="qs-pill" data-q="online" style="background:linear-gradient(135deg,#0284c7,#10b981);color:#fff;font-weight:800">🏫 ${L("السنتر أونلاين", "Online Center")}</button>
      <button class="qs-pill" data-q="globe">🌍 ${L("الكوكب", "Earth")}</button>
      <button class="qs-pill" data-q="culture">✈️ ${L("سياحة 3D", "Tour 3D")}</button>
      <button class="qs-pill" data-q="exams">📄 ${L("النماذج", "Exams")}</button>
      <button class="qs-pill" data-q="games">🎮 ${L("الألعاب", "Games")}</button>
      <button class="qs-pill" data-q="focus">⏱️ ${L("تركيز", "Focus")}</button>
      <button class="qs-pill" data-q="calc">🧮 ${L("الآلة", "Calc")}</button>
      <button class="qs-pill" data-q="theme">🎨 ${L("الثيم", "Theme")}</button>
      <button class="qs-pill" data-q="db">📊 ${L("القاعدة", "DB")}</button>
    </div>

    <div class="bento-grid">
      ${bento.map((it, i) => `
        <button class="b-card ${it.span}" data-bi="${i}" style="--bc:${it.col}">
          <div class="b-glow"></div>
          <div class="b-ico">${it.ico}</div>
          <div class="b-meta">
            <b>${esc(it.t)}</b>
            <small>${esc(it.d)}</small>
          </div>
          <span class="b-arrow">${V.ico("arrow", 18)}</span>
        </button>
      `).join("")}
    </div>
  `;

  $("#bhOpenProg", page).onclick = () => V.xp && V.xp.openProfile();
  $$("[data-q]", page).forEach(b => b.onclick = () => {
    const q = b.dataset.q;
    if (q === "online") V.openOnline && V.openOnline("servers");
    if (q === "globe") V.openGlobe && V.openGlobe({mode: "school"});
    else if (q === "culture") V.openGlobe && V.openGlobe({mode: "culture"});
    else if (q === "exams") V.mods.exams && V.mods.exams.open();
    else if (q === "games") V.enter(() => V.mods.games.open());
    else if (q === "focus") V.mods.lab.open("focus");
    else if (q === "calc") V.mods.calc.open();
    else if (q === "theme") V.theme.cycle();
    else if (q === "db") V.mods.admin.open();
  });
  $$("[data-fc]", page).forEach(b => b.onclick = () => {
    const cid = b.dataset.fc;
    const c = (V.WORLD || []).find(x => x.id === cid);
    if (c && V.mods.culture && V.mods.culture.open) V.mods.culture.open(c);
    else if (V.openGlobe) V.openGlobe({mode: "culture"});
  });
  $$("[data-bi]", page).forEach(b => b.onclick = () => V.enter(bento[+b.dataset.bi].fn));
  V.setTitle("");
};
V.home = () => { V.stack = []; V.cur = null; V.onBack = null; V.render(V.hub, {push: false}); };

/* ---------- boot ---------- */
async function boot() {
  V.updateBar();
  $("#backBtn").onclick = () => V.back(); $("#homeBtn").onclick = () => { if (V.onHome && V.onHome() === true) return; V.home(); };
  $("#settingsBtn").onclick = openSettings;
  if ($("#themeOrb")) $("#themeOrb").onclick = () => V.theme && V.theme.cycle();
  const vo = $("#voiceOrb");
  if (vo) {
<<<<<<< HEAD
    const syncVo = () => {
      vo.textContent = "⚡";
      vo.title = "صوت ElevenLabs Flash v2.5 فائق السرعة (Gemini احتياطي)";
      vo.classList.add("is-gem");
    };
    syncVo();
    vo.onclick = () => {
      V.toast && V.toast("⚡ ElevenLabs Flash v2.5 فائق السرعة (Gemini احتياطي · بدون Edge أو صوت الجهاز)", 2400);
=======
    const modes = ["gemini"];
    const meta = {
      egyptian: ["🇪🇬", "صوت مصري عامي (NAMAA / EGTTS)"],
      neural: ["🎙️", "صوت مصري سلس (edge-tts)"],
      fast:   ["⚡", "صوت فوري من الجهاز حسب الدولة"],
      gemini: ["✨", "صوت Gemini الذكي"]
    };
    const syncVo = () => {
      const m = "gemini";
      const [ico, lbl] = meta[m] || meta.neural;
      vo.textContent = ico;
      vo.title = lbl;
      vo.classList.toggle("is-gem", m === "gemini");
    };
    syncVo();
    vo.onclick = () => {
      const cur = "gemini";
      const nxt = modes[(modes.indexOf(cur) + 1) % modes.length];
      V.voice && V.voice.setMode ? V.voice.setMode(nxt) : V.store.set("v_voice_mode", nxt);
      syncVo();
      V.toast && V.toast("صوت Gemini TTS فقط — تحميل مسبق وإعادة محاولة تلقائية", 2200);
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
    };
  }
  $("#feedbackBtn").onclick = openFeedback;
  initLivingBg();
  addEventListener("keydown", e => { if (e.key === "Escape") V.back(); });
  try { const st = await V.api("/api/status"); V.vc = st.version_code || 0; V.ver = st.version || ""; } catch (e) {}
  try { V.cfg = await V.api("/api/config"); } catch (e) { V.cfg = {}; }
  /* Auto-OTA disabled on boot so local V2 Neon files are never overwritten by older GitHub OTA */
  await V.playIntro();
  await showDevCredit();
  if (!V.store.get("v_lang_set")) await askLanguage();
  await askNotifications(); await checkUpdates(); await V.api("/api/config").then(c => V.cfg = c).catch(() => {}); await checkFixed(); await tutorial(false);
  if (!V.store.get("v_profile_done")) await dataForm(true);
  V.home();
  try { V.mods.islamic.reschedule(); } catch (e) {}
}
/* Android hardware back: close dialogs, then navigate, then exit */
window.voltageHardwareBack = () => {
  const ov = $$(".ov");
  if (ov.length) { const x = $(".x", ov[ov.length - 1]); if (x) x.click(); return "handled"; }
  if ($("#intro")) return "handled";
  if (V.onBack || V.stack.length) { V.back(); return "handled"; }
  return "exit";
};

/* ---------- Living animated canvas background (#bgLife) ---------- */
function initLivingBg() {
  const cv = document.getElementById("bgLife");
  if (!cv || cv._running) return;
  cv._running = true;
  const ctx = cv.getContext("2d", { alpha: true });
  let w = 0, h = 0;
  const resize = () => {
    w = Math.max(240, Math.floor(window.innerWidth * 0.6));
    h = Math.max(240, Math.floor(window.innerHeight * 0.6));
    cv.width = w;
    cv.height = h;
  };
  resize();
  window.addEventListener("resize", resize, { passive: true });
  const orbs = Array.from({length: 10}, () => ({
    x: Math.random(), y: Math.random(),
    r: 1.5 + Math.random() * 2.2,
    vx: (Math.random() - 0.5) * 0.0014,
    vy: (Math.random() - 0.5) * 0.0014,
    col: ["#00f0ff", "#a855f7", "#38f59a", "#ff6b35", "#ffd166"][Math.floor(Math.random() * 5)]
  }));
  let last = 0;
  function draw(ts) {
    requestAnimationFrame(draw);
    if (document.hidden || ts - last < 95) return; // ~10fps ultra-lightweight ambient motion
    last = ts;
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < orbs.length; i++) {
      const o = orbs[i];
      o.x = (o.x + o.vx + 1) % 1;
      o.y = (o.y + o.vy + 1) % 1;
      ctx.fillStyle = o.col;
      ctx.globalAlpha = 0.42;
      ctx.beginPath();
      ctx.arc(o.x * w, o.y * h, o.r, 0, 6.283);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  requestAnimationFrame(draw);
}


function groqGuide() {
  const m = V.modal(`
    <div class="kicker">GROQ API KEY · مجاني وسريع</div>
    <h2>${L("إزاي تجيب مفتاح Groq في 30 ثانية؟", "How to get a free Groq key?")}</h2>
    <div class="prose" style="margin:10px 0 16px;line-height:1.9">
      <ol>
        <li>${L("اضغط على الزرار تحت وافتح <b>console.groq.com/keys</b>.", "Tap the button below to open <b>console.groq.com/keys</b>.")}</li>
        <li>${L("سجّل دخول بحساب Google بتاعك (مجاني من غير فيزا).", "Sign in with Google (free, no card needed).")}</li>
        <li>${L("اضغط <b>Create API Key</b> واكتب اسم مثلاً <code>VOLTAGE</code>.", "Tap <b>Create API Key</b> and name it <code>VOLTAGE</code>.")}</li>
        <li>${L("انسخ المفتاح اللي بيبدأ بـ <b><code>gsk_...</code></b> وحطه في خانة <b>مفتاح Groq</b> ودوس حفظ.", "Copy the <b><code>gsk_...</code></b> key, paste it into the Groq field, and Save.")}</li>
      </ol>
    </div>
    <div class="row" style="gap:8px;flex-wrap:wrap">
      <a class="btn" href="https://console.groq.com/keys" target="_blank" rel="noopener">🌐 ${L("افتح موقع Groq", "Open Groq Console")}</a>
      <button class="btn line" id="gqOk">${L("تمام", "Got it")}</button>
    </div>
  `);
  $("#gqOk", m.box).onclick = () => m.close();
}


/* ── Developer Credit Announcement right after Intro (v2) ── */
function showDevCredit() {
  return new Promise(res => {
    const m = V.modal(`
      <div style="text-align:center;padding:12px 6px">
        <div style="font-size:44px;margin-bottom:8px">⚡</div>
        <div class="kicker" style="letter-spacing:2px;color:#7ef9ff">VOLTAGE EDU AI · v2</div>
        <h2 style="margin:10px 0 8px;font-size:22px;line-height:1.5">تم تطوير هذا البرنامج بواسطة <span style="color:#38f59a">Malek</span></h2>
        <p style="font-size:14px;font-weight:800;color:#fbbf24;letter-spacing:0.6px;margin:8px 0 14px;direction:ltr">
          An official member in<br>DUBAI CHAMBER MAKE AN AI AGENT
        </p>
        <div style="font-size:20px;font-weight:900;color:#fff;margin:8px 0 20px">ادعولي! 🤲</div>
        <button class="btn block" id="devGoBtn">دخول إلى البرنامج ←</button>
      </div>
    `, { close: false, onClose: res });
    $("#devGoBtn", m.el).onclick = () => m.close();
  });
}

window.addEventListener("load", boot);
})();
