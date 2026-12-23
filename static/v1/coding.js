/* VOLTAGE EDU AI 1.0 — programming education */
(() => {
const {$, $$, L, esc} = V;
const pad = i => String(i + 1).padStart(2, "0");
const nm = o => V.lang === "en" ? o.en : o.ar;
const trk = k => D.coding.tracks[k];
V.mods.coding = {open() { V.render(hub); }};

function hub(page) {
  const items = [
    [L("مسارات احترافية", "Career paths"), L("ويب، موبايل، بيانات وذكاء اصطناعي، ألعاب، أمن سيبراني.", "Web, mobile, data & AI, games, cybersecurity."), paths],
    [L("لغات البرمجة", "Languages"), L("كورس كامل لكل لغة بدروس عملية واختبارات إتقان وشهادة.", "A full course per language with hands-on lessons, mastery tests and a certificate."), languages],
    [L("ملعب الكود", "Code playground"), L("اكتب HTML و CSS و JavaScript وشوف النتيجة فورًا.", "Write HTML, CSS and JavaScript and see the result instantly."), playground],
    [L("المساعد البرمجي", "Coding assistant"), L("اسأل عن خطأ في كودك أو اطلب شرح مفهوم، أو صوّر الشاشة.", "Ask about a bug, a concept, or photograph your screen."), p => V.chatUI(p, {mode: "code", kicker: L("برمجة", "CODING"), title: L("المساعد البرمجي", "Coding assistant")})]
  ];
  page.innerHTML = V.head(L("التعليم البرمجي", "PROGRAMMING"), L("تعلّم البرمجة", "Learn to code"), L("من أول سطر كود لحد مشروعك الأول. كل كورس فيه دروس مفصلة وتمارين واختبار إتقان بنسبة ٨٠٪.", "From your first line to your first project. Every course has detailed lessons, exercises and an 80% mastery test.")) + `<div class="list">${items.map((it, i) => V.tile(pad(i), it[0], it[1], `data-i="${i}"`)).join("")}</div>`;
  $$(".tile", page).forEach(b => b.onclick = () => { const it = items[+b.dataset.i]; V.render(p => it[2](p)); });
}
function paths(page) {
  const ps = D.coding.paths;
  page.innerHTML = V.head(L("المسارات", "PATHS"), L("اختار مسارك", "Choose your path"), L("كل مسار مجموعة لغات ومهارات بترتيب منطقي.", "Each path is a set of languages and skills in a logical order.")) + `<div class="list">${ps.map((p, i) => V.tile(pad(i), nm(p), p.tracks.map(k => nm(trk(k))).join(" → "), `data-i="${i}"`)).join("")}</div>`;
  $$(".tile", page).forEach(b => b.onclick = () => V.render(pg => pathPage(pg, ps[+b.dataset.i])));
}
function pathPage(page, p) {
  page.innerHTML = V.head(L("مسار", "PATH"), nm(p), L("ابدأ بالترتيب.", "Go in order.")) + `<div class="list">${p.tracks.map((k, i) => V.tile(pad(i), nm(trk(k)), trk(k).d[V.lang === "en" ? 1 : 0], `data-k="${k}"`)).join("")}</div>`;
  $$(".tile", page).forEach(b => b.onclick = () => V.render(pg => levelPage(pg, b.dataset.k)));
}
function languages(page) {
  const ks = Object.keys(D.coding.tracks);
  page.innerHTML = V.head(L("اللغات", "LANGUAGES"), L("اختار اللغة", "Pick a language"), "") + `<div class="grid">${ks.map(k => `<button class="cell" data-k="${k}"><span class="big" style="font-size:26px">${esc((trk(k).en.match(/[A-Z+#]+/g) || [trk(k).en]).join("").slice(0, 3))}</span><span><span class="tt" style="display:block">${esc(nm(trk(k)))}</span><span class="ds" style="display:block">${esc(trk(k).d[V.lang === "en" ? 1 : 0])}</span></span></button>`).join("")}</div>`;
  $$(".cell", page).forEach(b => b.onclick = () => V.render(pg => levelPage(pg, b.dataset.k)));
}
function levelPage(page, k) {
  const t = trk(k); let level = "beginner";
  page.innerHTML = V.head(L("كورس", "COURSE"), nm(t), t.d[V.lang === "en" ? 1 : 0]) + `<div class="box" style="margin-top:18px"><div class="kicker">${L("مستواك", "YOUR LEVEL")}</div><div class="chips" id="lv">${D.coding.levels.map(l => `<button class="chip ${l[0] === level ? "on" : ""}" data-v="${l[0]}">${V.lang === "en" ? l[2] : l[1]}</button>`).join("")}</div><p class="small mut">${L("ابدأ من مبتدئ لو أول مرة. الكورس بيتصمم حسب المستوى.", "Start with Beginner if you're new. The course is designed for the level.")}</p><button class="btn block" id="go" style="margin-top:12px">${L("ابدأ الكورس", "Start the course")}</button></div>`;
  $$("#lv .chip", page).forEach(b => b.onclick = () => { level = b.dataset.v; $$("#lv .chip", page).forEach(x => x.classList.toggle("on", x === b)); });
  $("#go", page).onclick = () => { const lv = D.coding.levels.find(l => l[0] === level); V.course.open({track: "coding", topic: `${t.en} (${lv[2]})`, title: `${nm(t)} — ${V.lang === "en" ? lv[2] : lv[1]}`, lang: V.lang, level, codeLang: t.lang, run: !!t.run, kicker: L("كورس برمجة", "CODING COURSE")}); };
}
function playground(page) {
  const saved = V.store.get("v_play", {html: "<h1>Hello VOLTAGE</h1>\n<p id=\"p\">Click the button</p>\n<button onclick=\"hi()\">Click me</button>", css: "body{font-family:sans-serif;padding:16px}\nh1{color:#111}\nbutton{padding:10px 18px;font-size:16px}", js: "function hi(){\n  document.getElementById('p').textContent = 'You clicked at ' + new Date().toLocaleTimeString();\n  console.log('clicked');\n}"});
  let tab = "html";
  page.innerHTML = V.head(L("ملعب", "PLAYGROUND"), L("ملعب الكود", "Code playground"), L("بيشتغل جوه التطبيق بشكل معزول وآمن.", "Runs inside the app in a safe sandbox.")) + `<div class="chips" id="pt" style="margin-top:16px">${["html", "css", "js"].map(x => `<button class="chip ${x === tab ? "on" : ""}" data-t="${x}">${x.toUpperCase()}</button>`).join("")}</div><textarea id="pc" class="code" spellcheck="false" style="min-height:220px"></textarea><div class="row" style="margin:12px 0"><button class="btn" id="pr">${V.ico("play")} ${L("شغّل", "Run")}</button><button class="btn line" id="pa">${V.ico("sparkle")} ${L("اسأل المساعد عن الكود", "Ask the assistant")}</button></div><div id="po"></div>`;
  const ta = $("#pc", page); ta.value = saved[tab]; ta.oninput = () => { saved[tab] = ta.value; V.store.set("v_play", saved); };
  $$("#pt .chip", page).forEach(b => b.onclick = () => { tab = b.dataset.t; $$("#pt .chip", page).forEach(x => x.classList.toggle("on", x === b)); ta.value = saved[tab]; });
  $("#pr", page).onclick = () => { const doc = `<!doctype html><html><head><meta charset="utf-8"><style>${saved.css}</style></head><body>${saved.html}<pre id="__c" style="background:#111;color:#0f0;padding:8px;margin:12px 0 0;font-size:12px;white-space:pre-wrap"></pre><script>const __c=document.getElementById('__c');const __w=(...a)=>{__c.textContent+=a.map(x=>typeof x==='object'?JSON.stringify(x):String(x)).join(' ')+'\\n'};console.log=__w;console.error=(...a)=>__w('Error:',...a);window.onerror=m=>{__w('Error: '+m)};<\/script><script>${saved.js.replace(/<\/script>/gi, "<\\/script>")}<\/script></body></html>`; $("#po", page).innerHTML = `<iframe class="iframe-box" sandbox="allow-scripts" style="height:320px" srcdoc="${esc(doc)}" title="result"></iframe>`; };
  $("#pa", page).onclick = () => V.render(p => V.chatUI(p, {mode: "code", kicker: L("برمجة", "CODING"), title: L("راجع كودي", "Review my code"), first: `${L("راجع الكود ده واشرح أي أخطاء وطرق التحسين:", "Review this code, explain any bugs and improvements:")}\n\nHTML:\n${saved.html}\n\nCSS:\n${saved.css}\n\nJS:\n${saved.js}`}));
}
})();
