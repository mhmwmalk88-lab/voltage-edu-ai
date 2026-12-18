/* VOLTAGE EDU AI 4.0 — Protected Database & Admin Dashboard (Users + Feedback) */
(() => {
const {$, $$, L, esc} = V;

const KIND_AR = {idea: "اقتراح", problem: "مشكلة", love: "إعجاب", error: "خطأ تقني"};
const TYPE_AR = {student: "طالب", parent: "ولي أمر", other: "أخرى"};

async function admFetch(url, pw) {
  const res = await fetch(url, { headers: { "X-Admin-Password": pw } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Unauthorized");
  return data;
}

V.mods.admin = {
  open() {
    let adminPw = "";

    V.render(page => {
      V.setTitle(L("لوحة الأدمن", "Admin Panel"));

      function renderLock(errMsg = "") {
        page.innerHTML = `
          <div class="box" style="max-width:440px;margin:48px auto;text-align:center;padding:28px 22px;border:1px solid rgba(0,240,255,0.4);box-shadow:0 0 28px rgba(0,240,255,0.14)">
            <div style="font-size:48px;margin-bottom:8px">🔐</div>
            <div class="kicker">${L("منطقة محمية", "PROTECTED AREA")}</div>
            <h2 style="margin:6px 0 8px">${L("دخول الأدمن فقط", "Admin Access Only")}</h2>
            <p class="sub" style="margin:0 0 18px">${L("من فضلك اكتب باسورد الأدمن لعرض قاعدة البيانات والمستخدمين والتقييمات.", "Enter the admin password to access the database, users and feedback.")}</p>
            <input id="admPwIn" type="password" dir="ltr" autocomplete="off" placeholder="${L("باسورد الأدمن", "Admin password")}" style="width:100%;text-align:center;letter-spacing:2px;margin-bottom:12px">
            <div id="admPwErr" class="note" style="display:${errMsg ? "block" : "none"};color:#ff5b7f;border-color:rgba(255,91,127,0.5);margin-bottom:12px">${esc(errMsg)}</div>
            <div class="row mid" style="gap:10px">
              <button class="btn block" id="admPwGo">🔓 ${L("دخول", "Unlock")}</button>
              <button class="btn line" id="admPwCancel">${L("رجوع", "Back")}</button>
            </div>
          </div>
        `;
        const inp = $("#admPwIn", page);
        const err = $("#admPwErr", page);
        const btn = $("#admPwGo", page);
        setTimeout(() => inp && inp.focus(), 60);

        const tryLogin = async () => {
          const val = (inp.value || "").trim();
          if (!val) { err.style.display = "block"; err.textContent = L("اكتب الباسورد الأول", "Enter the password first"); return; }
          btn.disabled = true;
          try {
            const res = await fetch("/api/admin/auth", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ password: val })
            });
            const d = await res.json().catch(() => ({}));
            if (!res.ok || !d.ok) {
              btn.disabled = false;
              err.style.display = "block";
              err.textContent = L("باسورد الأدمن غير صحيح!", "Invalid admin password!");
              inp.value = "";
              inp.focus();
              return;
            }
            adminPw = val;
            renderDashboard();
          } catch (e) {
            btn.disabled = false;
            err.style.display = "block";
            err.textContent = L("تعذر الاتصال بالسيرفر، تأكد إن app.py شغال.", "Could not reach server.");
          }
        };

        btn.onclick = tryLogin;
        inp.onkeydown = e => { if (e.key === "Enter") tryLogin(); };
        $("#admPwCancel", page).onclick = () => V.back();
      }

      function renderDashboard() {
        let tab = "overview";
        let fbKind = "all";
        let userQ = "";
        const pwQ = encodeURIComponent(adminPw);

        page.innerHTML = `
          ${V.head(L("الإدارة وقاعدة البيانات", "ADMIN & DATABASE"), L("قاعدة البيانات", "Database"), L("شوف مين اللي سجّل اسمه، ومين اللي بعت «رأيك» والتقييمات.", "See who registered and every feedback/rating submitted."))}
          <div class="row" style="justify-content:space-between;align-items:center;margin:10px 0 14px;flex-wrap:wrap;gap:8px">
            <div class="chips" id="admTabs" style="margin:0">
              <button class="chip on" data-t="overview">${L("نظرة عامة", "Overview")}</button>
              <button class="chip" data-t="users">${L("المسجلين", "Registered Users")}</button>
              <button class="chip" data-t="feedback">${L("رأيك والتقييمات", "Feedback")}</button>
              <button class="chip" data-t="exams">📄 ${L("النماذج الاسترشادية", "Model Exams")}</button>
              <button class="chip" data-t="on_users">🌐 ${L("الأونلاين (حظر/تحذير)", "Online Users")}</button>
              <button class="chip" data-t="on_dms">💬 ${L("مراقبة الشاتات", "All Chats")}</button>
              <button class="chip" data-t="on_logs">🎙️ ${L("تسجيلات الحصص", "Class Logs")}</button>
              <button class="chip" data-t="on_tapps">👨‍🏫 ${L("طلبات المدرسين", "Teacher Apps")}</button>
            </div>
            <button class="btn line sm" id="admLockBtn">🔒 ${L("قفل اللوحة", "Lock")}</button>
          </div>
          <div id="admBody"><div class="spin"></div></div>
        `;

        $("#admLockBtn", page).onclick = () => { adminPw = ""; renderLock(); };

        const body = $("#admBody", page);
        $$("#admTabs .chip", page).forEach(b => b.onclick = () => {
          tab = b.dataset.t;
          $$("#admTabs .chip", page).forEach(x => x.classList.toggle("on", x === b));
          load();
        });

        const stars = n => n > 0 ? "★".repeat(n) + "☆".repeat(Math.max(0, 5 - n)) : "—";

        async function load() {
          body.innerHTML = `<div class="spin"></div>`;
          try {
            if (tab === "overview") {
              const d = await admFetch("/api/admin/overview", adminPw);
              const s = d.stats || {};
              body.innerHTML = `
                <div class="stat neon-stat">
                  <div><b>${V.num(s.users || 0)}</b><span>${L("مستخدم مسجّل", "Users")}</span></div>
                  <div><b>${V.num(s.feedback || 0)}</b><span>${L("آراء (رأيك)", "Feedback")}</span></div>
                  <div><b>${s.avg_rating ? V.num(s.avg_rating) + " ★" : "—"}</b><span>${L("متوسط التقييم", "Avg Rating")}</span></div>
                </div>
                <div class="stat">
                  <div><b>${V.num(s.lessons || 0)}</b><span>${L("حصص لايف", "Live Lessons")}</span></div>
                  <div><b>${V.num(s.attempts || 0)}</b><span>${L("امتحانات", "Exams")}</span></div>
                  <div><b>${V.num(s.errors || 0)}</b><span>${L("بلاغات أخطاء", "Error Logs")}</span></div>
                </div>
                <div class="box" style="margin-top:14px">
                  <div class="kicker">${L("الموديلات الذكية النشطة", "ACTIVE AI MODELS")}</div>
                  <div class="row" style="justify-content:space-between;margin-top:8px">
                    <span class="badge neon-badge">FLASH (سريع): ${esc(s.model_fast || "")}</span>
                    <span class="badge neon-badge-pro">PRO (ذكي ومعقد): ${esc(s.model_pro || "")}</span>
                  </div>
                </div>
                <div class="box" style="margin-top:14px">
                  <div class="row" style="justify-content:space-between;margin-bottom:8px">
                    <div class="kicker" style="margin:0">${L("أحدث المسجلين", "LATEST REGISTERED")}</div>
                    <a class="btn line sm" href="/api/admin/export/users.csv?pw=${pwQ}" target="_blank">${V.ico("download", 14)} CSV</a>
                  </div>
                  ${(d.recent_users || []).length ? (d.recent_users || []).map(u => `
                    <div class="db-row">
                      <div><b>${esc(u.student_name)}</b> <span class="small mut">· ${esc(TYPE_AR[u.student_type] || u.student_type)}</span><div class="small mut">${esc(u.governorate || "")} ${u.school_name ? "· " + esc(u.school_name) : ""}</div></div>
                      <span class="small mut" dir="ltr">${esc(String(u.updated_at || u.created_at || "").slice(0, 10))}</span>
                    </div>`).join("") : `<div class="note">${L("لسه مفيش مسجلين.", "No users yet.")}</div>`}
                </div>
                <div class="box" style="margin-top:14px">
                  <div class="row" style="justify-content:space-between;margin-bottom:8px">
                    <div class="kicker" style="margin:0">${L("أحدث آراء الطلاب (رأيك)", "LATEST FEEDBACK")}</div>
                    <a class="btn line sm" href="/api/admin/export/feedback.csv?pw=${pwQ}" target="_blank">${V.ico("download", 14)} CSV</a>
                  </div>
                  ${(d.recent_feedback || []).length ? (d.recent_feedback || []).map(f => `
                    <div class="db-row">
                      <div style="flex:1">
                        <b>${esc(f.student_name || L("مستخدم", "User"))}</b>
                        <span class="badge" style="margin-inline-start:6px">${esc(KIND_AR[f.kind] || f.kind)}</span>
                        <span class="star-gold" style="margin-inline-start:6px">${stars(f.rating)}</span>
                        <div class="small" style="margin-top:4px">${esc(f.message)}</div>
                      </div>
                    </div>`).join("") : `<div class="note">${L("لسه مفيش آراء.", "No feedback yet.")}</div>`}
                </div>
              `;
            } else if (tab === "users") {
              const d = await admFetch("/api/admin/users?q=" + encodeURIComponent(userQ), adminPw);
              const list = d.users || [];
              body.innerHTML = `
                <div class="row" style="margin-bottom:12px">
                  <input id="admUQ" value="${esc(userQ)}" placeholder="${L("ابحث بالاسم أو المحافظة أو المدرسة...", "Search name, city or school...")}" style="flex:1">
                  <button class="btn sm" id="admUSearch">${L("بحث", "Search")}</button>
                  <a class="btn line sm" href="/api/admin/export/users.csv?pw=${pwQ}" target="_blank">${V.ico("download", 14)} CSV</a>
                </div>
                <div class="small mut" style="margin-bottom:8px">${L("إجمالي النتائج", "Total")}: ${V.num(list.length)}</div>
                <div class="box">
                  ${list.length ? list.map((u, i) => `
                    <div class="db-row">
                      <div style="flex:1">
                        <b style="font-size:17px">${V.num(i + 1)}. ${esc(u.student_name)}</b>
                        <span class="badge" style="margin-inline-start:6px">${esc(TYPE_AR[u.student_type] || u.student_type)}</span>
                        <div class="small mut" style="margin-top:4px">
                          ${u.grade_id ? `${L("الصف", "Grade")}: ${esc(u.grade_id)} · ` : ""}
                          ${u.governorate ? `${esc(u.governorate)} · ` : ""}
                          ${u.school_name ? `${esc(u.school_name)}` : ""}
                        </div>
                        ${u.target ? `<div class="small" style="color:var(--neon-cyan);margin-top:3px">🎯 ${esc(u.target)}</div>` : ""}
                      </div>
                      <span class="small mut" dir="ltr">${esc(String(u.updated_at || u.created_at || "").slice(0, 16).replace("T", " "))}</span>
                    </div>`).join("") : `<div class="note">${L("مفيش نتائج.", "No matching users.")}</div>`}
                </div>
              `;
              const goS = () => { userQ = $("#admUQ", body).value.trim(); load(); };
              $("#admUSearch", body).onclick = goS;
              $("#admUQ", body).onkeydown = e => e.key === "Enter" && goS();
            } else if (tab === "exams") {
              const d = await V.api("/api/exams");
              const list = d.items || [];
              body.innerHTML = `
                <div class="box" style="margin-bottom:14px;border:1px solid rgba(56,189,248,0.45)">
                  <div class="kicker">📄 ${L("رفع نموذج استرشادي (PDF)", "UPLOAD MODEL EXAM PDF")}</div>
                  <p class="small mut" style="margin:4px 0 10px">${L("ارفع ملف PDF الأصلي — هينزل للطلاب زي ما هو بالظبط بدون أي تعديل!", "Upload the original PDF — students receive it verbatim without any changes!")}</p>
                  <div class="bento-grid" style="margin:0 0 10px">
                    <input id="exTitle" placeholder="${L("عنوان النموذج (مثال: مراجعة فيزياء تالتة ثانوي)", "Exam title")}">
                    <input id="exSubj" placeholder="${L("المادة (مثال: فيزياء)", "Subject")}">
                    <input id="exGrade" placeholder="${L("الصف (مثال: الثالث الثانوي)", "Grade")}">
                    <input id="exFile" type="file" accept="application/pdf,.pdf" style="padding:8px">
                  </div>
                  <button class="btn block" id="exUploadBtn">✨ ${L("رفع ونشر PDF الأصلي", "Upload & Publish Original PDF")}</button>
                  <div id="exUpMsg" class="note" style="display:none;margin-top:8px"></div>
                </div>
                <div class="small mut" style="margin-bottom:8px">${L("النماذج المنشورة", "Published Exams")}: ${V.num(list.length)}</div>
                <div class="bento-grid">
                  ${list.length ? list.map(ex => `
                    <div class="box" style="margin:0">
                      <b>📄 ${esc(ex.title)}</b>
                      <div class="small mut" style="margin:4px 0 10px">${esc([ex.subject, ex.grade].filter(Boolean).join(" · "))}</div>
                      <div class="row" style="gap:6px;flex-wrap:wrap">
                        <a class="btn line sm" href="/api/exams/${ex.id}/download" target="_blank">🖨️ PDF</a>
                        <button class="btn line sm" data-del-ex="${ex.id}" style="color:#ff5b7f;border-color:rgba(255,91,127,0.5)">🗑️</button>
                      </div>
                    </div>
                  `).join("") : `<div class="note" style="grid-column:1/-1">${L("لسه مفيش نماذج مرفوعة.", "No exams uploaded yet.")}</div>`}
                </div>
              `;
              $("#exUploadBtn", body).onclick = async () => {
                const fileInp = $("#exFile", body);
                const msgBox = $("#exUpMsg", body);
                const file = fileInp.files && fileInp.files[0];
                if (!file) { msgBox.style.display = "block"; msgBox.textContent = L("اختار ملف PDF الأول!", "Pick a PDF file first!"); return; }
                const btn = $("#exUploadBtn", body);
                btn.disabled = true;
                msgBox.style.display = "block";
                msgBox.textContent = L("جاري قراءة الـ PDF وتنظيم الأسئلة بالذكاء الاصطناعي...", "Extracting PDF & grouping questions with AI...");
                try {
                  const fd = new FormData();
                  fd.append("file", file);
                  fd.append("title", ($("#exTitle", body).value || "").trim());
                  fd.append("subject", ($("#exSubj", body).value || "").trim());
                  fd.append("grade", ($("#exGrade", body).value || "").trim());
                  const res = await fetch("/api/admin/exams/upload", {
                    method: "POST",
                    headers: { "X-Admin-Password": adminPw },
                    body: fd
                  });
                  const r = await res.json().catch(() => ({}));
                  if (!res.ok || !r.ok) throw new Error(r.error || "Upload failed");
                  msgBox.textContent = L("✔ تم النشر بنجاح وبعلامة VOLTAGE EDU AI!", "✔ Published with VOLTAGE EDU AI watermark!");
                  load();
                } catch (e) {
                  btn.disabled = false;
                  msgBox.textContent = "✖ " + (e.message || "Error");
                }
              };
              $$("[data-del-ex]", body).forEach(b => b.onclick = async () => {
                await fetch("/api/admin/exams/" + b.dataset.delEx, { method: "DELETE", headers: { "X-Admin-Password": adminPw } });
                load();
              });
            } else if (tab === "feedback") {
              const d = await admFetch("/api/admin/feedback?kind=" + encodeURIComponent(fbKind), adminPw);
              const list = d.items || [];
              body.innerHTML = `
                <div class="row" style="justify-content:space-between;margin-bottom:10px">
                  <div class="chips" id="fbKinds" style="margin:0">
                    ${[["all", L("الكل", "All")], ["idea", L("اقتراح", "Ideas")], ["love", L("إعجاب", "Love")], ["problem", L("مشكلة", "Problems")], ["error", L("أخطاء", "Errors")]].map(([k, lb]) => `<button class="chip ${fbKind === k ? "on" : ""}" data-k="${k}">${lb}</button>`).join("")}
                  </div>
                  <a class="btn line sm" href="/api/admin/export/feedback.csv?pw=${pwQ}" target="_blank">${V.ico("download", 14)} CSV</a>
                </div>
                <div class="small mut" style="margin-bottom:8px">${L("إجمالي", "Total")}: ${V.num(list.length)}</div>
                <div class="box">
                  ${list.length ? list.map(f => `
                    <div class="db-row">
                      <div style="flex:1">
                        <div class="row" style="gap:6px">
                          <b>${esc(f.student_name || L("مستخدم غير مسجّل", "Anonymous"))}</b>
                          <span class="badge">${esc(KIND_AR[f.kind] || f.kind)}</span>
                          <span class="star-gold">${stars(f.rating)}</span>
                        </div>
                        <p style="margin:6px 0 4px;line-height:1.6">${esc(f.message)}</p>
                        <div class="small mut" dir="ltr">
                          ${f.contact ? `📞 ${esc(f.contact)} · ` : ""}
                          ${f.grade_id ? `${esc(f.grade_id)} · ` : ""}
                          ${esc(String(f.created_at || "").slice(0, 16).replace("T", " "))}
                        </div>
                      </div>
                    </div>`).join("") : `<div class="note">${L("مفيش آراء في القسم ده.", "No items here.")}</div>`}
                </div>
              `;
              $$("#fbKinds .chip", body).forEach(b => b.onclick = () => { fbKind = b.dataset.k; load(); });
            } else if (tab === "on_users") {
              const r = await admFetch("/api/admin/online/users", adminPw);
              const list = r.users || [];
              body.innerHTML = list.length ? `<div style="display:grid;gap:8px">${list.map(u => `
                <div class="card" style="padding:12px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
                  <div>
                    <strong>${u.device === "pc" ? "💻" : "📱"} ${esc(u.username)} ${u.role === "admin" ? "🔨" : (u.role === "teacher" ? "👨‍🏫" : "")}</strong>
                    <div class="small mut">${esc(u.email)} • ${esc(u.provider)} • ${L("حصص", "Classes")}: ${u.classes_joined || 0} • XP: ${u.xp || 0} ${u.banned ? "• <b style='color:#ef4444'>BANNED</b>" : ""}</div>
                  </div>
                  <div style="display:flex;gap:6px">
                    <button class="btn line sm" data-warn="${u.id}">⚠️ WARN</button>
                    <button class="btn sm" style="background:${u.banned ? "#10b981" : "#ef4444"}" data-ban="${u.id}" data-bv="${u.banned ? 0 : 1}">${u.banned ? "UNBAN" : "BAN"}</button>
                  </div>
                </div>`).join("")}</div>` : `<div class="card mut" style="padding:16px;text-align:center">${L("لا يوجد مستخدمون مسجّلون أونلاين بعد.", "No online users yet.")}</div>`;
              $$("[data-warn]", body).forEach(b => b.onclick = async () => {
                const msg = prompt(L("اكتب رسالة التحذير (هتظهرله أول ما يفتح البرنامج):", "Warning message:"));
                if (!msg) return;
                await fetch(`/api/admin/online/users/${b.dataset.warn}/warn`, { method: "POST", headers: { "Content-Type": "application/json", "X-Admin-Password": adminPw }, body: JSON.stringify({ message: msg }) });
                alert(L("تم إرسال التحذير!", "Warning sent!"));
              });
              $$("[data-ban]", body).forEach(b => b.onclick = async () => {
                const ban = Number(b.dataset.bv) === 1;
                const reason = ban ? (prompt(L("سبب الحظر:", "Ban reason:")) || "مخالفة القواعد") : "";
                await fetch(`/api/admin/online/users/${b.dataset.ban}/ban`, { method: "POST", headers: { "Content-Type": "application/json", "X-Admin-Password": adminPw }, body: JSON.stringify({ ban, reason }) });
                load();
              });
            } else if (tab === "on_dms") {
              const r = await admFetch("/api/admin/online/dms", adminPw);
              const list = r.messages || [];
              body.innerHTML = list.length ? `<div style="display:grid;gap:6px">${list.map(m => `
                <div class="card" style="padding:10px">
                  <b>${esc(m.sender)} → ${esc(m.receiver)}</b> <small class="mut">(${esc(m.created_at)})</small>
                  <div style="margin-top:4px">${esc(m.body)}</div>
                </div>`).join("")}</div>` : `<div class="card mut" style="padding:16px;text-align:center">${L("لا توجد رسائل شات بعد.", "No DMs yet.")}</div>`;
            } else if (tab === "on_logs") {
              const r = await admFetch("/api/admin/online/class-logs", adminPw);
              const list = r.logs || [];
              body.innerHTML = list.length ? `<div style="display:grid;gap:6px">${list.map(l => `
                <div class="card" style="padding:10px">
                  <b>#${l.server_id} • ${esc(l.username)}</b> <small class="mut">[${esc(l.kind)}] ${esc(l.created_at)}</small>
                  <div style="margin-top:4px">${esc(l.body)}</div>
                  ${l.audio_file ? `<audio controls src="/api/online/audio/${encodeURIComponent(l.audio_file)}" style="width:100%;margin-top:6px"></audio>` : ""}
                </div>`).join("")}</div>` : `<div class="card mut" style="padding:16px;text-align:center">${L("لا توجد تسجيلات حصص بعد.", "No class logs yet.")}</div>`;
            } else if (tab === "on_tapps") {
              const r = await admFetch("/api/admin/online/teacher-apps", adminPw);
              const list = r.apps || [];
              body.innerHTML = list.length ? `<div style="display:grid;gap:10px">${list.map(a => `
                <div class="card" style="padding:12px;display:grid;gap:6px">
                  <div style="display:flex;justify-content:space-between;align-items:center">
                    <strong>👨‍🏫 ${esc(a.display_name)} (${esc(a.subject)})</strong>
                    <span style="color:#fbbf24;font-weight:800">${esc(a.status)}</span>
                  </div>
                  <div class="small mut">${esc(a.email)} • ${esc(a.created_at)}</div>
                  <div>${esc(a.bio)}</div>
                  ${a.audio_file ? `<audio controls src="/api/online/audio/${encodeURIComponent(a.audio_file)}" style="width:100%"></audio>` : ""}
                  <div style="display:flex;gap:6px;flex-wrap:wrap">
                    <button class="btn sm" style="background:#10b981" data-tdec="${a.id}" data-st="accepted">✅ ${L("قبول كمدرس", "Accept")}</button>
                    <button class="btn sm" style="background:#ef4444" data-tdec="${a.id}" data-st="rejected">❌ ${L("رفض", "Reject")}</button>
                    <button class="btn line sm" data-tmsg="${a.id}">💬 ${L("مراسلة المتقدم", "Chat")}</button>
                  </div>
                </div>`).join("")}</div>` : `<div class="card mut" style="padding:16px;text-align:center">${L("لا توجد طلبات مدرسين بعد.", "No teacher applications yet.")}</div>`;
              $$("[data-tdec]", body).forEach(b => b.onclick = async () => {
                await fetch(`/api/admin/online/teacher-apps/${b.dataset.tdec}/decide`, { method: "POST", headers: { "Content-Type": "application/json", "X-Admin-Password": adminPw }, body: JSON.stringify({ status: b.dataset.st }) });
                load();
              });
              $$("[data-tmsg]", body).forEach(b => b.onclick = async () => {
                const msg = prompt(L("اكتب رسالة للمتقدم:", "Message to applicant:"));
                if (!msg) return;
                await fetch(`/api/online/teacher-apps/${b.dataset.tmsg}/chat`, { method: "POST", headers: { "Content-Type": "application/json", "X-Admin-Password": adminPw }, body: JSON.stringify({ body: msg }) });
                alert(L("تم الإرسال!", "Sent!"));
              });
            }
          } catch (e) {
            body.innerHTML = `<div class="note">${esc(e.message || "Error loading database")}</div>`;
          }
        }

        load();
      }

      renderLock();
    });
  }
};
})();
