/* VOLTAGE EDU AI 1.0 — core */
(() => {
const V = window.V = {};
V.A = window.VoltageAndroid || null;
V.mods = {};
V.$ = (s, r = document) => r.querySelector(s);
V.$$ = (s, r = document) => [...r.querySelectorAll(s)];
V.sleep = ms => new Promise(r => setTimeout(r, ms));
V.pick = a => a[Math.floor(Math.random() * a.length)];
V.esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
V.store = {get: (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }, del: k => { try { localStorage.removeItem(k); } catch (e) {} }};
V.fmtT = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/* ---- language ---- */
V.lang = V.store.get("v_lang", "ar");
V.L = (ar, en) => (V.lang === "en" ? en : ar);
V.setLang = l => { V.lang = l === "en" ? "en" : "ar"; V.store.set("v_lang", V.lang); document.documentElement.lang = V.lang; document.documentElement.dir = V.lang === "en" ? "ltr" : "rtl"; V.updateBar && V.updateBar(); };
document.documentElement.lang = V.lang; document.documentElement.dir = V.lang === "en" ? "ltr" : "rtl";
V.num = n => V.lang === "en" ? String(n) : String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);

/* ---- icons (24px, stroke) ---- */
const P = {
  back: "M20 12H4m6-6-6 6 6 6", home: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10", settings: "M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M16 4v4M8 10v4M18 16v4",
  chat: "M4 5h16v11H9l-5 4zM8 9h8M8 12h5", book: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M9 7h6", mosque: "M12 2c0 2-2 3-2 5h4c0-2-2-3-2-5zM5 21V12a7 7 0 0 1 14 0v9M3 21h18M10 21v-4a2 2 0 0 1 4 0v4",
  code: "M8 7l-5 5 5 5M16 7l5 5-5 5M14 5l-4 14", globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18", bot: "M5 8h14v10H5zM12 4v4M9 13h.01M15 13h.01M3 12v3M21 12v3M9 17h6",
  rocket: "M12 2c4 2 6 6 6 10l-3 3H9l-3-3c0-4 2-8 6-10zM9 15l-2 5 4-2M15 15l2 5-4-2M12 9h.01", play: "M7 4l13 8-13 8z", pause: "M7 4h4v16H7zM13 4h4v16h-4z",
  camera: "M4 8h4l2-3h4l2 3h4v11H4zM12 11a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z", image: "M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4M9 9h.01", send: "M3 12l18-9-6 18-3-8z", check: "M4 12l5 5L20 6", x: "M5 5l14 14M19 5L5 19",
  plus: "M12 5v14M5 12h14", minus: "M5 12h14", info: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7.5h.01", clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2", pin: "M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12zM12 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  bell: "M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4", download: "M12 4v12m-5-5 5 5 5-5M5 20h14", share: "M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4",
  star: "M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 17l-5.6 3 1.3-6.2L3 9.5l6.3-.7z", lock: "M6 11h12v10H6zM8 11V8a4 4 0 0 1 8 0v3", unlock: "M6 11h12v10H6zM8 11V8a4 4 0 0 1 7-2.6", trophy: "M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 21h8M10 18h4",
  cert: "M4 4h16v12H4zM8 9h8M8 12h5M14 16l2 5 2-5", compass: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z", sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5",
  moon: "M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z", refresh: "M20 7v5h-5M4 17v-5h5M5.6 9A8 8 0 0 1 19 8M18.4 15A8 8 0 0 1 5 16", trash: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13", copy: "M8 8h12v12H8zM16 8V4H4v12h4", link: "M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1",
  volume: "M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11", user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0", expand: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5", arrow: "M5 12h14m-6-6 6 6-6 6",
  heart: "M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z", beads: "M12 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6 9a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM18 9a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM8 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM16 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4", graduate: "M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5", flask: "M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3", mic: "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4",
  file: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6", sparkle: "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"
};
V.ico = (n, size) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter" ${size ? `width="${size}" height="${size}"` : ""}><path d="${P[n] || P.info}"/></svg>`;

/* ---- ui primitives ---- */
V.toast = (t, ms = 2600) => { const d = document.createElement("div"); d.className = "toast"; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), ms); };
V.modal = (html, opts = {}) => {
  const ov = document.createElement("div"); ov.className = "ov";
  ov.innerHTML = `<div class="md">${opts.close === false ? "" : `<button class="x" aria-label="close">${V.ico("x")}</button>`}${html}</div>`;
  document.body.appendChild(ov);
  const api = {el: ov, box: V.$(".md", ov), close: () => { ov.remove(); opts.onClose && opts.onClose(); }};
  const x = V.$(".x", ov); if (x) x.onclick = api.close;
  return api;
};
V.copyText = async t => { try { await navigator.clipboard.writeText(t); V.toast(V.L("اتنسخ", "Copied")); } catch (e) { V.toast(V.L("انسخه بإيدك", "Copy it manually")); } };
V.openLink = url => { try { if (V.A && V.A.openExternal) V.A.openExternal(url); else window.open(url, "_blank"); } catch (e) { window.open(url, "_blank"); } };
V.notify = (title, msg) => { try { if (V.A && V.A.showNotification) V.A.showNotification(title, msg); else if ("Notification" in window && Notification.permission === "granted") new Notification(title, {body: msg}); } catch (e) {} };
V.tile = (num, title, desc, extra = "") => `<button class="tile" ${extra}><span class="num">${num}</span><span><span class="tt">${V.esc(title)}</span>${desc ? `<span class="ds" style="display:block">${V.esc(desc)}</span>` : ""}</span><span class="ar">${V.ico("arrow")}</span></button>`;
V.head = (kicker, title, sub) => `<div class="kicker">${V.esc(kicker || "")}</div><h1>${V.esc(title)}</h1>${sub ? `<p class="sub">${V.esc(sub)}</p>` : ""}`;
V.md = txt => {  // tiny markdown: code blocks, inline code, bold, lists, line breaks
  let t = V.esc(txt || "");
  t = t.replace(/```(\w*)\n?([\s\S]*?)```/g, (m, l, c) => `<pre><code>${c.replace(/\n$/, "")}</code></pre>`);
  t = t.replace(/`([^`\n]+)`/g, "<code>$1</code>").replace(/\*\*([^*\n]+)\*\*/g, "<b>$1</b>");
  t = t.replace(/(^|\n)([-*•]) (.+)/g, "$1• $3");
  return t;
};

/* ---- API with stable error codes ---- */
V.api = async (url, body) => {
  let r;
  const ctx = V.ctxFields();
  const payload = body ? {...ctx, ...body} : null;
  try { r = await fetch(url, payload ? {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(payload)} : {}); }
  catch (e) { const er = new Error(V.L("مفيش اتصال بالإنترنت", "No internet connection")); er.code = "NETWORK"; er.retryable = true; throw er; }
  let d = {}; try { d = await r.json(); } catch (e) {}
  if (!r.ok) { const er = new Error(d.user_message || d.error || "Error"); er.data = d; er.status = r.status; er.code = d.error_code || (r.status >= 500 ? "SERVER_ERROR" : "BAD_REQUEST"); er.retryable = !!d.retryable; throw er; }
  return d;
};
V.ctx = {country: "", curriculum: "", grade_label: ""};
V.ctxFields = () => ({ui_lang: V.lang, country: V.ctx.country, curriculum: V.ctx.curriculum, grade_label: V.ctx.grade_label});
V.ERR_BUSY = () => V.L("المستر عنده شغل كتير دلوقتي، بنحاول نرن عليه تاني", "The teacher is very busy right now — we are calling again");
V.ERR_TIRED = () => V.L("المستر تعبان دلوقتي. بلّغنا المطوّر وهنبلغك أول ما يخف.", "The teacher is unwell right now. The developer has been notified and you'll get a message when it's fixed.");
V.retryCall = async (url, body, ui = {}) => {
  let attempt = 0, soft = 0;
  for (;;) {
    attempt++; ui.onTry && ui.onTry(attempt);
    try { return await V.api(url, body); }
    catch (e) {
      if (ui.cancelled && ui.cancelled()) throw e;
      if (e.code === "AI_BUSY" || e.code === "NETWORK" || e.retryable) { ui.onBusy && ui.onBusy(e.code, attempt); await V.sleep(Math.min(20000, 3000 + attempt * 2500)); continue; }
      if ((e.code === "AI_BAD" || e.code === "LESSON_ERROR") && soft < 2) { soft++; ui.onBusy && ui.onBusy("AI_BAD", attempt); await V.sleep(3000); continue; }
      throw e;
    }
  }
};
V.vc = 0; V.ver = "";
V.recordIncident = (code, where) => {
  const a = V.store.get("v_incidents", []); a.push({code, where, vc: V.vc, t: Date.now()}); V.store.set("v_incidents", a.slice(-5));
  try { if (V.A && V.A.setIncidentPending) V.A.setIncidentPending(V.vc); } catch (e) {}
  V.api("/api/feedback", {kind: "error", code, message: `${where} — ${code} — v${V.ver}`}).catch(() => {});
};
V.failText = (e, where) => {
  if (e.code === "AI_SETUP") return V.L("المستر مش قادر يتصل. راجع مفتاح Gemini من الإعدادات.", "Can't reach the AI. Check your Gemini key in Settings.");
  if (e.code === "BAD_REQUEST") return e.message;
  V.recordIncident(e.code || "SERVER_ERROR", where || "app"); return V.ERR_TIRED();
};
V.busyBox = id => `<div class="note" id="${id}" style="display:none"></div>`;

/* ---- router ---- */
V.stack = []; V.cur = null;
V.render = (fn, opts = {}) => {
  const sc = V.$("#screen");
  if (opts.push !== false && V.cur) V.stack.push(V.cur);
  V.cur = fn; sc.innerHTML = ""; const page = document.createElement("div"); page.className = "page fade"; sc.appendChild(page); sc.scrollTop = 0;
  const _top = V.$("#top"), _bar = V.$("#bar"); if (_top) _top.classList.remove("hide"); if (_bar) _bar.classList.remove("hide");
  V.$("#topTitle").textContent = "";
  fn(page); return page;
};
V.back = () => {
  if (V.onBack && V.onBack() === true) return;
  const f = V.stack.pop(); if (f) V.render(f, {push: false}); else V.toast(V.L("إنت في الشاشة الرئيسية", "You are at the start"));
};
V.setTitle = t => { V.$("#topTitle").textContent = t || ""; };
V.updateBar = () => {
  const b = (id, ico, ar, en) => {
    const el = V.$(id);
    if (el) {
      el.innerHTML = V.ico(ico);
      el.title = V.L(ar, en);
      el.setAttribute("aria-label", V.L(ar, en));
    }
  };
  b("#backBtn", "back", "رجوع", "BACK");
  b("#homeBtn", "home", "الرئيسية", "HOME");
  b("#settingsBtn", "settings", "الضبط", "SETTINGS");
  b("#feedbackBtn", "chat", "رأيك", "FEEDBACK");
  const sk = V.$("#introSkip"); if (sk) sk.textContent = V.L("تخطي", "SKIP");
};
V.gate = V.modal;

/* ---- shared quiz runner (used by exams, mastery tests, mini quizzes) ---- */
V.runQuiz = (host, questions, opts = {}) => new Promise(resolve => {
  let i = 0; const ans = []; const n = questions.length; const instant = !!opts.instant;
  const draw = () => {
    const q = questions[i];
    host.innerHTML = `<div class="prog"><i style="width:${(i / n) * 100}%"></i></div><div class="row" style="justify-content:space-between"><span class="badge">${V.num(i + 1)} / ${V.num(n)}</span>${opts.timerHtml || ""}</div><div class="q"><h3>${V.esc(q.question)}</h3><div id="qo">${q.options.map((o, k) => `<button class="opt ${ans[i] === k ? "sel" : ""}" data-k="${k}">${V.esc(o)}</button>`).join("")}</div><div id="qf"></div></div><div class="row" style="margin-top:16px"><button class="btn line" id="qp" ${i === 0 || instant ? "disabled" : ""}>${V.L("السابق", "Previous")}</button><button class="btn" id="qn" ${instant ? "disabled" : ""}>${i === n - 1 ? V.L("تسليم", "Submit") : V.L("التالي", "Next")}</button></div>`;
    V.$$(".opt", host).forEach(b => b.onclick = () => {
      const k = +b.dataset.k;
      if (instant) { if (ans[i] != null) return; ans[i] = k; V.$$(".opt", host).forEach((x, j) => { if (j === q.correct_index) x.classList.add("ok"); else if (x === b) x.classList.add("no"); x.disabled = true; }); const f = V.$("#qf", host); f.innerHTML = `<div class="note">${V.esc(q.explanation || "")}</div>`; V.$("#qn", host).disabled = false; }
      else { ans[i] = k; V.$$(".opt", host).forEach(x => x.classList.toggle("sel", x === b)); }
    });
    V.$("#qp", host).onclick = () => { i--; draw(); };
    V.$("#qn", host).onclick = () => { if (i === n - 1) { if (!instant && ans.filter(x => x != null).length < n && !confirm(V.L("فيه أسئلة ما جاوبتهاش، تسلّم؟", "Some questions are unanswered. Submit anyway?"))) return; resolve(ans); } else { i++; draw(); } };
  };
  draw();
});
V.scoreOf = (questions, ans) => { let s = 0; questions.forEach((q, i) => { if (ans[i] === q.correct_index) s++; }); return s; };
V.reviewHtml = (questions, ans) => questions.map((q, i) => `<div class="q"><span class="badge ${ans[i] === q.correct_index ? "fill" : ""}">${ans[i] === q.correct_index ? V.L("صح", "CORRECT") : V.L("غلط", "WRONG")}</span><h3 style="margin-top:10px">${V.esc(q.question)}</h3>${q.options.map((o, k) => `<div class="opt ${k === q.correct_index ? "ok" : k === ans[i] ? "no" : ""}">${V.esc(o)}</div>`).join("")}<div class="note">${V.esc(q.explanation || "")}</div></div>`).join("");
/* ---- mixed-language content: let each text block choose its own direction ---- */
(() => {
  const SEL = ".prose p,.prose li,.prose pre,.q h3,.opt,.msg,.note,.box h2,.box h3,.tt,.ds,.sub";
  const apply = n => { if (n.nodeType !== 1) return; if (n.matches && n.matches(SEL)) n.setAttribute("dir", "auto"); n.querySelectorAll && n.querySelectorAll(SEL).forEach(e => e.setAttribute("dir", "auto")); };
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(apply))).observe(document.documentElement, {childList: true, subtree: true});
})();
V.updateBar();
})();
