/* VOLTAGE EDU AI 3.0 — Interactive Educational Games Arcade (6 Games + Combo + XP + High Scores) */
(() => {
const {$, $$, L, esc, sleep, pick} = V;

const GAMES = () => [
  {id: "math", ico: "⚡", t: L("سباق المعادلات", "Speed Math"), d: L("حل أكبر عدد مسائل في 60 ثانية مع كومبو!", "Solve as many equations in 60s with combo streaks!"), col: "#00f0ff", fn: speedMath},
  {id: "tf", ico: "🎯", t: L("صح ولا غلط السريع", "Rapid True / False"), d: L("أسئلة سريعة في العلوم، التاريخ، العربي والتكنولوجيا.", "Fast facts across science, history, language & tech."), col: "#ff2e97", fn: trueFalse},
  {id: "bug", ico: "🐛", t: L("صلّح الكود المكسور", "Bug Hunter"), d: L("اكتشف الغلطة في كود Python و JS و HTML!", "Spot and fix bugs in Python, JS & HTML snippets!"), col: "#22f5a0", fn: bugHunter},
  {id: "match", ico: "🧩", t: L("توصيل المفاهيم", "Concept Match"), d: L("اقلب الكروت ووصّل كل مفهوم بمعناه في أسرع وقت.", "Flip neon cards and match concepts with definitions."), col: "#a855f7", fn: matchGame},
  {id: "guess", ico: "🔮", t: L("خمّن المصطلح", "Term Guesser"), d: L("تلميحات متدرجة — كل ما تخمّن أسرع تاخد XP أكتر!", "Progressive clues — guess faster for bonus XP!"), col: "#ffd166", fn: guessGame},
  {id: "million", ico: "👑", t: L("تحدي المليون (AI)", "AI Millionaire"), d: L("اكتب أي موضوع والذكاء الاصطناعي يعملك مسابقة بمساعدات!", "Type any topic for an AI quiz with 50:50 & Hint!"), col: "#38bdf8", fn: aiMillionaire}
];

V.mods.games = {
  open() {
    V.render(page => {
      V.setTitle(L("الألعاب التعليمية", "Games Arcade"));
      const fpList = (V.fpGames || []).map(fg => ({
        id: fg.id, ico: fg.icon, t: fg.name, d: fg.desc, col: "#38f59a", tag: fg.tag, isFP: true, run: fg.run
      }));
      const list = [...fpList, ...GAMES()];
      page.innerHTML = `
        ${V.head(L("صالة الألعاب التعليمية", "LEARNING ARCADE"), L("اتعلم وإنت بتلعب", "Play & Master"), L("كل لعبة فيها كومبو، أرقام قياسية، ونقاط XP لرفع رتبتك!", "Combos, high scores & XP to level up your rank!"))}
        <div class="game-grid">
          ${list.map(g => {
            const best = V.xp.best(g.id);
            return `<button class="game-card" data-g="${g.id}" style="--gc:${g.col}">
              <div class="gc-ico">${g.ico}</div>
              <div class="gc-title">${esc(g.t)}</div>
              <div class="gc-desc">${esc(g.d)}</div>
              <div class="gc-best">${best ? `🏆 ${L("أفضل رقم:", "Best:")} ${V.num(best)}` : L("ابدأ التحدي →", "Play now →")}</div>
            </button>`;
          }).join("")}
        </div>
      `;
      $$("[data-g]", page).forEach(b => b.onclick = () => {
        const g = list.find(x => x.id === b.dataset.g);
        if (g) { if (g.isFP && g.run) g.run(); else V.render(p => g.fn(p, g)); }
      });
    });
  }
};

function finishGame(page, g, score, extraHtml = "") {
  const isNew = V.xp.setBest(g.id, score);
  const xpEarned = Math.max(15, Math.min(120, Math.round(score * 1.5)));
  V.xp.add(xpEarned, g.t);
  V.xp.unlockBadge("gamer");
  page.innerHTML = `
    <div class="game-end">
      <div class="kicker">${isNew ? "🏆 " + L("رقم قياسي جديد!", "NEW HIGH SCORE!") : L("انتهت الجولة", "ROUND OVER")}</div>
      <div class="ge-score">${V.num(score)}</div>
      <p class="sub">${L("كسبت", "You earned")} <b class="neon-txt">+${V.num(xpEarned)} XP</b></p>
      ${extraHtml}
      <div class="row mid" style="margin-top:18px">
        <button class="btn" id="gAgain">🔁 ${L("العب تاني", "Play Again")}</button>
        <button class="btn line" id="gHub">${L("كل الألعاب", "All Games")}</button>
      </div>
    </div>
  `;
  $("#gAgain", page).onclick = () => V.render(p => g.fn(p, g), {push: false});
  $("#gHub", page).onclick = () => V.mods.games.open();
}

/* 1. Speed Math */
function speedMath(page, g) {
  let time = 60, score = 0, combo = 0, maxCombo = 0, answer = 0, alive = true;
  const makeQ = () => {
    const lvl = score > 80 ? 3 : score > 30 ? 2 : 1;
    const ops = lvl === 1 ? ["+", "-", "×"] : lvl === 2 ? ["+", "-", "×", "÷"] : ["+", "-", "×", "²"];
    const op = pick(ops);
    let a = 0, b = 0, q = "";
    if (op === "+") { a = 4 + Math.floor(Math.random() * (lvl * 25)); b = 3 + Math.floor(Math.random() * (lvl * 20)); answer = a + b; q = `${a} + ${b}`; }
    else if (op === "-") { a = 15 + Math.floor(Math.random() * (lvl * 30)); b = 2 + Math.floor(Math.random() * a); answer = a - b; q = `${a} − ${b}`; }
    else if (op === "×") { a = 2 + Math.floor(Math.random() * (lvl * 6 + 6)); b = 2 + Math.floor(Math.random() * 11); answer = a * b; q = `${a} × ${b}`; }
    else if (op === "÷") { b = 2 + Math.floor(Math.random() * 10); answer = 2 + Math.floor(Math.random() * 12); a = b * answer; q = `${a} ÷ ${b}`; }
    else { a = 3 + Math.floor(Math.random() * 13); answer = a * a; q = `${a}²`; }
    const opts = new Set([answer]);
    while (opts.size < 4) {
      const off = pick([-10, -5, -3, -2, -1, 1, 2, 3, 5, 10]);
      const v = answer + off;
      if (v >= 0) opts.add(v);
    }
    return {q, opts: [...opts].sort(() => Math.random() - 0.5)};
  };

  page.innerHTML = `
    <div class="game-hud">
      <span class="badge neon-badge" id="gmT">⏱️ 60s</span>
      <span class="badge neon-badge-pro" id="gmS">⭐ 0</span>
      <span class="badge" id="gmC">🔥 ×1</span>
    </div>
    <div class="game-stage">
      <div class="game-q" id="gmQ" dir="ltr">...</div>
      <div class="game-opts" id="gmO"></div>
    </div>
  `;

  const renderQ = () => {
    const cur = makeQ();
    $("#gmQ", page).textContent = `${cur.q} = ?`;
    const box = $("#gmO", page);
    box.innerHTML = cur.opts.map(v => `<button class="opt g-opt" dir="ltr" data-v="${v}">${v}</button>`).join("");
    $$("[data-v]", box).forEach(btn => btn.onclick = () => {
      if (!alive) return;
      const v = Number(btn.dataset.v);
      if (v === answer) {
        combo++; maxCombo = Math.max(maxCombo, combo);
        const mult = combo >= 5 ? 5 : combo >= 3 ? 3 : combo >= 2 ? 2 : 1;
        score += 10 * mult;
        if (combo >= 5) V.xp.unlockBadge("combo5");
        try { window.SFX && SFX.ding(); } catch (e) {}
        btn.classList.add("ok");
      } else {
        combo = 0; time = Math.max(0, time - 3);
        try { window.SFX && SFX.oops(); } catch (e) {}
        btn.classList.add("no");
      }
      $("#gmS", page).textContent = `⭐ ${score}`;
      $("#gmC", page).textContent = `🔥 ×${combo >= 5 ? 5 : combo >= 3 ? 3 : combo >= 2 ? 2 : 1}`;
      setTimeout(() => { if (alive) renderQ(); }, 180);
    });
  };

  renderQ();
  const timer = setInterval(() => {
    if (!$("#gmT", page)) { alive = false; return clearInterval(timer); }
    time--;
    $("#gmT", page).textContent = `⏱️ ${time}s`;
    if (time <= 0) {
      alive = false;
      clearInterval(timer);
      finishGame(page, g, score, `<div class="small mut">${L("أعلى كومبو:", "Max Combo:")} ${maxCombo}</div>`);
    }
  }, 1000);
  V.onBack = () => { alive = false; clearInterval(timer); V.onBack = null; return false; };
}

/* 2. Rapid True / False */
function trueFalse(page, g) {
  const bank = [
    ["سرعة الضوء في الفراغ حوالي 300,000 كم/ثانية.", true],
    ["القلب البشري يتكون من ثلاث حجرات فقط.", false],
    ["HTML تُستخدم لتصميم شكل وألوان الصفحة، وليس لبنيتها.", false],
    ["القاهرة هي أكبر مدينة في قارة أفريقيا من حيث عدد السكان.", true],
    ["الرمز الكيميائي للذهب هو Au.", true],
    ["كوكب الزهرة هو أقرب كوكب إلى الشمس.", false],
    ["في Python، الأمر print() يُستخدم لطباعة الناتج على الشاشة.", true],
    ["النباتات تمتص الأكسجين وتطلق ثاني أكسيد الكربون أثناء البناء الضوئي.", false],
    ["مجموع قياسات زوايا المثلث يساوي 180 درجة.", true],
    ["العدد 2 هو العدد الأولي الزوجي الوحيد.", true],
    ["لغة JavaScript تعمل داخل المتصفح فقط ولا يمكن تشغيلها على السيرفر.", false],
    ["نيوتن هي وحدة قياس القوة في النظام الدولي.", true],
    ["النيل الأزرق والنيل الأبيض يلتقيان في الخرطوم.", true],
    ["الـ CPU هو المسؤول عن حفظ الملفات بشكل دائم بعد إغلاق الجهاز.", false]
  ].sort(() => Math.random() - 0.5);

  let i = 0, score = 0, combo = 0;
  const draw = () => {
    if (i >= bank.length) return finishGame(page, g, score);
    const [q, ok] = bank[i];
    page.innerHTML = `
      <div class="game-hud">
        <span class="badge">${V.num(i + 1)} / ${V.num(bank.length)}</span>
        <span class="badge neon-badge-pro">⭐ ${score}</span>
        <span class="badge">🔥 ×${combo + 1}</span>
      </div>
      <div class="game-stage">
        <div class="game-q" style="font-size:21px;line-height:1.65">${esc(q)}</div>
        <div class="row mid" style="gap:14px;margin-top:20px">
          <button class="btn" id="tfT" style="min-width:130px;background:linear-gradient(120deg,#16a34a,#22f5a0)">✓ ${L("صح", "TRUE")}</button>
          <button class="btn" id="tfF" style="min-width:130px;background:linear-gradient(120deg,#be123c,#ff2e97)">✗ ${L("غلط", "FALSE")}</button>
        </div>
      </div>
    `;
    const pickAns = val => {
      if (val === ok) { combo++; score += 15 + combo * 5; if (combo >= 5) V.xp.unlockBadge("combo5"); try { SFX.ding(); } catch (e) {} }
      else { combo = 0; try { SFX.oops(); } catch (e) {} }
      i++; setTimeout(draw, 180);
    };
    $("#tfT", page).onclick = () => pickAns(true);
    $("#tfF", page).onclick = () => pickAns(false);
  };
  draw();
}

/* 3. Bug Hunter (Coding) */
function bugHunter(page, g) {
  const qs = [
    {lang: "Python", code: "x = 5\nif x = 5:\n    print('Five')", q: L("فين الخطأ في الكود ده؟", "Where is the bug?"), opts: ["استخدام = بدل == في شرط if", "ناقص فاصلة منقوطة ;", "الدالة print مكتوبة غلط", "مفيش خطأ"], a: 0},
    {lang: "JavaScript", code: "const name = 'Ali';\nname = 'Omar';\nconsole.log(name);", q: L("ليه الكود ده هيعمل Error؟", "Why does this throw an error?"), opts: ["console.log غلط", "لا يمكن إعادة تعيين قيمة لمتغير const", "ناقص قوس", "الـ String لازم علامة دبل كوت"], a: 1},
    {lang: "HTML", code: "<a src='https://google.com'>Google</a>", q: L("إيه الصفة الصح للرابط؟", "Which attribute is correct for links?"), opts: ["url", "link", "href", "target"], a: 2},
    {lang: "Python", code: "nums = [1, 2, 3]\nprint(nums[3])", q: L("ليه بيظهر IndexError؟", "Why does IndexError happen?"), opts: ["القائمة تبدأ من 0 فآخر عنصر index 2", "print لا يطبع أرقام", "الأقواس لازم تكون {}", "المتغير nums محجوز"], a: 0},
    {lang: "JavaScript", code: "function add(a, b) {\n  a + b;\n}\nconsole.log(add(2, 3));", q: L("إيه اللي ناقص عشان يطبع 5؟", "What's missing to output 5?"), opts: ["return قبل a + b", "كلمة var", "أقواس زيادة", "فاصلة بعد add"], a: 0}
  ].sort(() => Math.random() - 0.5);

  let i = 0, score = 0;
  const draw = () => {
    if (i >= qs.length) return finishGame(page, g, score);
    const cur = qs[i];
    page.innerHTML = `
      <div class="game-hud">
        <span class="badge neon-badge">${esc(cur.lang)}</span>
        <span class="badge">${V.num(i + 1)} / ${V.num(qs.length)}</span>
        <span class="badge neon-badge-pro">⭐ ${score}</span>
      </div>
      <div class="box" style="margin-top:12px">
        <pre class="bb-code" style="margin:0 0 12px"><code>${esc(cur.code)}</code></pre>
        <h3 style="margin-bottom:12px">${esc(cur.q)}</h3>
        <div id="bhO">${cur.opts.map((o, k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join("")}</div>
      </div>
    `;
    $$("[data-k]", page).forEach(b => b.onclick = () => {
      const k = +b.dataset.k;
      $$("[data-k]", page).forEach(x => x.disabled = true);
      if (k === cur.a) { score += 30; b.classList.add("ok"); try { SFX.ding(); } catch (e) {} }
      else { b.classList.add("no"); $(`[data-k="${cur.a}"]`, page).classList.add("ok"); try { SFX.oops(); } catch (e) {} }
      i++; setTimeout(draw, 850);
    });
  };
  draw();
}

/* 4. Concept Match Pairs */
function matchGame(page, g) {
  const pairs = [
    ["H₂O", "ماء"], ["CPU", "المعالج"], ["F = ma", "نيوتن الثاني"],
    ["HTML", "هيكل الصفحة"], ["Au", "ذهب"], ["π", "3.14159"]
  ];
  const cards = [];
  pairs.forEach(([a, b], id) => {
    cards.push({id, txt: a, done: false});
    cards.push({id, txt: b, done: false});
  });
  cards.sort(() => Math.random() - 0.5);

  let open = [], matched = 0, moves = 0, lock = false;
  const draw = () => {
    page.innerHTML = `
      <div class="game-hud">
        <span class="badge neon-badge">${L("التطابقات", "Matched")}: ${V.num(matched)}/${V.num(pairs.length)}</span>
        <span class="badge neon-badge-pro">${L("الحركات", "Moves")}: ${V.num(moves)}</span>
      </div>
      <div class="match-grid">
        ${cards.map((c, i) => `<button class="m-card ${c.done ? "done" : open.includes(i) ? "open" : ""}" data-i="${i}">${c.done || open.includes(i) ? esc(c.txt) : "✦"}</button>`).join("")}
      </div>
    `;
    $$("[data-i]", page).forEach(b => b.onclick = () => {
      const idx = +b.dataset.i;
      if (lock || cards[idx].done || open.includes(idx)) return;
      open.push(idx);
      if (open.length === 2) {
        moves++; lock = true; draw();
        const [a, c] = open;
        if (cards[a].id === cards[c].id) {
          cards[a].done = cards[c].done = true; matched++;
          try { SFX.ding(); } catch (e) {}
          open = []; lock = false;
          if (matched === pairs.length) {
            const sc = Math.max(20, 140 - moves * 6);
            setTimeout(() => finishGame(page, g, sc), 350);
          } else setTimeout(draw, 250);
        } else {
          try { SFX.oops(); } catch (e) {}
          setTimeout(() => { open = []; lock = false; draw(); }, 650);
        }
      } else draw();
    });
  };
  draw();
}

/* 5. Term Guesser */
function guessGame(page, g) {
  const bank = [
    {ans: "الميتوكوندريا", clues: ["عضية داخل الخلية الحيوانية والنباتية", "تُسمّى بيت الطاقة في الخلية", "تُنتج جزيئات ATP"]},
    {ans: "الجاذبية", clues: ["قوة طبيعية تجذب الأجسام نحو بعضها", "تُبقي الكواكب في مداراتها حول الشمس", "تُقاس تسارعها على الأرض بحوالي 9.8 م/ث²"]},
    {ans: "المصفوفة (Array)", clues: ["هيكل بيانات في البرمجة", "يخزّن عدة قيم تحت اسم واحد", "تصل للعناصر باستخدام رقم الفهرس Index"]},
    {ans: "التمثيل الضوئي", clues: ["عملية حيوية أساسية للحياة على الأرض", "تحدث في البلاستيدات الخضراء", "تحوّل ضوء الشمس والماء إلى غذاء وأكسجين"]}
  ].sort(() => Math.random() - 0.5);

  let i = 0, score = 0, clueN = 1;
  const draw = () => {
    if (i >= bank.length) return finishGame(page, g, score);
    const cur = bank[i];
    const choices = [...bank.map(x => x.ans)].sort(() => Math.random() - 0.5);
    page.innerHTML = `
      <div class="game-hud">
        <span class="badge">${V.num(i + 1)} / ${V.num(bank.length)}</span>
        <span class="badge neon-badge-pro">⭐ ${score}</span>
        <span class="badge neon-badge">${L("المكافأة", "Reward")}: +${(4 - clueN) * 20}</span>
      </div>
      <div class="box" style="margin-top:12px">
        ${cur.clues.slice(0, clueN).map((cl, k) => `<div class="note"><b>${L("تلميح", "Clue")} ${V.num(k + 1)}:</b> ${esc(cl)}</div>`).join("")}
        ${clueN < cur.clues.length ? `<button class="btn line sm" id="moreC" style="margin:8px 0 12px">💡 ${L("تلميح إضافي", "Next Clue")}</button>` : ""}
        <div class="game-opts" style="margin-top:10px">${choices.map(ch => `<button class="opt" data-ch="${esc(ch)}">${esc(ch)}</button>`).join("")}</div>
      </div>
    `;
    if ($("#moreC", page)) $("#moreC", page).onclick = () => { clueN++; draw(); };
    $$("[data-ch]", page).forEach(b => b.onclick = () => {
      if (b.dataset.ch === cur.ans) {
        score += (4 - clueN) * 20;
        try { SFX.ding(); } catch (e) {}
        V.toast("🎉 " + L("صح!", "Correct!"), 1200);
      } else {
        try { SFX.oops(); } catch (e) {}
        V.toast(`${L("الإجابة:", "Answer:")} ${cur.ans}`, 1800);
      }
      i++; clueN = 1; setTimeout(draw, 500);
    });
  };
  draw();
}

/* 6. AI Millionaire Challenge */
function aiMillionaire(page, g) {
  page.innerHTML = `
    ${V.head(L("تحدي المليون بالذكاء الاصطناعي", "AI MILLIONAIRE"), L("اختار موضوع المسابقة", "Pick your quiz topic"), L("اكتب أي مادة أو درس أو لغة برمجة وهنعملك مسابقة بوسائل مساعدة 50:50 وتلميح!", "Any subject or coding topic — with 50:50 & Hint lifelines!"))}
    <div class="box" style="margin-top:14px">
      <input id="milTopic" placeholder="${L("مثال: الفيزياء الكهربائية، Python، تاريخ مصر الحديث...", "e.g. Electricity, Python, Modern History...")}">
      <button class="btn block" id="milGo" style="margin-top:12px">👑 ${L("ابدأ المسابقة", "Start Challenge")}</button>
    </div>
    <div id="milHost"></div>
  `;
  $("#milGo", page).onclick = async () => {
    const topic = $("#milTopic", page).value.trim();
    if (topic.length < 2) return V.toast(L("اكتب الموضوع الأول", "Enter a topic first"));
    const host = $("#milHost", page);
    host.innerHTML = `<div class="spin"></div><p class="sub mut" style="text-align:center">${L("بجهّز أسئلة المسابقة...", "Generating challenge...")}</p>`;
    try {
      const r = await V.retryCall("/api/learn/test", {topic, scope: topic, lang: V.lang === "en" ? "English" : "Arabic", count: 8});
      const qs = r.questions || [];
      if (!qs.length) throw new Error("Empty quiz");
      let i = 0, score = 0, used50 = false, usedHint = false;
      const drawQ = () => {
        if (i >= qs.length) return finishGame(page, g, score);
        const q = qs[i];
        page.innerHTML = `
          <div class="game-hud">
            <span class="badge">${V.num(i + 1)} / ${V.num(qs.length)}</span>
            <span class="badge neon-badge-pro">⭐ ${score}</span>
          </div>
          <div class="row" style="margin:10px 0">
            <button class="btn line sm" id="lf50" ${used50 ? "disabled" : ""}>50:50</button>
            <button class="btn line sm" id="lfHint" ${usedHint ? "disabled" : ""}>💡 ${L("تلميح", "Hint")}</button>
          </div>
          <div id="milHint"></div>
          <div class="box"><h3 style="margin-bottom:14px">${esc(q.question)}</h3>
            <div id="milOpts">${q.options.map((o, k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join("")}</div>
          </div>
        `;
        $("#lf50", page).onclick = () => {
          used50 = true; $("#lf50", page).disabled = true;
          const wrong = [0, 1, 2, 3].filter(k => k !== q.correct_index).sort(() => Math.random() - 0.5).slice(0, 2);
          wrong.forEach(k => { const el = $(`[data-k="${k}"]`, page); if (el) { el.style.opacity = ".2"; el.disabled = true; } });
        };
        $("#lfHint", page).onclick = () => {
          usedHint = true; $("#lfHint", page).disabled = true;
          $("#milHint", page).innerHTML = `<div class="note">💡 ${esc(String(q.explanation || "").slice(0, 90) || L("ركّز في المعنى الأساسي!", "Focus on the core concept!"))}</div>`;
        };
        $$("[data-k]", page).forEach(b => b.onclick = () => {
          const k = +b.dataset.k;
          $$("[data-k]", page).forEach(x => x.disabled = true);
          if (k === q.correct_index) { score += 25; b.classList.add("ok"); try { SFX.ding(); } catch (e) {} }
          else { b.classList.add("no"); $(`[data-k="${q.correct_index}"]`, page).classList.add("ok"); try { SFX.oops(); } catch (e) {} }
          i++; setTimeout(drawQ, 900);
        });
      };
      drawQ();
    } catch (e) {
      host.innerHTML = `<div class="note">${esc(e.message || "Error")}</div>`;
    }
  };
}
})();
