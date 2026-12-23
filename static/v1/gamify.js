/* VOLTAGE EDU AI 3.0 — Gamification Engine (XP, Ranks, Streak, Badges) + Theme Switcher */
(() => {
const {$, $$, L, esc} = V;

const RANKS = [
  {min: 0, ar: "مبتدئ", en: "Starter", ico: "⚡", color: "#38bdf8"},
  {min: 150, ar: "مستكشف", en: "Explorer", ico: "🚀", color: "#00f0ff"},
  {min: 400, ar: "بطل VOLTAGE", en: "VOLTAGE Hero", ico: "💎", color: "#a855f7"},
  {min: 800, ar: "عبقري", en: "Genius", ico: "🧠", color: "#ff2e97"},
  {min: 1500, ar: "أسطورة VOLTAGE", en: "VOLTAGE Legend", ico: "👑", color: "#ffd166"}
];

const BADGES = [
  {id: "first_xp", ico: "⚡", ar: "أول شرارة", en: "First Spark", desc: () => L("اكتسبت أول نقاط XP", "Earned your first XP")},
  {id: "gamer", ico: "🎮", ar: "نجم الألعاب", en: "Game Star", desc: () => L("فزت في لعبة تعليمية", "Won an educational game")},
  {id: "combo5", ico: "🔥", ar: "كومبو خارق ×5", en: "Combo ×5", desc: () => L("حققت 5 إجابات صح متتالية", "Hit a 5-answer streak")},
  {id: "focus", ico: "⏱️", ar: "عقل مركّز", en: "Deep Focus", desc: () => L("أنهيت جلسة تركيز بومودورو", "Completed a Pomodoro session")},
  {id: "mapper", ico: "🗺️", ar: "مهندس أفكار", en: "Mind Architect", desc: () => L("أنشأت خريطة ذهنية", "Built a mind map")},
  {id: "cards", ico: "🃏", ar: "بطل الحفظ", en: "Card Master", desc: () => L("راجعت مجموعة فلاش كاردز", "Reviewed flashcards")},
  {id: "streak3", ico: "📅", ar: "ثلاث أيام متتالية", en: "3-Day Streak", desc: () => L("ذاكرت 3 أيام ورا بعض", "Studied 3 days in a row")},
  {id: "calc", ico: "🧮", ar: "محترف الحاسبة", en: "Calc Pro", desc: () => L("استخدمت آلة VOLTAGE", "Used VOLTAGE calculator")}
];

const THEMES = [
  {id: "aurora", ar: "أورورا بينتو", en: "Aurora Bento", desc: () => L("زجاج فضائي وأورورا نيون", "Cosmic glass & aurora neon"), dot: "linear-gradient(135deg,#00f0ff,#a855f7,#ff2e97)"},
  {id: "cyber", ar: "سايبر HUD", en: "Cyber HUD", desc: () => L("شاشة مستقبلية وخطوط هولوجرام", "Sci-Fi holographic grid HUD"), dot: "linear-gradient(135deg,#00ffd5,#00a6ff,#08f7fe)"},
  {id: "solar", ar: "سولار دارك", en: "Solar Dark", desc: () => L("أسود فخم وذهب وكهرمان", "Luxury obsidian & gold glow"), dot: "linear-gradient(135deg,#ffd166,#ff7b00,#ff2e63)"}
];

const todayKey = () => new Date().toISOString().slice(0, 10);

V.xp = {
  get() { return Number(V.store.get("v_xp", 0)) || 0; },
  streak() { return Number(V.store.get("v_streak", 0)) || 0; },
  badges() { return V.store.get("v_badges", []); },
  focusMins() { return Number(V.store.get("v_focus_mins", 0)) || 0; },
  best(gameId) { return Number(V.store.get("v_best_" + gameId, 0)) || 0; },
  setBest(gameId, score) {
    const prev = this.best(gameId);
    if (score > prev) { V.store.set("v_best_" + gameId, score); return true; }
    return false;
  },
  rank(xp = this.get()) {
    let cur = RANKS[0], next = RANKS[1] || null;
    for (let i = 0; i < RANKS.length; i++) {
      if (xp >= RANKS[i].min) { cur = RANKS[i]; next = RANKS[i + 1] || null; }
    }
    const pct = next ? Math.min(100, Math.round(((xp - cur.min) / (next.min - cur.min)) * 100)) : 100;
    return {cur, next, pct, xp};
  },
  touchStreak() {
    const today = todayKey();
    const last = V.store.get("v_last_day", "");
    if (last === today) return this.streak();
    const yest = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const ns = last === yest ? this.streak() + 1 : 1;
    V.store.set("v_streak", ns);
    V.store.set("v_last_day", today);
    if (ns >= 3) this.unlockBadge("streak3");
    return ns;
  },
  unlockBadge(id) {
    const list = this.badges();
    if (list.includes(id)) return false;
    list.push(id);
    V.store.set("v_badges", list);
    const b = BADGES.find(x => x.id === id);
    if (b) V.toast(`${b.ico} ${L("شارة جديدة:", "New Badge:")} ${V.lang === "en" ? b.en : b.ar}`, 3200);
    return true;
  },
  add(amount, reason = "") {
    const n = Math.max(0, Math.round(Number(amount) || 0));
    if (!n) return;
    const prevRank = this.rank().cur;
    const total = this.get() + n;
    V.store.set("v_xp", total);
    this.touchStreak();
    this.unlockBadge("first_xp");
    const newRank = this.rank(total).cur;

    // Floating +XP pill
    const pill = document.createElement("div");
    pill.className = "xp-pop";
    pill.textContent = `+${n} XP${reason ? " · " + reason : ""}`;
    document.body.appendChild(pill);
    setTimeout(() => pill.remove(), 2200);

    if (newRank.min > prevRank.min) {
      setTimeout(() => {
        try { window.SFX && SFX.ding(); } catch (e) {}
        V.toast(`${newRank.ico} ${L("ترقّيت إلى:", "Level Up:")} ${V.lang === "en" ? newRank.en : newRank.ar}!`, 4000);
      }, 600);
    }
    return total;
  },
  openProfile() {
    const r = this.rank(), st = this.streak(), owned = this.badges(), fm = this.focusMins();
    const m = V.modal(`
      <div class="kicker">${L("إنجازاتك ورتبتك", "YOUR PROGRESS & RANK")}</div>
      <div class="rank-hero" style="--rk:${r.cur.color}">
        <div class="rank-ico">${r.cur.ico}</div>
        <div>
          <h2 style="margin:0">${V.lang === "en" ? r.cur.en : r.cur.ar}</h2>
          <div class="small mut">${V.num(r.xp)} XP ${r.next ? `· ${L("الرتبة التالية عند", "Next rank at")} ${V.num(r.next.min)}` : `· ${L("أعلى رتبة!", "Max Rank!")}`}</div>
        </div>
      </div>
      <div class="prog" style="margin:12px 0"><i style="width:${r.pct}%"></i></div>
      <div class="stat neon-stat">
        <div><b>${V.num(st)} 🔥</b><span>${L("سلسلة أيام", "Streak")}</span></div>
        <div><b>${V.num(owned.length)}/${V.num(BADGES.length)}</b><span>${L("الشارات", "Badges")}</span></div>
        <div><b>${V.num(fm)} ${L("د", "m")}</b><span>${L("وقت التركيز", "Focus")}</span></div>
      </div>
      <div class="kicker" style="margin-top:16px">${L("الشارات", "BADGES")}</div>
      <div class="badge-grid">
        ${BADGES.map(b => {
          const ok = owned.includes(b.id);
          return `<div class="ach-card ${ok ? "on" : "off"}"><div class="ach-ico">${b.ico}</div><b>${V.lang === "en" ? b.en : b.ar}</b><small>${b.desc()}</small></div>`;
        }).join("")}
      </div>
    `);
  }
};

/* Theme Switcher */
V.theme = {
  get() { return V.store.get("v_theme", "aurora"); },
  apply(id) {
    const t = THEMES.find(x => x.id === id) || THEMES[0];
    document.documentElement.setAttribute("data-theme", t.id);
    V.store.set("v_theme", t.id);
    return t.id;
  },
  cycle() {
    const cur = this.get();
    const idx = THEMES.findIndex(x => x.id === cur);
    const next = THEMES[(idx + 1) % THEMES.length];
    this.apply(next.id);
    V.toast(`🎨 ${L("الثيم:", "Theme:")} ${V.lang === "en" ? next.en : next.ar}`, 2200);
  },
  openPicker() {
    const cur = this.get();
    const m = V.modal(`
      <div class="kicker">${L("المظهر", "APPEARANCE")}</div>
      <h2>${L("اختار ستايل الواجهة", "Choose UI Theme")}</h2>
      <div class="list" style="margin-top:14px">
        ${THEMES.map(t => `
          <button class="tile theme-opt ${t.id === cur ? "on" : ""}" data-th="${t.id}">
            <span class="theme-dot" style="background:${t.dot}"></span>
            <span><span class="tt">${V.lang === "en" ? t.en : t.ar}</span><span class="ds" style="display:block">${t.desc()}</span></span>
            <span class="ar">${t.id === cur ? "✓" : V.ico("arrow")}</span>
          </button>`).join("")}
      </div>
    `);
    $$("[data-th]", m.box).forEach(b => b.onclick = () => {
      this.apply(b.dataset.th);
      m.close();
      V.toast(`🎨 ${L("تم تطبيق الثيم بنجاح", "Theme applied!")}`);
    });
  }
};

// Apply saved theme immediately on load
V.theme.apply(V.theme.get());
V.xp.touchStreak();
})();
