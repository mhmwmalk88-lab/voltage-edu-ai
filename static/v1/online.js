/* VOLTAGE EDU AI v2 — Online Hub (Auth, Avatar Builder, Servers, Competitions, Friends, DMs, Teacher Application) */
(function () {
  const V = window.V;
  const L = (a, b) => (V && V.lang === "en" ? b : a);
  const esc = s => String(s || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  try {
    const _qp = new URLSearchParams(location.search);
    const _dt = _qp.get("discord_token");
    const _du = _qp.get("discord_user");
    const _de = _qp.get("discord_error");
    if (_dt) {
      localStorage.setItem("v_online_token", _dt);
      if (_du) localStorage.setItem("v_online_username", _du);
      history.replaceState({}, "", location.pathname);
      setTimeout(() => { try { V.openOnline && V.openOnline("servers"); } catch (e) {} }, 450);
    } else if (_de) {
      history.replaceState({}, "", location.pathname);
      setTimeout(() => alert(L("فشل تسجيل الدخول عبر Discord (" + _de + "). تأكد من إعدادات DISCORD_CLIENT_ID و DISCORD_CLIENT_SECRET على Wispbyte.", "Discord login failed (" + _de + ").")), 500);
    }
  } catch (e) {}
  // Online mode always talks to this server, wherever the rest of the app is running from.
  V.ONLINE_SERVER = "http://78.154.103.30:13395";
  V.net = path => (location.origin === V.ONLINE_SERVER ? "" : V.ONLINE_SERVER) + path;

  V.onlineToken = localStorage.getItem("v_online_token") || "";
  V.onlineUser = null;

  async function apiO(url, opts = {}) {
    const headers = Object.assign({}, opts.headers || {});
    if (V.onlineToken) headers["X-Auth-Token"] = V.onlineToken;
    if (!(opts.body instanceof FormData) && opts.body && !headers["Content-Type"]) headers["Content-Type"] = "application/json";
    let r;
    try { r = await fetch(V.net(url), { ...opts, headers }); }
    catch (e) { throw Object.assign(new Error(L("مش قادر أوصل لسيرفر الأونلاين. اتأكد من النت وجرب تاني.", "Can't reach the online server.")), { offline: true }); }
    const data = await r.json().catch(() => ({ ok: false, error: "Server error" }));
    if (!r.ok) throw Object.assign(new Error(data.error || `HTTP ${r.status}`), { status: r.status });
    return data;
  }

  function showWarnings(warns) {
    if (!warns || !warns.length) return;
    const msg = warns.map(w => `• ${w.message}`).join("\n");
    alert(`⚠️ ${L("تنبيه من إدارة VOLTAGE EDU AI:", "Warning from VOLTAGE EDU AI Admin:")}\n\n${msg}`);
    apiO("/api/online/warnings/ack", { method: "POST" }).catch(() => {});
  }

  function avatarPreviewSvg(av = {}) {
    const skin = av.skin || "#e8b892";
    const outfit = av.outfitColor || "#0ea5e9";
    const hair = av.hairColor || "#1f1916";
    const isHijab = av.hair === "hijab";
    return `<svg viewBox="0 0 120 150" style="width:110px;height:135px;display:block;margin:0 auto">
      <ellipse cx="60" cy="138" rx="28" ry="8" fill="rgba(0,0,0,.35)"/>
      <rect x="42" y="96" width="14" height="38" rx="6" fill="#1e293b"/>
      <rect x="64" y="96" width="14" height="38" rx="6" fill="#1e293b"/>
      <rect x="34" y="58" width="52" height="46" rx="14" fill="${esc(outfit)}"/>
      <rect x="20" y="64" width="14" height="34" rx="7" fill="${esc(outfit)}"/>
      <rect x="86" y="64" width="14" height="34" rx="7" fill="${esc(outfit)}"/>
      <circle cx="27" cy="100" r="6" fill="${esc(skin)}"/>
      <circle cx="93" cy="100" r="6" fill="${esc(skin)}"/>
      <circle cx="60" cy="36" r="22" fill="${esc(skin)}"/>
      ${isHijab
        ? `<path d="M36 36 C36 14 84 14 84 36 L86 58 L74 58 L74 42 L46 42 L46 58 L34 58 Z" fill="${esc(outfit)}"/>`
        : `<path d="M38 30 C38 12 82 12 82 30 L82 22 L38 22 Z" fill="${esc(hair)}"/>`}
      <circle cx="52" cy="36" r="2.8" fill="#111827"/>
      <circle cx="68" cy="36" r="2.8" fill="#111827"/>
      ${av.glasses ? `<rect x="45" y="30" width="12" height="9" rx="2" fill="none" stroke="#0f172a" stroke-width="2"/><rect x="63" y="30" width="12" height="9" rx="2" fill="none" stroke="#0f172a" stroke-width="2"/><line x1="57" y1="34" x2="63" y2="34" stroke="#0f172a" stroke-width="2"/>` : ""}
      <path d="M52 46 Q60 53 68 46" fill="none" stroke="#7c2d12" stroke-width="2.4" stroke-linecap="round"/>
    </svg>`;
  }

  V.openOnline = async function (startTab = "servers") {
    const sc = document.querySelector("#screen") || document.body;
    const renderAuth = () => {
      sc.innerHTML = `<div class="von" style="max-width:560px;margin:14px auto;padding:18px">
        <div style="border-radius:20px;overflow:hidden;position:relative;margin-bottom:14px;box-shadow:0 12px 32px rgba(0,0,0,.45)">
          <img src="/static/art/voltage_center_hero.jpg" style="width:100%;height:170px;object-fit:cover;display:block">
          <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(15,23,42,.2),rgba(15,23,42,.9));display:flex;flex-direction:column;justify-content:flex-end;padding:14px">
            <h2 style="margin:0;color:#fff;font-size:22px">🏫 ${L("مود الأونلاين — سنتر VOLTAGE", "Online Mode — VOLTAGE Center")}</h2>
            <small style="color:#7ef9ff">${L("سجّل دخول أو ادخل التجربة المباشرة للسنتر الآن", "Sign in or jump straight into the demo center")}</small>
          </div>
        </div>
        <div class="card" style="display:grid;gap:10px;padding:16px">
          <button id="onDemo" class="btn" style="background:linear-gradient(135deg,#10b981,#059669);font-size:15px">🚪 ${L("ادخل سنتر VOLTAGE التجريبي فوراً", "Enter Demo VOLTAGE Center Now")}</button>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            <button id="onTabLog" class="btn line sm">${L("تسجيل دخول", "Login")}</button>
            <button id="onTabReg" class="btn line sm">${L("حساب جديد", "Register")}</button>
          </div>
          <div id="onAuthForm" style="display:grid;gap:9px">
            <input id="oaName" value="${esc(localStorage.getItem("v_online_username") || "")}" placeholder="${L("اسم المستخدم (Username)", "Username")}" style="border:1.5px solid rgba(0,240,255,.45);border-radius:12px;padding:11px 13px;background:rgba(8,14,32,.85);color:#fff">
            <input id="oaEmail" type="email" placeholder="${L("البريد الإلكتروني (Email)", "Email")}" style="border:1.5px solid rgba(56,189,248,.3);border-radius:12px;padding:11px 13px;background:rgba(8,14,32,.85);color:#fff">
            <input id="oaPass" type="password" placeholder="${L("كلمة السر (Password)", "Password")}" style="border:1.5px solid rgba(56,189,248,.3);border-radius:12px;padding:11px 13px;background:rgba(8,14,32,.85);color:#fff">
            <button id="oaSubmit" class="btn" style="padding:12px;font-size:15px;border-radius:14px">${L("دخول", "Sign In")}</button>
          </div>
          <div style="display:flex;align-items:center;gap:8px;margin:4px 0;color:#64748b;font-size:12px">
            <span style="flex:1;height:1px;background:rgba(255,255,255,.12)"></span>
            <span>${L("أو سجّل بحساب جاهز", "or continue with")}</span>
            <span style="flex:1;height:1px;background:rgba(255,255,255,.12)"></span>
          </div>
          <div style="display:grid;gap:9px">
            <button id="oaDiscord" type="button" style="width:100%;display:flex;align-items:center;justify-content:center;gap:12px;padding:13px 18px;border-radius:14px;border:1px solid #4752c4;background:linear-gradient(135deg,#5865F2,#4752c4);color:#ffffff;font-weight:900;font-size:15px;font-family:Cairo,sans-serif;cursor:pointer;box-shadow:0 6px 20px rgba(88,101,242,.45)">
              <svg width="24" height="24" viewBox="0 0 127.14 96.36" fill="#fff" aria-hidden="true"><path d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0,105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.7,77.7,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a75.57,75.57,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.19,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53s5-12.74,11.43-12.74S54,46,53.89,53,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.25,60,73.25,53s5-12.74,11.44-12.74S96.23,46,96.12,53,91.08,65.69,84.69,65.69Z"/></svg>
              <span>${L("تسجيل الدخول باستخدام Discord", "Sign in with Discord")}</span>
            </button>
          </div>
          <small id="oaMsg" class="mut" style="text-align:center"></small>
        </div>
      </div>`;

      let mode = "login";
      const setMode = m => {
        mode = m;
        sc.querySelector("#oaSubmit").textContent = m === "reg" ? L("إنشاء حساب", "Create Account") : L("دخول", "Sign In");
        sc.querySelector("#onTabLog").classList.toggle("line", m !== "login");
        sc.querySelector("#onTabReg").classList.toggle("line", m !== "reg");
      };
      setMode("login");
      sc.querySelector("#onTabLog").onclick = () => setMode("login");
      sc.querySelector("#onTabReg").onclick = () => setMode("reg");
      sc.querySelector("#onDemo").onclick = () => V.openCenter && V.openCenter();
      sc.querySelector("#oaDiscord").onclick = async () => {
        try {
          const cfg = await fetch(V.net("/api/online/oauth/config")).then(r => r.json());
          if (cfg && cfg.discord_enabled) {
            location.href = V.net("/api/online/oauth/discord/start");
          } else {
            alert(L("ضيف DISCORD_CLIENT_ID و DISCORD_CLIENT_SECRET في متغيرات البيئة على Wispbyte عشان يفتح تسجيل الدخول بديسكورد تلقائي.\nوالـ Redirect URI هو:\n" + (cfg.discord_redirect || "http://78.154.103.30:13395/api/online/oauth/discord/callback"), "Add DISCORD_CLIENT_ID & DISCORD_CLIENT_SECRET in Wispbyte env vars."));
          }
        } catch (e) {
          location.href = V.net("/api/online/oauth/discord/start");
        }
      };
      sc.querySelector("#oaSubmit").onclick = async () => {
        const email = sc.querySelector("#oaEmail").value.trim();
        const password = sc.querySelector("#oaPass").value;
        const username = sc.querySelector("#oaName").value.trim() || (email.includes("@") ? email.split("@")[0] : "");
        const msg = sc.querySelector("#oaMsg");
        try {
          const endpoint = mode === "reg" ? "/api/online/register" : "/api/online/login";
          const data = await apiO(endpoint, { method: "POST", body: JSON.stringify({ email, password, username, device: /android|iphone|ipad|mobile/i.test(navigator.userAgent) ? "phone" : "pc" }) });
          V.onlineToken = data.token;
          V.onlineUser = data.user;
          localStorage.setItem("v_online_token", data.token);
          if (data.user && data.user.username) localStorage.setItem("v_online_username", data.user.username);
          showWarnings(data.warnings);
          renderHub(startTab);
        } catch (e) { msg.textContent = "❌ " + e.message; }
      };
    };

    const renderHub = async (tab = "servers") => {
      const u = V.onlineUser;
      sc.innerHTML = `<div class="von" style="max-width:960px;margin:10px auto;padding:12px">
        <div style="display:grid;grid-template-columns:1fr auto;gap:10px;align-items:center;background:rgba(15,23,42,.82);border:1px solid rgba(56,189,248,.35);border-radius:16px;padding:12px;margin-bottom:12px">
          <div>
            <strong style="color:#7ef9ff;font-size:17px">${u.device === "pc" ? "💻" : "📱"} ${esc(u.username)} ${u.role === "admin" ? "🔨" : (u.role === "teacher" ? "👨‍🏫" : "")}</strong>
            <div style="font-size:12px;color:#cbd5e1">⚡ ${u.xp || 0} XP • 🏆 ${u.wins || 0} ${L("فوز", "wins")} • 🔥 ${u.streak || 0}</div>
          </div>
          <button id="ohOut" class="btn line sm">${L("خروج", "Logout")}</button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin-bottom:14px">
          <button class="btn ${tab === "servers" ? "" : "line"} sm" data-t="servers">🏫 ${L("السيرفرات", "Servers")}</button>
          <button class="btn ${tab === "avatar" ? "" : "line"} sm" data-t="avatar">🧑‍🎨 ${L("الأفاتار", "Avatar")}</button>
          <button class="btn ${tab === "quiz" ? "" : "line"} sm" data-t="quiz">🏆 ${L("المسابقات", "Quiz Arena")}</button>
          <button class="btn ${tab === "friends" ? "" : "line"} sm" data-t="friends">💬 ${L("الأصدقاء", "Friends")}</button>
          <button class="btn ${tab === "teacher" ? "" : "line"} sm" data-t="teacher">👨‍🏫 ${L("قدّم كمدرس", "Teach")}</button>
        </div>
        <div id="ohBody"></div>
      </div>`;
      sc.querySelector("#ohOut").onclick = () => { V.onlineToken = ""; V.onlineUser = null; localStorage.removeItem("v_online_token"); renderAuth(); };
      sc.querySelectorAll("[data-t]").forEach(b => b.onclick = () => renderHub(b.dataset.t));
      const body = sc.querySelector("#ohBody");

      if (tab === "servers") {
        const res = await apiO("/api/online/servers").catch(() => ({ servers: [] }));
        const srvs = res.servers || [];
        body.innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px">
          <div class="card" style="padding:14px;display:grid;gap:8px">
            <h3 style="margin:0;color:#7ef9ff">➕ ${L("إنشاء سيرفر / حصة", "Create Server / Class")}</h3>
            <input id="svName" placeholder="${L("اسم الحصة (مثال: مراجعة نحو)", "Class name")}">
            <select id="svTeacher">${((window.V && V.TEACHERS && V.TEACHERS.length) ? V.TEACHERS : [{ id: "karim", ar: "أستاذ كريم" }]).map(t => `<option value="${esc(t.id)}" data-tname="${esc(t.ar || t.en || t.id)}">👨‍🏫 ${esc(t.ar || t.en || t.id)}</option>`).join("")}</select>
            <select id="svSubj"><option>عربي</option><option>إنجليزي</option><option>رياضيات</option><option>علوم</option><option>دراسات</option><option>تكنولوجيا</option></select>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
              <select id="svVis"><option value="public">🌍 PUBLIC</option><option value="private">🔒 PRIVATE</option></select>
              <input id="svMax" type="number" min="2" max="100" value="20" placeholder="Max">
            </div>
            <button id="svCreate" class="btn">${L("إنشاء ودخول السنتر", "Create & Enter Center")}</button>
            <div style="display:flex;gap:6px;margin-top:4px">
              <input id="svCode" placeholder="${L("كود سيرفر خاص (VLT-...)", "Private code")}">
              <button id="svJoinCode" class="btn line sm">${L("دخول", "Join")}</button>
            </div>
          </div>
          <div style="display:grid;gap:10px;align-content:start">
            <div class="card" style="padding:12px;display:flex;justify-content:space-between;align-items:center;border-color:#10b981">
              <div><strong>🚪 ${L("تجربة سريعة بدون انتظار", "Quick Solo Demo")}</strong><div class="small mut">${L("ادخل سنتر VOLTAGE مباشرةً", "Walk right into VOLTAGE Center")}</div></div>
              <button id="svDemo" class="btn sm" style="background:#10b981">${L("دخول", "Enter")}</button>
            </div>
            ${srvs.map(s => `<div class="card" style="padding:12px;display:flex;justify-content:space-between;align-items:center;gap:8px">
              <div>
                <strong>${esc(s.name)}</strong>
                <div class="small mut">👨‍🏫 ${esc(s.teacher_name)} • ${esc(s.subject)} • ${L("الطلاب", "Students")}: <b>${s.active_count || 0}/${s.max_students}</b></div>
              </div>
              <button class="btn sm" data-join="${s.id}">${L("احضر", "Join")}</button>
            </div>`).join("") || `<div class="card mut" style="padding:16px;text-align:center">${L("لا توجد حصص عامة الآن — أنشئ أول حصة!", "No public classes yet — create the first one!")}</div>`}
          </div>
        </div>`;
        body.querySelector("#svDemo").onclick = () => V.openCenter && V.openCenter({ user: u });
        body.querySelector("#svCreate").onclick = async () => {
          try {
            const selT = body.querySelector("#svTeacher");
            const teacherId = selT.value;
            const teacherName = (selT.options[selT.selectedIndex] && selT.options[selT.selectedIndex].dataset.tname) || selT.value;
            const c = await apiO("/api/online/servers", {
              method: "POST",
              body: JSON.stringify({
                name: body.querySelector("#svName").value.trim() || `حصة ${u.username}`,
                teacher_id: teacherId,
                teacher_name: teacherName,
                subject: body.querySelector("#svSubj").value,
                visibility: body.querySelector("#svVis").value,
                max_students: Number(body.querySelector("#svMax").value) || 20,
              }),
            });
            const j = await apiO("/api/online/servers/join", { method: "POST", body: JSON.stringify({ server_id: c.server.id }) });
            V.openCenter({ server: Object.assign({}, j.server, { teacher_id: teacherId, teacher_name: teacherName }), user: u });
          } catch (e) { alert(e.message); }
        };
        body.querySelector("#svJoinCode").onclick = async () => {
          const code = body.querySelector("#svCode").value.trim();
          if (!code) return;
          try {
            const j = await apiO("/api/online/servers/join", { method: "POST", body: JSON.stringify({ code }) });
            V.openCenter({ server: j.server, user: u });
          } catch (e) { alert(e.message); }
        };
        body.querySelectorAll("[data-join]").forEach(b => b.onclick = async () => {
          try {
            const j = await apiO("/api/online/servers/join", { method: "POST", body: JSON.stringify({ server_id: Number(b.dataset.join) }) });
            V.openCenter({ server: j.server, user: u });
          } catch (e) { alert(e.message); }
        });
      }

      else if (tab === "avatar") {
        const av = Object.assign({ gender: "m", skin: "#e8b892", hair: "short", hairColor: "#1f1916", outfitColor: "#0ea5e9", glasses: false }, u.avatar || {});
        body.innerHTML = `<div class="card" style="padding:16px;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;align-items:center">
          <div id="avPrev" style="background:radial-gradient(circle,#1e293b,#0f172a);border-radius:16px;padding:18px;border:1px solid rgba(56,189,248,.35)">${avatarPreviewSvg(av)}</div>
          <div style="display:grid;gap:8px">
            <input id="avName" value="${esc(u.username)}" placeholder="${L("الاسم", "Name")}">
            <select id="avHair"><option value="short" ${av.hair === "short" ? "selected" : ""}>شعر قصير</option><option value="hijab" ${av.hair === "hijab" ? "selected" : ""}>حجاب</option></select>
            <div style="display:flex;gap:10px;align-items:center">
              <label>البشرة <input id="avSkin" type="color" value="${esc(av.skin)}"></label>
              <label>الملابس <input id="avOutfit" type="color" value="${esc(av.outfitColor)}"></label>
              <label><input id="avGlass" type="checkbox" ${av.glasses ? "checked" : ""}> نظارة</label>
            </div>
            <button id="avSave" class="btn">💾 ${L("حفظ الأفاتار", "Save Avatar")}</button>
          </div>
        </div>`;
        const upd = () => {
          av.hair = body.querySelector("#avHair").value;
          av.skin = body.querySelector("#avSkin").value;
          av.outfitColor = body.querySelector("#avOutfit").value;
          av.glasses = body.querySelector("#avGlass").checked;
          body.querySelector("#avPrev").innerHTML = avatarPreviewSvg(av);
        };
        ["#avHair", "#avSkin", "#avOutfit", "#avGlass"].forEach(s => body.querySelector(s).onchange = upd);
        body.querySelector("#avSave").onclick = async () => {
          const r = await apiO("/api/online/avatar", { method: "POST", body: JSON.stringify({ username: body.querySelector("#avName").value.trim(), avatar: av }) });
          V.onlineUser = r.user;
          if (V.toast) V.toast(L("تم حفظ الأفاتار! ✅", "Avatar saved!"));
        };
      }

      else if (tab === "quiz") {
        const lb = await apiO("/api/online/leaderboard").catch(() => ({ leaders: [] }));
        body.innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px">
          <div class="card" style="padding:0;overflow:hidden">
            <img src="/static/art/voltage_online_arena.jpg" style="width:100%;height:140px;object-fit:cover;display:block">
            <div style="padding:14px">
              <h3 style="margin:0 0 6px">🏆 ${L("مسابقة السرعة الأونلاين", "Live Speed Competition")}</h3>
              <p class="small mut">${L("جاوب بسرعة واكسب نقاط تتسجّل في السكور بورد لكل الطلاب!", "Answer fast and climb the global leaderboard!")}</p>
              <button id="qzStart" class="btn">${L("ابدأ تحدي جديد (+XP)", "Start Challenge (+XP)")}</button>
              <div id="qzBox" style="margin-top:10px"></div>
            </div>
          </div>
          <div class="card" style="padding:14px">
            <h3 style="margin:0 0 10px">📊 ${L("لوحة المتصدرين", "Leaderboard")}</h3>
            <div style="display:grid;gap:6px">
              ${(lb.leaders || []).map((l, i) => `<div style="display:flex;justify-content:space-between;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,.06)">
                <span><b>#${i + 1}</b> ${l.device === "pc" ? "💻" : "📱"} ${esc(l.username)} ${l.role === "admin" ? "🔨" : ""}</span>
                <strong style="color:#fbbf24">⚡ ${l.xp} XP</strong>
              </div>`).join("") || `<div class="mut">${L("لا يوجد متسابقون بعد.", "No players yet.")}</div>`}
            </div>
          </div>
        </div>`;
        const QS = [
          { q: "ما عاصمة مصر؟", opts: ["القاهرة", "الإسكندرية", "الأقصر"], a: 0 },
          { q: "كم يساوي 12 × 8؟", opts: ["86", "96", "108"], a: 1 },
          { q: "الرمز الكيميائي للماء هو؟", opts: ["CO2", "O2", "H2O"], a: 2 },
          { q: "أقرب كوكب للشمس؟", opts: ["عطارد", "الزهرة", "المريخ"], a: 0 },
        ];
        body.querySelector("#qzStart").onclick = () => {
          const item = QS[Math.floor(Math.random() * QS.length)];
          const qb = body.querySelector("#qzBox");
          qb.innerHTML = `<div style="font-weight:800;margin-bottom:8px">${item.q}</div><div style="display:grid;gap:6px">${item.opts.map((o, i) => `<button class="btn line sm" data-oa="${i}">${o}</button>`).join("")}</div>`;
          qb.querySelectorAll("[data-oa]").forEach(btn => btn.onclick = async () => {
            const ok = Number(btn.dataset.oa) === item.a;
            if (ok) {
              const r = await apiO("/api/online/score", { method: "POST", body: JSON.stringify({ points: 25, won: true }) });
              V.onlineUser = r.user;
              qb.innerHTML = `<b style="color:#4ade80">🎉 صح! كسبت +25 XP</b>`;
            } else {
              qb.innerHTML = `<b style="color:#f87171">❌ حاول تاني!</b>`;
            }
          });
        };
      }

      else if (tab === "friends") {
        const fr = await apiO("/api/online/friends").catch(() => ({ friends: [], incoming: [] }));
        const us = await apiO("/api/online/users/search").catch(() => ({ users: [] }));
        body.innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px">
          <div class="card" style="padding:14px;display:grid;gap:8px;align-content:start">
            <h3 style="margin:0">👥 ${L("أصدقائك", "Your Friends")}</h3>
            ${(fr.incoming || []).map(x => `<div style="display:flex;justify-content:space-between;background:rgba(251,191,36,.12);padding:8px;border-radius:10px"><span>${esc(x.username)}</span><button class="btn sm" data-acc="${x.rel_id}">${L("قبول", "Accept")}</button></div>`).join("")}
            ${(fr.friends || []).map(x => `<div style="display:flex;justify-content:space-between;background:rgba(255,255,255,.06);padding:8px;border-radius:10px"><span>${x.online ? "🟢" : "⚪"} ${esc(x.username)}</span><button class="btn line sm" data-dm="${x.id}" data-dn="${esc(x.username)}">💬 ${L("شات", "Chat")}</button></div>`).join("") || `<div class="small mut">${L("لسه مفيش أصدقاء — ابعت طلب صداقة من القائمة!", "No friends yet — add someone!")}</div>`}
            <hr style="border-color:rgba(255,255,255,.1)">
            <strong class="small">🔎 ${L("إضافة أصدقاء باليوزرنيم", "Add Friends by Username")}</strong>
            <div style="display:flex;gap:6px">
              <input id="frSearch" placeholder="${L("دوّر بـ username...", "Search username...")}" style="flex:1;border:1px solid rgba(0,240,255,.4);border-radius:10px;padding:7px 10px;background:rgba(8,14,32,.85);color:#fff">
              <button id="frSearchBtn" class="btn sm">${L("بحث", "Find")}</button>
            </div>
            <div id="frResults" style="display:grid;gap:4px">
              ${(us.users || []).slice(0, 8).map(x => `<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 8px;border-radius:8px;background:rgba(255,255,255,.04)"><span>${x.device === "pc" ? "💻" : "📱"} <b>${esc(x.username)}</b></span><button class="btn line sm" data-add="${x.id}">➕ ${L("إضافة", "Add")}</button></div>`).join("")}
            </div>
          </div>
          <div class="card" style="padding:14px;display:flex;flex-direction:column;gap:8px">
            <h3 id="dmTitle" style="margin:0">💬 ${L("اختر صديق للشات", "Pick a friend to chat")}</h3>
            <div id="dmMsgs" style="min-height:180px;max-height:260px;overflow-y:auto;display:grid;gap:6px;align-content:start"></div>
            <div style="display:flex;gap:6px"><input id="dmIn" placeholder="${L("اكتب رسالة...", "Type message...")}" style="flex:1"><button id="dmSend" class="btn sm">${L("إرسال", "Send")}</button></div>
          </div>
        </div>`;
        let activeDm = 0;
        const loadDm = async (uid, name) => {
          activeDm = uid;
          body.querySelector("#dmTitle").textContent = `💬 ${name}`;
          const r = await apiO(`/api/online/dm/${uid}`);
          body.querySelector("#dmMsgs").innerHTML = (r.messages || []).map(m => `<div style="padding:6px 10px;border-radius:10px;background:${m.sender_id === u.id ? "rgba(14,165,233,.28)" : "rgba(255,255,255,.08)"};justify-self:${m.sender_id === u.id ? "end" : "start"}"><b>${esc(m.sender_name)}:</b> ${esc(m.body)}</div>`).join("");
        };
        body.querySelectorAll("[data-dm]").forEach(b => b.onclick = () => loadDm(Number(b.dataset.dm), b.dataset.dn));
        const bindAdd = () => body.querySelectorAll("[data-add]").forEach(b => b.onclick = async () => {
          try {
            await apiO("/api/online/friends/add", { method: "POST", body: JSON.stringify({ user_id: Number(b.dataset.add) }) });
            b.textContent = "✅";
            b.disabled = true;
            V.toast && V.toast(L("تم إرسال طلب الصداقة!", "Friend request sent!"));
          } catch (e) { V.toast && V.toast("❌ " + e.message); }
        });
        bindAdd();
        const runFrSearch = async () => {
          const q = body.querySelector("#frSearch").value.trim();
          const box = body.querySelector("#frResults");
          const r = await apiO(`/api/online/users/search?q=${encodeURIComponent(q)}`).catch(() => ({ users: [] }));
          box.innerHTML = (r.users || []).slice(0, 12).map(x => `<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 8px;border-radius:8px;background:rgba(255,255,255,.04)"><span>${x.device === "pc" ? "💻" : "📱"} <b>${esc(x.username)}</b></span><button class="btn line sm" data-add="${x.id}">➕ ${L("إضافة", "Add")}</button></div>`).join("") || `<div class="small mut" style="padding:6px">${L("مفيش مستخدم بالاسم ده.", "No user found with that username.")}</div>`;
          bindAdd();
        };
        body.querySelector("#frSearchBtn").onclick = runFrSearch;
        body.querySelector("#frSearch").onkeydown = e => { if (e.key === "Enter") runFrSearch(); };
        body.querySelectorAll("[data-acc]").forEach(b => b.onclick = async () => { await apiO("/api/online/friends/accept", { method: "POST", body: JSON.stringify({ rel_id: Number(b.dataset.acc) }) }); renderHub("friends"); });
        body.querySelector("#dmSend").onclick = async () => {
          if (!activeDm) return;
          const val = body.querySelector("#dmIn").value.trim();
          if (!val) return;
          await apiO(`/api/online/dm/${activeDm}`, { method: "POST", body: JSON.stringify({ body: val }) });
          body.querySelector("#dmIn").value = "";
          loadDm(activeDm, body.querySelector("#dmTitle").textContent.replace("💬 ", ""));
        };
      }

      else if (tab === "teacher") {
        const mine = await apiO("/api/online/teacher-apps/mine").catch(() => ({ apps: [] }));
        body.innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:12px">
          <div class="card" style="padding:0;overflow:hidden">
            <img src="/static/art/voltage_teacher_apply.jpg" style="width:100%;height:145px;object-fit:cover;display:block">
            <div style="padding:14px;display:grid;gap:8px">
              <h3 style="margin:0">👨‍🏫 ${L("قدّم كمدرس في VOLTAGE", "Apply as Teacher")}</h3>
              <input id="taName" value="${esc(u.username)}" placeholder="${L("اسم المستر", "Teacher name")}">
              <select id="taSubj"><option>عربي</option><option>إنجليزي</option><option>رياضيات</option><option>علوم</option><option>فيزياء</option><option>كيمياء</option><option>دراسات</option></select>
              <textarea id="taBio" rows="3" placeholder="${L("اكتب نبذة عن خبرتك وطريقتك في الشرح...", "Your teaching bio & experience...")}"></textarea>
              <div style="display:flex;gap:8px;align-items:center">
                <button id="taRec" class="btn line sm">🎙️ ${L("سجّل صوتك وأنت بتشرح", "Record voice demo")}</button>
                <span id="taRecSt" class="small mut"></span>
              </div>
              <button id="taSub" class="btn">${L("إرسال التقديم للأدمن", "Submit Application")}</button>
            </div>
          </div>
          <div class="card" style="padding:14px;display:grid;gap:8px;align-content:start">
            <h3 style="margin:0">📋 ${L("طلباتك وشات الأدمن", "Your Applications")}</h3>
            ${(mine.apps || []).map(a => `<div style="padding:10px;border-radius:12px;background:rgba(255,255,255,.06)">
              <b>${esc(a.display_name)} (${esc(a.subject)})</b> — <span style="color:#fbbf24">${esc(a.status)}</span>
              <div style="margin-top:6px"><button class="btn line sm" data-tchat="${a.id}">💬 ${L("شات مع الأدمن", "Chat with Admin")}</button></div>
            </div>`).join("") || `<div class="small mut">${L("لسه مفيش طلبات.", "No applications yet.")}</div>`}
            <div id="taChatBox"></div>
          </div>
        </div>`;

        let audioBlob = null, recorder = null, chunks = [];
        body.querySelector("#taRec").onclick = async () => {
          const st = body.querySelector("#taRecSt");
          if (recorder && recorder.state === "recording") { recorder.stop(); return; }
          try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            recorder = new MediaRecorder(stream);
            chunks = [];
            recorder.ondataavailable = e => chunks.push(e.data);
            recorder.onstop = () => {
              audioBlob = new Blob(chunks, { type: "audio/webm" });
              st.textContent = "✅ " + L("تم تسجيل الصوت!", "Voice recorded!");
              body.querySelector("#taRec").textContent = "🎙️ " + L("إعادة التسجيل", "Re-record");
              stream.getTracks().forEach(t => t.stop());
            };
            recorder.start();
            st.textContent = "🔴 " + L("بيسجّل... اضغط تاني للإيقاف", "Recording... tap to stop");
          } catch (e) { st.textContent = "❌ " + L("اسمح بالمايك الأول", "Allow mic access first"); }
        };
        body.querySelector("#taSub").onclick = async () => {
          const fd = new FormData();
          fd.append("display_name", body.querySelector("#taName").value.trim());
          fd.append("subject", body.querySelector("#taSubj").value);
          fd.append("bio", body.querySelector("#taBio").value.trim());
          if (audioBlob) fd.append("audio", audioBlob, "teacher_demo.webm");
          try {
            await apiO("/api/online/teacher-apply", { method: "POST", body: fd });
            alert(L("تم إرسال تقديمك للأدمن بنجاح! 🎉", "Application submitted to Admin!"));
            renderHub("teacher");
          } catch (e) { alert(e.message); }
        };
        body.querySelectorAll("[data-tchat]").forEach(b => b.onclick = async () => {
          const aid = b.dataset.tchat;
          const r = await apiO(`/api/online/teacher-apps/${aid}/chat`);
          const box = body.querySelector("#taChatBox");
          box.innerHTML = `<div style="max-height:160px;overflow-y:auto;display:grid;gap:4px;margin:8px 0">${(r.messages || []).map(m => `<div style="background:rgba(255,255,255,.07);padding:5px 8px;border-radius:8px"><b>${esc(m.sender_name)}:</b> ${esc(m.body)}</div>`).join("")}</div>
            <div style="display:flex;gap:6px"><input id="tcIn" style="flex:1" placeholder="${L("رد على الأدمن...", "Reply to admin...")}"><button id="tcGo" class="btn sm">${L("إرسال", "Send")}</button></div>`;
          box.querySelector("#tcGo").onclick = async () => {
            const v = box.querySelector("#tcIn").value.trim(); if (!v) return;
            await apiO(`/api/online/teacher-apps/${aid}/chat`, { method: "POST", body: JSON.stringify({ body: v }) });
            b.click();
          };
        });
      }
    };

    try { await apiO("/api/online/servers"); }
    catch (e) {
      sc.innerHTML = `<div class="von" style="max-width:420px;margin:60px auto;padding:20px;text-align:center">
        <h2>${L("الأونلاين مش متاح دلوقتي", "Online mode is unavailable")}</h2>
        <p>${L("مود الأونلاين بيشتغل من السيرفر بس. اتأكد من النت أو إن السيرفر شغال.", "Online mode needs the server. Check your connection.")}</p>
        <button id="onRetry" class="btn">${L("جرب تاني", "Try again")}</button></div>`;
      sc.querySelector("#onRetry").onclick = () => V.openOnline(startTab);
      return;
    }
    if (V.onlineToken) {
      try {
        const me = await apiO("/api/online/me");
        V.onlineUser = me.user;
        showWarnings(me.warnings);
        return renderHub(startTab);
      } catch (e) {
        if (e.status === 401 || e.status === 403) { V.onlineToken = ""; localStorage.removeItem("v_online_token"); }
      }
    }
    renderAuth();
  };
})();
