/* VOLTAGE EDU AI 1.0 — Islamic hub */
(() => {
const {$, $$, L, esc} = V;
const pad = i => String(i + 1).padStart(2, "0"), p2 = n => String(n).padStart(2, "0");
const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI, fix = (a, b) => { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; };

/* ---------- prayer time calculation (standard astronomical method) ---------- */
const METHODS = {
  EGAS: {ar: "الهيئة المصرية العامة للمساحة", en: "Egyptian General Authority of Survey", fajr: 19.5, isha: 17.5},
  UMM: {ar: "أم القرى (مكة)", en: "Umm al-Qura (Makkah)", fajr: 18.5, ishaMin: 90},
  MWL: {ar: "رابطة العالم الإسلامي", en: "Muslim World League", fajr: 18, isha: 17},
  ISNA: {ar: "أمريكا الشمالية (ISNA)", en: "ISNA (North America)", fajr: 15, isha: 15},
  KAR: {ar: "جامعة العلوم الإسلامية — كراتشي", en: "Karachi", fajr: 18, isha: 18},
  KWT: {ar: "الكويت", en: "Kuwait", fajr: 18, isha: 17.5}
};
const julian = (y, m, d) => { if (m <= 2) { y -= 1; m += 12; } const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5; };
const sunPos = jd => { const D = jd - 2451545.0, g = fix(357.529 + 0.98560028 * D, 360), q = fix(280.459 + 0.98564736 * D, 360), Lg = fix(q + 1.915 * Math.sin(rad(g)) + 0.020 * Math.sin(rad(2 * g)), 360), e = 23.439 - 0.00000036 * D;
  const RA = fix(deg(Math.atan2(Math.cos(rad(e)) * Math.sin(rad(Lg)), Math.cos(rad(Lg)))) / 15, 24), eqt = q / 15 - RA; return {decl: deg(Math.asin(Math.sin(rad(e)) * Math.sin(rad(Lg)))), eqt: eqt > 12 ? eqt - 24 : eqt < -12 ? eqt + 24 : eqt}; };
function prayerTimes(date, lat, lng, methodId, hanafi) {
  const m = METHODS[methodId] || METHODS.EGAS, tz = -date.getTimezoneOffset() / 60, jd0 = julian(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / 360;
  const mid = t => fix(12 - sunPos(jd0 + t).eqt, 24);
  const ang = (a, t, ccw) => { const dc = sunPos(jd0 + t).decl, n = mid(t), v = deg(Math.acos((-Math.sin(rad(a)) - Math.sin(rad(dc)) * Math.sin(rad(lat))) / (Math.cos(rad(dc)) * Math.cos(rad(lat))))) / 15; return n + (ccw ? -v : v); };
  const asr = (f, t) => { const dc = sunPos(jd0 + t).decl, a = -deg(Math.atan(1 / (f + Math.tan(rad(Math.abs(lat - dc)))))); return ang(a, t, false); };
  const raw = {fajr: ang(m.fajr, 5 / 24, true), sunrise: ang(0.833, 6 / 24, true), dhuhr: mid(12 / 24), asr: asr(hanafi ? 2 : 1, 13 / 24), maghrib: ang(0.833, 18 / 24, false), isha: 0};
  raw.isha = m.ishaMin ? raw.maghrib + m.ishaMin / 60 : ang(m.isha, 18 / 24, false);
  const out = {}; for (const k in raw) { const h = raw[k] + tz - lng / 15 + (k === "dhuhr" ? 1 / 60 : 0); const d = new Date(date.getFullYear(), date.getMonth(), date.getDate()); d.setMinutes(Math.round(h * 60)); out[k] = d; }
  return out;
}
V.prayerTimes = prayerTimes;
const PN = {fajr: ["الفجر", "Fajr"], sunrise: ["الشروق", "Sunrise"], dhuhr: ["الظهر", "Dhuhr"], asr: ["العصر", "Asr"], maghrib: ["المغرب", "Maghrib"], isha: ["العشاء", "Isha"]};
const ORDER = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"], ADHAN = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
const fmt = d => new Intl.DateTimeFormat(V.lang === "en" ? "en-US" : "ar-EG", {hour: "numeric", minute: "2-digit", hour12: true}).format(d);
const CITIES = [["القاهرة", "Cairo", 30.0444, 31.2357], ["الإسكندرية", "Alexandria", 31.2001, 29.9187], ["الجيزة", "Giza", 30.0131, 31.2089], ["المنصورة", "Mansoura", 31.0409, 31.3785], ["طنطا", "Tanta", 30.7865, 31.0004], ["الزقازيق", "Zagazig", 30.5877, 31.502], ["بورسعيد", "Port Said", 31.2653, 32.3019], ["السويس", "Suez", 29.9668, 32.5498], ["الإسماعيلية", "Ismailia", 30.5965, 32.2715], ["دمياط", "Damietta", 31.4165, 31.8133], ["الفيوم", "Fayoum", 29.3084, 30.8428], ["بني سويف", "Beni Suef", 29.0661, 31.0994], ["المنيا", "Minya", 28.1099, 30.7503], ["أسيوط", "Asyut", 27.1809, 31.1837], ["سوهاج", "Sohag", 26.5591, 31.6948], ["قنا", "Qena", 26.1551, 32.716], ["الأقصر", "Luxor", 25.6872, 32.6396], ["أسوان", "Aswan", 24.0889, 32.8998], ["الغردقة", "Hurghada", 27.2579, 33.8116], ["شرم الشيخ", "Sharm El-Sheikh", 27.9158, 34.33], ["مكة المكرمة", "Makkah", 21.3891, 39.8579], ["المدينة المنورة", "Madinah", 24.5247, 39.5692], ["الرياض", "Riyadh", 24.7136, 46.6753], ["جدة", "Jeddah", 21.4858, 39.1925], ["دبي", "Dubai", 25.2048, 55.2708], ["أبو ظبي", "Abu Dhabi", 24.4539, 54.3773], ["الكويت", "Kuwait City", 29.3759, 47.9774], ["الدوحة", "Doha", 25.2854, 51.531], ["المنامة", "Manama", 26.2285, 50.586], ["مسقط", "Muscat", 23.588, 58.3829], ["عمّان", "Amman", 31.9454, 35.9284], ["القدس", "Jerusalem", 31.7683, 35.2137], ["بغداد", "Baghdad", 33.3152, 44.3661], ["بيروت", "Beirut", 33.8938, 35.5018], ["دمشق", "Damascus", 33.5138, 36.2765], ["الدار البيضاء", "Casablanca", 33.5731, -7.5898], ["الرباط", "Rabat", 34.0209, -6.8416], ["الجزائر", "Algiers", 36.7538, 3.0588], ["تونس", "Tunis", 36.8065, 10.1815], ["طرابلس", "Tripoli", 32.8872, 13.1913], ["الخرطوم", "Khartoum", 15.5007, 32.5599], ["صنعاء", "Sanaa", 15.3694, 44.191], ["إسطنبول", "Istanbul", 41.0082, 28.9784], ["لندن", "London", 51.5074, -0.1278], ["نيويورك", "New York", 40.7128, -74.006]];
const cfg = () => V.store.get("v_isl", {city: null, method: "EGAS", hanafi: false, adhan: {fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true}});
const setCfg = c => V.store.set("v_isl", c);
const todayTimes = (c, date = new Date()) => c && c.city ? prayerTimes(date, c.city.lat, c.city.lng, c.method, c.hanafi) : null;
function nextPrayer(c) {
  const now = new Date(), t = todayTimes(c, now); if (!t) return null;
  for (const k of ["fajr", "dhuhr", "asr", "maghrib", "isha"]) if (t[k] > now) return {k, at: t[k]};
  const tm = todayTimes(c, new Date(now.getTime() + 86400000)); return {k: "fajr", at: tm.fajr};
}

/* ── Real Full Adhan Audio Player + Automatic Foreground Trigger ── */
let _activeAdhanAudio = null;
function playRealAdhan(prayerLabel = "") {
  const old = document.getElementById("adhanOv");
  if (old) old.remove();
  try { if (_activeAdhanAudio) { _activeAdhanAudio.pause(); _activeAdhanAudio = null; } } catch(e){}

  const ov = document.createElement("div");
  ov.id = "adhanOv";
  ov.style.cssText = "position:fixed;inset:0;z-index:260;background:radial-gradient(circle at 50% 35%,rgba(16,66,52,0.97),rgba(4,12,20,0.98));display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center;color:#fef3c7;";
  ov.innerHTML = `
    <div style="font-size:66px;filter:drop-shadow(0 0 22px #fbbf24);animation:pulseAdhan 2s ease-in-out infinite">🕌</div>
    <div style="font-size:13px;letter-spacing:3px;color:#34d399;margin-top:10px;font-weight:800">اللهُ أَكْبَرُ</div>
    <h1 style="font-size:28px;margin:8px 0 6px;color:#fef3c7">${esc(prayerLabel ? L("حان الآن موعد أذان " + prayerLabel, prayerLabel + " Adhan Time") : L("الأذان", "Adhan"))}</h1>
    <p style="font-size:16px;color:#d1fae5;max-width:340px;line-height:1.9;margin:6px 0 22px">
      اللهُ أَكْبَرُ اللهُ أَكْبَرُ · أَشْهَدُ أَنْ لَا إِلٰهَ إِلَّا اللهُ<br>
      أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللهِ · حَيَّ عَلَى الصَّلَاةِ
    </p>
    <button id="adStopBtn" class="btn" style="background:#dc2626;color:#fff;border:0;padding:12px 28px;border-radius:999px;font-size:15px">⏹ ${L("إيقاف الأذان", "Stop Adhan")}</button>
  `;
  document.body.appendChild(ov);

  const stopAll = () => {
    try { if (_activeAdhanAudio) { _activeAdhanAudio.pause(); _activeAdhanAudio = null; } } catch(e){}
<<<<<<< HEAD
=======
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch(e){}
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
    ov.remove();
  };
  ov.querySelector("#adStopBtn").onclick = stopAll;

  // Try real MP3 Adhan from server (/api/adhan/audio), fallback to slow reverent Arabic TTS!
  const audio = new Audio("/api/adhan/audio");
  _activeAdhanAudio = audio;
  audio.src = "/api/adhan/audio?v=sheikh2";
  audio.onerror = () => {
    // Direct backup to real famous Sheikh Adhan MP3 (never robotic TTS!)
    audio.onerror = null;
    audio.src = "https://www.islamcan.com/audio/adhan/azan1.mp3";
    audio.play().catch(() => {});
  };
  audio.play().catch(() => {
    audio.src = "https://www.islamcan.com/audio/adhan/azan1.mp3";
    audio.play().catch(() => {});
  });
}
V.playRealAdhan = playRealAdhan;

// Check every 25s if a prayer time just arrived and trigger the real Adhan automatically
if (!window._adhanWatcher) {
  window._adhanWatcher = setInterval(() => {
    try {
      const c = cfg();
      if (!c || !c.city) return;
      const now = new Date();
      const stamp = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${now.getHours()}-${now.getMinutes()}`;
      if (window._lastAdhanStamp === stamp) return;
      const t = todayTimes(c, now);
      ADHAN.forEach(k => {
        if (!c.adhan[k] || !t[k]) return;
        const dt = t[k];
        if (dt.getHours() === now.getHours() && dt.getMinutes() === now.getMinutes()) {
          window._lastAdhanStamp = stamp;
          playRealAdhan(PN[k][0]);
        }
      });
    } catch(e){}
  }, 25000);
}

function reschedule() {
  const c = cfg(); if (!V.A || !V.A.scheduleAdhan || !c.city) return; const list = []; const now = Date.now();
  for (let d = 0; d < 7; d++) { const date = new Date(Date.now() + d * 86400000), t = todayTimes(c, date); ADHAN.forEach(k => { if (c.adhan[k] && t[k].getTime() > now) list.push({id: k, ts: t[k].getTime(), title: V.lang === "en" ? `${PN[k][1]} prayer time` : `حان الآن موعد أذان ${PN[k][0]}`, text: V.lang === "en" ? `Prayer time in ${c.city.en || c.city.name}` : `حسب توقيت ${c.city.name}`}); }); }
  try { V.A.scheduleAdhan(JSON.stringify(list)); } catch (e) {}
}
V.mods.islamic = {
  nextLine() { const c = cfg(), n = nextPrayer(c); return n ? `${V.lang === "en" ? PN[n.k][1] : PN[n.k][0]} · ${fmt(n.at)}` : null; },
  reschedule,
  open() { V.render(hub); }
};

/* ---------- hub ---------- */
function hub(page) {
  const items = [
    ["prayer", L("مواقيت الصلاة والأذان", "Prayer times & Adhan"), L("مواقيتك حسب مدينتك، والأذان بإشعار في وقته.", "Times for your city, with an adhan notification."), prayer],
    ["azkar", L("الأذكار", "Azkar"), L("الصباح والمساء، بعد الصلاة، النوم، الاستيقاظ، ومواقف يومية.", "Morning, evening, after prayer, sleep, waking and daily situations."), azkarHome],
    ["quran", L("القرآن الكريم", "The Holy Quran"), L("المصحف كاملًا بالقراءة والاستماع، وآخر ما قرأت.", "The full Mushaf with listening and your last read."), quranList],
    ["qibla", L("القبلة", "Qibla"), L("اتجاه الكعبة بالبوصلة.", "Direction of the Kaaba by compass."), qibla],
    ["tasbeeh", L("السبحة", "Tasbeeh"), L("عدّاد ذكر بإحساس وهزة.", "A dhikr counter with haptics."), tasbeeh],
    ["cal", L("التقويم الهجري والمناسبات", "Hijri calendar & occasions"), L("التاريخ الهجري، رمضان، الأعياد، الأيام البيض.", "Hijri date, Ramadan, Eids, white days."), calendar],
    ["names", L("الأسماء الحسنى", "Names of Allah"), L("الأسماء المشهورة مع معانيها المختصرة.", "The well-known names with short meanings."), names],
    ["learn", L("تعلّم الصلاة والوضوء", "Learn prayer & wudu"), L("الخطوات وعدد الركعات والرواتب.", "Steps, rak'ahs and sunnah prayers."), learnPrayer],
    ["courses", L("كورسات إسلامية", "Islamic courses"), L("السيرة، قصص الأنبياء، العقيدة، الفقه الميسر، التجويد، مع اختبارات وشهادة.", "Seerah, prophets' stories, creed, fiqh basics, tajweed — with tests and a certificate."), courses],
    ["ask", L("اسأل", "Ask"), L("مساعد للأسئلة الدينية العامة، مع التنبيه للرجوع لأهل العلم.", "A helper for general questions, always pointing to scholars."), ask]
  ];
  page.innerHTML = V.head(L("التعليم الديني", "ISLAMIC HUB"), L("أنا مسلم", "I am Muslim"), L("كل ما يخص يومك الديني في مكان واحد.", "Everything for your daily worship in one place.")) +
    `<div class="note">${L("النصوص الدينية هنا مكتوبة بعناية لكن راجعها مع مصدر موثوق (مثل حصن المسلم والمصحف المطبوع)، وللفتوى ارجع لأهل العلم.", "Religious texts were written with care but please verify with a trusted source; for rulings consult scholars.")}</div><div class="list">${items.map((it, i) => V.tile(pad(i), it[1], it[2], `data-i="${i}"`)).join("")}</div>`;
  $$(".tile", page).forEach(b => b.onclick = () => V.render(items[+b.dataset.i][3]));
}

/* ---------- prayer ---------- */
function prayer(page) {
  const c = cfg();
  if (!c.city) { return pickCity(page, () => V.render(prayer, {push: false})); }
  const t = todayTimes(c), nx = nextPrayer(c); let tick = null;
  page.innerHTML = V.head(L("الصلاة", "PRAYER"), L("مواقيت الصلاة", "Prayer times"), `${c.city.name} · ${new Intl.DateTimeFormat(V.lang === "en" ? "en-GB" : "ar-EG", {weekday: "long", day: "numeric", month: "long"}).format(new Date())}`) +
    `<div class="hero"><div class="kicker">${L("الصلاة القادمة", "NEXT")} — ${V.lang === "en" ? PN[nx.k][1] : PN[nx.k][0]}</div><div class="big" id="cd">--:--:--</div></div>
    <div class="times">${ORDER.map(k => `<div class="${nx.k === k ? "nx" : ""}"><span>${V.lang === "en" ? PN[k][1] : PN[k][0]}</span><b>${fmt(t[k])}</b></div>`).join("")}</div>
    <div class="box" style="margin-top:16px"><div class="kicker">${L("الأذان بإشعار", "ADHAN NOTIFICATIONS")}</div><div class="chips">${ADHAN.map(k => `<button class="chip ${c.adhan[k] ? "on" : ""}" data-k="${k}">${V.lang === "en" ? PN[k][1] : PN[k][0]}</button>`).join("")}</div>
    <div class="row" style="margin-top:12px"><button class="btn sm" id="adSet">${V.ico("bell")} ${L("تفعيل الأذان (الأذونات)", "Enable adhan (permissions)")}</button> <button class="btn line sm" id="adTest">🔊 ${L("جرّب الأذان الآن", "Test Adhan Now")}</button></div><p class="small mut" style="margin-top:10px">${V.A ? L("الأذان بيشتغل كإشعار في وقت كل صلاة. محتاج إذن الإشعارات والمنبهات الدقيقة.", "Adhan arrives as a notification at each prayer time; it needs notification and exact-alarm permissions.") : L("الأذان بإشعار بيشتغل في تطبيق الأندرويد.", "Adhan notifications work in the Android app.")}</p></div>
    <div class="box dim" style="margin-top:14px"><div class="kicker">${L("الإعدادات", "SETTINGS")}</div><label class="lb">${L("طريقة الحساب", "Calculation method")}</label><select id="mth">${Object.keys(METHODS).map(k => `<option value="${k}" ${c.method === k ? "selected" : ""}>${V.lang === "en" ? METHODS[k].en : METHODS[k].ar}</option>`).join("")}</select><label class="lb">${L("العصر", "Asr")}</label><select id="asr"><option value="0" ${!c.hanafi ? "selected" : ""}>${L("الجمهور (الظل مثله)", "Standard (shadow = object)")}</option><option value="1" ${c.hanafi ? "selected" : ""}>${L("الحنفي (الظل مثليه)", "Hanafi (shadow = 2×)")}</option></select><div class="row" style="margin-top:12px"><button class="btn line sm" id="chCity">${V.ico("pin")} ${L("تغيير المدينة", "Change city")}</button></div><p class="small mut" style="margin-top:10px">${L("المواقيت محسوبة فلكيًا وتظهر بتوقيت جهازك، وقد تختلف دقيقة أو دقيقتين عن التقويم الرسمي. اعتمد على إمساكية بلدك الرسمية.", "Times are astronomical and shown in your device time zone; they may differ by a minute or two from your official timetable.")}</p></div>`;
  const upd = () => { const e = $("#cd"); if (!e) return clearInterval(tick); const ms = Math.max(0, nx.at - Date.now()), s = Math.floor(ms / 1000); e.textContent = `${p2(Math.floor(s / 3600))}:${p2(Math.floor(s % 3600 / 60))}:${p2(s % 60)}`; if (ms <= 0) { clearInterval(tick); V.render(prayer, {push: false}); } }; upd(); tick = setInterval(upd, 1000);
  $$(".chip[data-k]", page).forEach(b => b.onclick = () => { const cc = cfg(); cc.adhan[b.dataset.k] = !cc.adhan[b.dataset.k]; setCfg(cc); b.classList.toggle("on", cc.adhan[b.dataset.k]); reschedule(); });
  $("#mth", page).onchange = e => { const cc = cfg(); cc.method = e.target.value; setCfg(cc); reschedule(); V.render(prayer, {push: false}); };
  $("#asr", page).onchange = e => { const cc = cfg(); cc.hanafi = e.target.value === "1"; setCfg(cc); reschedule(); V.render(prayer, {push: false}); };
  $("#chCity", page).onclick = () => V.render(p => pickCity(p, () => V.render(prayer, {push: false})));
  $("#adSet", page).onclick = adhanWizard;
  if ($("#adTest", page)) $("#adTest", page).onclick = () => playRealAdhan(L("التجربة", "Test"));
  reschedule();
}
function pickCity(page, done) {
  page.innerHTML = V.head(L("الموقع", "LOCATION"), L("اختار مدينتك", "Choose your city"), L("عشان نحسب مواقيت الصلاة بدقة.", "To compute accurate prayer times.")) + `<div class="row" style="margin:14px 0"><button class="btn" id="gps">${V.ico("pin")} ${L("استخدم موقعي", "Use my location")}</button></div><input id="cs" placeholder="${L("ابحث عن مدينة", "Search city")}"><div class="list" id="cl"></div>`;
  const draw = q => { const l = CITIES.filter(c => !q || c[0].includes(q) || c[1].toLowerCase().includes(q.toLowerCase())); $("#cl", page).innerHTML = l.map((c, i) => V.tile(pad(i), V.lang === "en" ? c[1] : c[0], "", `data-n="${CITIES.indexOf(c)}"`)).join(""); $$("#cl .tile", page).forEach(b => b.onclick = () => { const c = CITIES[+b.dataset.n], cc = cfg(); cc.city = {name: V.lang === "en" ? c[1] : c[0], en: c[1], lat: c[2], lng: c[3]}; setCfg(cc); done(); }); };
  draw(""); $("#cs", page).oninput = e => draw(e.target.value.trim());
  $("#gps", page).onclick = () => { if (!navigator.geolocation) return V.toast(L("الموقع مش متاح", "Location unavailable")); V.toast(L("بحدد موقعك...", "Locating...")); navigator.geolocation.getCurrentPosition(pos => { const cc = cfg(); cc.city = {name: L("موقعي", "My location"), en: "My location", lat: +pos.coords.latitude.toFixed(4), lng: +pos.coords.longitude.toFixed(4)}; setCfg(cc); done(); }, () => V.toast(L("تعذر تحديد الموقع. اختار مدينة من القائمة.", "Could not get location. Pick a city."), 3500), {enableHighAccuracy: false, timeout: 15000}); };
}
function adhanWizard() {
  const m = V.modal(`<div class="kicker">${L("الأذان", "ADHAN")}</div><h2>${L("تجهيز الأذان", "Set up adhan")}</h2><p class="sub">${L("عشان الأذان يوصلك في وقته لازم نسمح بالتالي:", "To get the adhan on time, please allow:")}</p><div class="list" style="margin-top:14px"><button class="tile" id="w1"><span class="num">01</span><span><span class="tt" style="font-size:19px">${L("الإشعارات", "Notifications")}</span></span><span class="ar">${V.ico("arrow")}</span></button><button class="tile" id="w2"><span class="num">02</span><span><span class="tt" style="font-size:19px">${L("المنبهات الدقيقة", "Exact alarms")}</span><span class="ds" style="display:block">${L("عشان الأذان يتأخرش", "So the adhan isn't delayed")}</span></span><span class="ar">${V.ico("arrow")}</span></button><button class="tile" id="wOverlay"><span class="num">03</span><span><span class="tt" style="font-size:19px">${L("الظهور فوق التطبيقات", "Display Over Other Apps")}</span><span class="ds" style="display:block">${L("عشان صفحة الأذان تظهر حتى لو التطبيق مقفول", "So Adhan screen appears even when closed")}</span></span><span class="ar">${V.ico("arrow")}</span></button><button class="tile" id="w3"><span class="num">03</span><span><span class="tt" style="font-size:19px">${L("توفير البطارية", "Battery optimisation")}</span><span class="ds" style="display:block">${L("استثني التطبيق لو الأذان اتأخر", "Exclude the app if adhan is late")}</span></span><span class="ar">${V.ico("arrow")}</span></button></div><button class="btn block" id="w4" style="margin-top:16px">${L("تم", "Done")}</button>`);
  $("#w1", m.box).onclick = () => { try { V.A ? V.A.requestNotifications() : Notification.requestPermission(); } catch (e) {} }; $("#w2", m.box).onclick = () => { try { V.A && V.A.requestExactAlarm ? V.A.requestExactAlarm() : V.toast(L("مش مطلوب هنا", "Not needed here")); } catch (e) {} };
  if ($("#wOverlay", m.box)) $("#wOverlay", m.box).onclick = () => { try { if (V.A && V.A.openOverlaySettings) V.A.openOverlaySettings(); else V.toast(L("اسمح بصلاحية (الظهور فوق التطبيقات) من إعدادات التطبيق في الموبايل.", "Allow Display Over Other Apps in phone App Settings."), 3500); } catch(e){} };
  $("#w3", m.box).onclick = () => { try { V.A && V.A.openBatterySettings ? V.A.openBatterySettings() : V.toast(L("مش متاح هنا", "Not available here")); } catch (e) {} }; $("#w4", m.box).onclick = () => { m.close(); reschedule(); V.toast(L("اتجهّز الأذان", "Adhan scheduled")); };
}

/* ---------- azkar ---------- */
const Z = (t, n = 1, s = "") => ({t, n, s});
const AY = "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ";
const IKH = "قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ", FAL = "قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ ۝ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ", NAS = "قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ";
const BAQ = "آمَنَ الرَّسُولُ بِمَا أُنزِلَ إِلَيْهِ مِن رَّبِّهِ وَالْمُؤْمِنُونَ ۚ كُلٌّ آمَنَ بِاللَّهِ وَمَلَائِكَتِهِ وَكُتُبِهِ وَرُسُلِهِ لَا نُفَرِّقُ بَيْنَ أَحَدٍ مِّن رُّسُلِهِ ۚ وَقَالُوا سَمِعْنَا وَأَطَعْنَا ۖ غُفْرَانَكَ رَبَّنَا وَإِلَيْكَ الْمَصِيرُ ۝ لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا اكْتَسَبَتْ ۗ رَبَّنَا لَا تُؤَاخِذْنَا إِن نَّسِينَا أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَا إِصْرًا كَمَا حَمَلْتَهُ عَلَى الَّذِينَ مِن قَبْلِنَا ۚ رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِ ۖ وَاعْفُ عَنَّا وَاغْفِرْ لَنَا وَارْحَمْنَا ۚ أَنتَ مَوْلَانَا فَانصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ";
const TAHLIL = "لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ";
const daily = morning => [
  Z(AY, 1, L("البقرة ٢٥٥", "Al-Baqarah 255")), Z(IKH, 3, L("الإخلاص", "Al-Ikhlas")), Z(FAL, 3, L("الفلق", "Al-Falaq")), Z(NAS, 3, L("الناس", "An-Nas")),
  Z(morning ? "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ. رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذَا الْيَوْمِ وَخَيْرَ مَا بَعْدَهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذَا الْيَوْمِ وَشَرِّ مَا بَعْدَهُ، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ" : "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ. رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ"),
  Z(morning ? "اللَّهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ النُّشُورُ" : "اللَّهُمَّ بِكَ أَمْسَيْنَا وَبِكَ أَصْبَحْنَا وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ الْمَصِيرُ"),
  Z("اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ لَكَ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ", 1, L("سيد الاستغفار", "Sayyid al-Istighfar")),
  Z(morning ? "اللَّهُمَّ إِنِّي أَصْبَحْتُ أُشْهِدُكَ، وَأُشْهِدُ حَمَلَةَ عَرْشِكَ، وَمَلَائِكَتَكَ، وَجَمِيعَ خَلْقِكَ، أَنَّكَ أَنْتَ اللَّهُ لَا إِلَٰهَ إِلَّا أَنْتَ وَحْدَكَ لَا شَرِيكَ لَكَ، وَأَنَّ مُحَمَّدًا عَبْدُكَ وَرَسُولُكَ" : "اللَّهُمَّ إِنِّي أَمْسَيْتُ أُشْهِدُكَ، وَأُشْهِدُ حَمَلَةَ عَرْشِكَ، وَمَلَائِكَتَكَ، وَجَمِيعَ خَلْقِكَ، أَنَّكَ أَنْتَ اللَّهُ لَا إِلَٰهَ إِلَّا أَنْتَ وَحْدَكَ لَا شَرِيكَ لَكَ، وَأَنَّ مُحَمَّدًا عَبْدُكَ وَرَسُولُكَ", 4),
  Z(morning ? "اللَّهُمَّ مَا أَصْبَحَ بِي مِنْ نِعْمَةٍ أَوْ بِأَحَدٍ مِنْ خَلْقِكَ فَمِنْكَ وَحْدَكَ لَا شَرِيكَ لَكَ، فَلَكَ الْحَمْدُ وَلَكَ الشُّكْرُ" : "اللَّهُمَّ مَا أَمْسَى بِي مِنْ نِعْمَةٍ أَوْ بِأَحَدٍ مِنْ خَلْقِكَ فَمِنْكَ وَحْدَكَ لَا شَرِيكَ لَكَ، فَلَكَ الْحَمْدُ وَلَكَ الشُّكْرُ"),
  Z("اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَٰهَ إِلَّا أَنْتَ", 3),
  Z("اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْكُفْرِ وَالْفَقْرِ، وَأَعُوذُ بِكَ مِنْ عَذَابِ الْقَبْرِ، لَا إِلَٰهَ إِلَّا أَنْتَ", 3),
  Z("حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ", 7),
  Z("اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي دِينِي وَدُنْيَايَ وَأَهْلِي وَمَالِي، اللَّهُمَّ اسْتُرْ عَوْرَاتِي وَآمِنْ رَوْعَاتِي، اللَّهُمَّ احْفَظْنِي مِنْ بَيْنِ يَدَيَّ وَمِنْ خَلْفِي وَعَنْ يَمِينِي وَعَنْ شِمَالِي وَمِنْ فَوْقِي، وَأَعُوذُ بِعَظَمَتِكَ أَنْ أُغْتَالَ مِنْ تَحْتِي"),
  Z("يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ، وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ"),
  Z("بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ", 3),
  Z("رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا", 3),
  Z("أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ", 3, morning ? "" : L("يُقال مساءً", "evening")),
  Z("سُبْحَانَ اللَّهِ وَبِحَمْدِهِ", 100), Z(TAHLIL, 10), Z("أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ", 100), Z("اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ", 10)
];
const AZ = () => ({
  morning: {t: L("أذكار الصباح", "Morning azkar"), d: L("بعد الفجر حتى الضحى", "After Fajr until mid-morning"), list: daily(true)},
  evening: {t: L("أذكار المساء", "Evening azkar"), d: L("بعد العصر حتى المغرب وما بعده", "After Asr until after Maghrib"), list: daily(false)},
  after: {t: L("أذكار بعد الصلاة", "After prayer"), d: L("بعد كل فريضة", "After every obligatory prayer"), list: [Z("أَسْتَغْفِرُ اللَّهَ", 3), Z("اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ"), Z("لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، اللَّهُمَّ لَا مَانِعَ لِمَا أَعْطَيْتَ، وَلَا مُعْطِيَ لِمَا مَنَعْتَ، وَلَا يَنْفَعُ ذَا الْجَدِّ مِنْكَ الْجَدُّ"), Z("سُبْحَانَ اللَّهِ", 33), Z("الْحَمْدُ لِلَّهِ", 33), Z("اللَّهُ أَكْبَرُ", 33), Z(TAHLIL, 1, L("تمام المئة", "to complete one hundred")), Z(AY), Z(IKH + "\n" + FAL + "\n" + NAS, 1, L("بعد الفجر والمغرب ثلاثًا", "three times after Fajr & Maghrib"))]},
  sleep: {t: L("أذكار النوم", "Before sleep"), d: L("قبل أن تنام", "Before going to bed"), list: [Z(AY), Z(BAQ, 1, L("آخر آيتين من البقرة", "last two verses of Al-Baqarah")), Z(IKH + "\n" + FAL + "\n" + NAS, 3, L("اقرأها وانفث في كفيك وامسح جسدك", "recite, blow into your palms and wipe over your body")), Z("بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي، وَبِكَ أَرْفَعُهُ، فَإِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا، وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ"), Z("اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ", 3), Z("بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا"), Z("سُبْحَانَ اللَّهِ", 33), Z("الْحَمْدُ لِلَّهِ", 33), Z("اللَّهُ أَكْبَرُ", 34)]},
  wake: {t: L("الاستيقاظ ومواقف اليوم", "Waking & daily situations"), d: L("أدعية متنوعة", "Assorted supplications"), list: [Z("الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ", 1, L("عند الاستيقاظ", "on waking")), Z("أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ", 1, L("بعد الوضوء", "after wudu")), Z("بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ", 1, L("عند الخروج من البيت", "leaving home")), Z("بِسْمِ اللَّهِ وَلَجْنَا، وَبِسْمِ اللَّهِ خَرَجْنَا، وَعَلَى رَبِّنَا تَوَكَّلْنَا", 1, L("عند دخول البيت", "entering home")), Z("بِسْمِ اللَّهِ", 1, L("قبل الأكل", "before eating")), Z("الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ", 1, L("بعد الأكل", "after eating")), Z("اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ", 1, L("دخول المسجد", "entering the mosque")), Z("اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ", 1, L("الخروج من المسجد", "leaving the mosque")), Z("سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَى رَبِّنَا لَمُنقَلِبُونَ", 1, L("دعاء السفر", "travel")), Z("لَا إِلَٰهَ إِلَّا اللَّهُ الْعَظِيمُ الْحَلِيمُ، لَا إِلَٰهَ إِلَّا اللَّهُ رَبُّ الْعَرْشِ الْعَظِيمِ، لَا إِلَٰهَ إِلَّا اللَّهُ رَبُّ السَّمَاوَاتِ وَرَبُّ الْأَرْضِ وَرَبُّ الْعَرْشِ الْكَرِيمِ", 1, L("عند الكرب", "in distress")), Z("اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ، وَضَلَعِ الدَّيْنِ وَغَلَبَةِ الرِّجَالِ", 1, L("للهم والحزن", "for worry & sadness")), Z("رَبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا", 1, L("للوالدين", "for parents")), Z("رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ", 1)]}
});
function azkarHome(page) {
  const a = AZ(), ks = Object.keys(a);
  page.innerHTML = V.head(L("الأذكار", "AZKAR"), L("اختار الأذكار", "Choose azkar"), "") + `<div class="list">${ks.map((k, i) => V.tile(pad(i), a[k].t, a[k].d, `data-k="${k}"`)).join("")}</div>`;
  $$(".tile", page).forEach(b => b.onclick = () => V.render(p => azkarList(p, b.dataset.k)));
}
function azkarList(page, k) {
  const cat = AZ()[k], counts = cat.list.map(z => z.n); const total = () => counts.reduce((a, b) => a + b, 0), all = cat.list.reduce((a, z) => a + z.n, 0);
  page.innerHTML = V.head(L("أذكار", "AZKAR"), cat.t, cat.d) + `<div class="prog"><i id="zp" style="width:0"></i></div><p class="small mut">${L("اضغط على الذكر لتعدّه.", "Tap a dhikr to count it.")}</p><div id="zl">${cat.list.map((z, i) => `<div class="zk" data-i="${i}"><div class="tx">${esc(z.t).replace(/\n/g, "<br>")}</div><div class="cnt"><span class="small mut">${esc(z.s || "")}</span><span class="n" id="zn${i}">${V.num(z.n)}</span></div></div>`).join("")}</div><button class="btn line block" id="zr" style="margin-top:16px">${V.ico("refresh")} ${L("إعادة العدّ", "Reset")}</button>`;
  $$(".zk", page).forEach(el => el.onclick = () => { const i = +el.dataset.i; if (counts[i] <= 0) return; counts[i]--; $("#zn" + i, page).textContent = V.num(counts[i]); try { navigator.vibrate && navigator.vibrate(counts[i] === 0 ? 60 : 12); } catch (e) {} if (counts[i] === 0) { el.classList.add("done"); const nx = $$(".zk", page).find((e, j) => j > i && counts[j] > 0); if (nx) nx.scrollIntoView({behavior: "smooth", block: "center"}); } $("#zp", page).style.width = ((all - total()) / all * 100) + "%"; });
  $("#zr", page).onclick = () => V.render(p => azkarList(p, k), {push: false});
}

/* ---------- Quran ---------- */
const SURAHS = ["الفاتحة","البقرة","آل عمران","النساء","المائدة","الأنعام","الأعراف","الأنفال","التوبة","يونس","هود","يوسف","الرعد","إبراهيم","الحجر","النحل","الإسراء","الكهف","مريم","طه","الأنبياء","الحج","المؤمنون","النور","الفرقان","الشعراء","النمل","القصص","العنكبوت","الروم","لقمان","السجدة","الأحزاب","سبأ","فاطر","يس","الصافات","ص","الزمر","غافر","فصلت","الشورى","الزخرف","الدخان","الجاثية","الأحقاف","محمد","الفتح","الحجرات","ق","الذاريات","الطور","النجم","القمر","الرحمن","الواقعة","الحديد","المجادلة","الحشر","الممتحنة","الصف","الجمعة","المنافقون","التغابن","الطلاق","التحريم","الملك","القلم","الحاقة","المعارج","نوح","الجن","المزمل","المدثر","القيامة","الإنسان","المرسلات","النبأ","النازعات","عبس","التكوير","الانفطار","المطففين","الانشقاق","البروج","الطارق","الأعلى","الغاشية","الفجر","البلد","الشمس","الليل","الضحى","الشرح","التين","العلق","القدر","البينة","الزلزلة","العاديات","القارعة","التكاثر","العصر","الهمزة","الفيل","قريش","الماعون","الكوثر","الكافرون","النصر","المسد","الإخلاص","الفلق","الناس"];
V.SURAH_COUNT = SURAHS.length;
function quranList(page) {
  const last = V.store.get("v_quran_last", null);
  page.innerHTML = V.head(L("القرآن الكريم", "THE QURAN"), L("المصحف", "Mushaf"), L("تحتاج إنترنت أول مرة لكل سورة، وبعدها بتتحفظ للقراءة.", "Internet is needed the first time per surah; it is cached afterwards.")) + (last ? `<button class="btn block" id="ql" style="margin:16px 0">${L("كمّل من", "Continue")}: ${SURAHS[last.s - 1]} — ${V.num(last.a)}</button>` : "") + `<input id="qs" placeholder="${L("ابحث عن سورة", "Search a surah")}"><div class="list" id="qL"></div>`;
  const draw = q => { const l = SURAHS.map((n, i) => [n, i + 1]).filter(([n, i]) => !q || n.includes(q) || String(i) === q); $("#qL", page).innerHTML = l.map(([n, i]) => V.tile(String(i).padStart(3, "0"), n, "", `data-s="${i}"`)).join(""); $$("#qL .tile", page).forEach(b => b.onclick = () => V.render(p => surah(p, +b.dataset.s))); };
  draw(""); $("#qs", page).oninput = e => draw(e.target.value.trim()); if ($("#ql", page)) $("#ql", page).onclick = () => V.render(p => surah(p, last.s));
}
async function loadSurah(n) {
  const ck = "q:" + n, c = V.store.get(ck, null); if (c) return c;
  const r = await fetch(`https://api.alquran.cloud/v1/surah/${n}/quran-uthmani`); if (!r.ok) throw new Error("net"); const j = await r.json(); const ay = j.data.ayahs.map(a => ({n: a.numberInSurah, g: a.number, t: a.text}));
  if (n !== 1 && n !== 9 && ay[0] && ay[0].t.startsWith("بِسْمِ")) ay[0].t = ay[0].t.split(" ").slice(4).join(" ");
  const out = {name: j.data.name, ayahs: ay}; try { V.store.set(ck, out); const idx = V.store.get("q:idx", []); idx.push(n); while (idx.length > 12) V.store.del("q:" + idx.shift()); V.store.set("q:idx", idx); } catch (e) {} return out;
}
function surah(page, n) {
  let size = V.store.get("v_qsize", 28), audio = null, playing = false;
  page.innerHTML = V.head(`${L("سورة", "SURAH")} ${V.num(n)}`, SURAHS[n - 1], "") + `<div id="qH"><div class="spin"></div></div>`;
  loadSurah(n).then(d => { const h = $("#qH", page); if (!h) return;
    const darkM = !!V.store.get("v_mushaf_dark", 0);
    h.innerHTML = `<div class="row" style="margin:10px 0;flex-wrap:wrap;gap:6px">
      <button class="btn sm" id="qPlay">${V.ico("play")} ${L("استمع", "Listen")}</button>
      <button class="btn line sm" id="qM">A−</button>
      <button class="btn line sm" id="qP">A+</button>
      <button class="btn line sm" id="qTheme">${darkM ? "☀️ مصحف" : "🌙 ليلي"}</button>
    </div>
    <div class="mushaf-page ${darkM ? "mushaf-dark" : ""}" id="mPage">
      <div class="mushaf-frame">
        <div class="mushaf-banner">
          <span>✦</span>
          <b>${esc(SURAHS[n - 1])}</b>
          <span>✦</span>
        </div>
        ${n !== 1 && n !== 9 ? `<div class="mushaf-bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</div>` : ""}
        <div class="mushaf-text" id="qT" style="font-size:${size}px">${d.ayahs.map(a => `<span data-i="${a.n}">${esc(a.t)} <span class="mushaf-num">﴿${V.num(a.n)}﴾</span></span>`).join(" ")}</div>
        <div class="mushaf-foot">${L("سورة رقم", "Surah")} ${V.num(n)} · ${V.num(d.ayahs.length)} ${L("آية", "Ayahs")}</div>
      </div>
    </div>
    <div class="row" style="margin:18px 0">${n > 1 ? `<button class="btn line" id="qPr">${L("السورة السابقة", "Previous")}</button>` : ""}${n < 114 ? `<button class="btn" id="qNx">${L("السورة التالية", "Next")}</button>` : ""}</div>
    <button class="btn line block" id="qEx">${V.ico("sparkle")} ${L("اشرح لي آية (بالذكاء الاصطناعي)", "Explain a verse (AI)")}</button>`;
    $("#qM", h).onclick = () => { size = Math.max(18, size - 3); V.store.set("v_qsize", size); $("#qT", h).style.fontSize = size + "px"; }; $("#qP", h).onclick = () => { size = Math.min(48, size + 3); V.store.set("v_qsize", size); $("#qT", h).style.fontSize = size + "px"; };
    $$("#qT [data-i]", h).forEach(sp => sp.onclick = () => V.store.set("v_quran_last", {s: n, a: +sp.dataset.i}));
    const stop = () => { playing = false; if (audio) { audio.pause(); audio = null; } const pb = $("#qPlay", h); if (pb) pb.innerHTML = `${V.ico("play")} ${L("استمع", "Listen")}`; $$("#qT span[data-i]", h).forEach(x => x.style.background = "none"); };
    $("#qPlay", h).onclick = async () => { if (playing) return stop(); playing = true; $("#qPlay", h).innerHTML = `${V.ico("pause")} ${L("إيقاف", "Stop")}`; const last = V.store.get("v_quran_last", null); const start = last && last.s === n ? last.a - 1 : 0;
      for (let i = start; i < d.ayahs.length && playing; i++) { const a = d.ayahs[i], sp = $(`#qT [data-i="${a.n}"]`, h); if (sp) { sp.style.background = "#333"; sp.scrollIntoView({behavior: "smooth", block: "center"}); } V.store.set("v_quran_last", {s: n, a: a.n});
        await new Promise(res => { audio = new Audio(`https://cdn.islamic.network/quran/audio/128/ar.alafasy/${a.g}.mp3`); audio.onended = res; audio.onerror = () => { playing = false; V.toast(L("تعذر تشغيل الصوت (محتاج إنترنت)", "Could not play audio (internet needed)")); res(); }; audio.play().catch(() => { playing = false; res(); }); }); if (sp) sp.style.background = "none"; } stop(); };
    if ($("#qPr", h)) $("#qPr", h).onclick = () => { stop(); V.render(p => surah(p, n - 1), {push: false}); }; if ($("#qNx", h)) $("#qNx", h).onclick = () => { stop(); V.render(p => surah(p, n + 1), {push: false}); };
    if ($("#qTheme", h)) $("#qTheme", h).onclick = () => { const nxt = !V.store.get("v_mushaf_dark", 0); V.store.set("v_mushaf_dark", nxt ? 1 : 0); $("#mPage", h).classList.toggle("mushaf-dark", nxt); $("#qTheme", h).textContent = nxt ? "☀️ مصحف" : "🌙 ليلي"; };
    $("#qEx", h).onclick = () => { const l = V.store.get("v_quran_last", null); const an = l && l.s === n ? l.a : 1; V.render(p => V.chatUI(p, {mode: "islamic", kicker: L("تفسير ميسّر", "SIMPLE EXPLANATION"), title: `${SURAHS[n - 1]} — ${V.num(an)}`, first: L(`اشرح لي معنى الآية ${an} من سورة ${SURAHS[n - 1]} بإيجاز ومن تفسير معتمد مشهور، ولا تفتِ.`, `Briefly explain the meaning of verse ${an} of Surah ${SURAHS[n - 1]} based on a well-known tafsir. Do not issue rulings.`)})); };
    V.onBack = () => { stop(); V.onBack = null; return false; };
  }).catch(() => { const h = $("#qH", page); if (h) h.innerHTML = `<div class="note">${L("تعذر تحميل السورة. اتأكد من الإنترنت وجرّب تاني.", "Could not load the surah. Check your internet and retry.")}</div><button class="btn" id="rt">${L("حاول تاني", "Try again")}</button>`; if ($("#rt")) $("#rt").onclick = () => V.render(p => surah(p, n), {push: false}); });
}

/* ---------- qibla ---------- */
function qibla(page) {
  const c = cfg(); if (!c.city) return pickCity(page, () => V.render(qibla, {push: false}));
  const φ1 = rad(c.city.lat), φ2 = rad(21.4225), dl = rad(39.8262 - c.city.lng); const bearing = fix(deg(Math.atan2(Math.sin(dl) * Math.cos(φ2), Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(dl))), 360);
  page.innerHTML = V.head(L("القبلة", "QIBLA"), `${V.num(Math.round(bearing))}°`, `${L("من الشمال باتجاه عقارب الساعة — ", "clockwise from North — ")}${c.city.name}`) + `<div class="hero" style="text-align:center"><div id="cmp" style="width:min(78vw,320px);height:min(78vw,320px);margin:10px auto;border:2px solid #fff;border-radius:50%;position:relative"><div id="nrth" style="position:absolute;inset:0"><span style="position:absolute;top:8px;left:50%;transform:translateX(-50%);font-weight:800">N</span></div><div id="arw" style="position:absolute;inset:0;transition:transform .15s"><div style="position:absolute;left:50%;top:14%;width:0;height:0;border-left:14px solid transparent;border-right:14px solid transparent;border-bottom:60px solid #fff;transform:translateX(-50%)"></div><div style="position:absolute;left:50%;top:14%;bottom:50%;width:2px;background:#fff;transform:translateX(-50%)"></div></div></div><p class="sub" id="cmpMsg">${L("اضغط تفعيل البوصلة ثم لفّ الموبايل لحد ما السهم يبقى لفوق.", "Tap enable compass, then rotate until the arrow points up.")}</p><button class="btn" id="cmpOn">${L("تفعيل البوصلة", "Enable compass")}</button></div><div class="note">${L("للدقة ابعد عن المعادن والمغناطيس وعايز تعمل معايرة بحركة ٨. لو البوصلة مش بتشتغل استخدم زاوية الاتجاه بالأعلى مع بوصلة خارجية.", "For accuracy stay away from metal and magnets and calibrate with a figure-8. If the compass doesn't work, use the bearing above with an external compass.")}</div>`;
  let on = false; const handler = e => { let h = null; if (typeof e.webkitCompassHeading === "number") h = e.webkitCompassHeading; else if (e.alpha != null && (e.absolute || e.type === "deviceorientationabsolute")) h = fix(360 - e.alpha, 360); if (h == null) return; const a = $("#arw"); if (!a) { removeEventListener("deviceorientationabsolute", handler, true); removeEventListener("deviceorientation", handler, true); return; } a.style.transform = `rotate(${bearing - h}deg)`; $("#nrth").style.transform = `rotate(${-h}deg)`; $("#cmpMsg").textContent = Math.abs(fix(bearing - h + 180, 360) - 180) < 5 ? L("أنت في اتجاه القبلة", "You are facing the Qibla") : ""; };
  $("#cmpOn", page).onclick = async () => { try { if (typeof DeviceOrientationEvent !== "undefined" && DeviceOrientationEvent.requestPermission) { const r = await DeviceOrientationEvent.requestPermission(); if (r !== "granted") return; } } catch (e) {} if (!on) { on = true; addEventListener("deviceorientationabsolute", handler, true); addEventListener("deviceorientation", handler, true); } $("#cmpOn").style.display = "none"; };
}

/* ---------- tasbeeh ---------- */
function tasbeeh(page) {
  const presets = [["سُبْحَانَ اللَّهِ", 33], ["الْحَمْدُ لِلَّهِ", 33], ["اللَّهُ أَكْبَرُ", 34], ["لَا إِلَٰهَ إِلَّا اللَّهُ", 100], ["أَسْتَغْفِرُ اللَّهَ", 100], ["اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ", 100], ["لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ", 100]];
  let p = 0, n = 0, tot = V.store.get("v_tasb_total", 0);
  page.innerHTML = V.head(L("السبحة", "TASBEEH"), L("عدّاد الذكر", "Dhikr counter"), "") + `<div class="chips" id="tp" style="margin-top:14px">${presets.map((x, i) => `<button class="chip ${i === 0 ? "on" : ""}" data-i="${i}">${x[0].replace(/[\u064B-\u065F\u0670]/g, "")}</button>`).join("")}</div><div class="hero" style="text-align:center;margin-top:16px"><div class="ayah" id="tx" style="text-align:center">${presets[0][0]}</div><button id="tb" style="width:min(64vw,240px);height:min(64vw,240px);border:2px solid #fff;border-radius:50%;margin:10px auto;display:block;font-size:72px;font-weight:800;font-variant-numeric:tabular-nums"><span id="tn">0</span></button><p class="sub">${L("الهدف", "Target")}: <b id="tt">${V.num(presets[0][1])}</b> · ${L("الإجمالي", "Total")}: <b id="ta">${V.num(tot)}</b></p><button class="btn line sm" id="tr">${V.ico("refresh")} ${L("تصفير", "Reset")}</button></div>`;
  const upd = () => { $("#tn", page).textContent = V.num(n); $("#tt", page).textContent = V.num(presets[p][1]); $("#ta", page).textContent = V.num(tot); $("#tx", page).textContent = presets[p][0]; };
  $$("#tp .chip", page).forEach(b => b.onclick = () => { p = +b.dataset.i; n = 0; $$("#tp .chip", page).forEach(x => x.classList.toggle("on", x === b)); upd(); });
  $("#tb", page).onclick = () => { n++; tot++; V.store.set("v_tasb_total", tot); try { navigator.vibrate && navigator.vibrate(n >= presets[p][1] ? [80, 40, 80] : 10); } catch (e) {} if (n >= presets[p][1]) { window.SFX && SFX.ding(); n = 0; } upd(); }; $("#tr", page).onclick = () => { n = 0; upd(); };
}

/* ---------- Hijri calendar ---------- */
const HM = ["محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"], HME = ["Muharram", "Safar", "Rabi' I", "Rabi' II", "Jumada I", "Jumada II", "Rajab", "Sha'ban", "Ramadan", "Shawwal", "Dhul-Qi'dah", "Dhul-Hijjah"];
const hf = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", {day: "numeric", month: "numeric", year: "numeric"});
const hijri = d => { const o = {}; hf.formatToParts(d).forEach(p => { if (p.type !== "literal") o[p.type] = parseInt(p.value, 10); }); return o; };
function calendar(page) {
  const now = new Date(), h = hijri(now);
  const OCC = [[1, 1, "رأس السنة الهجرية", "Islamic New Year"], [1, 10, "يوم عاشوراء", "Day of Ashura"], [3, 12, "المولد النبوي (ذكرى)", "Mawlid (remembrance)"], [7, 27, "ذكرى الإسراء والمعراج", "Isra' & Mi'raj remembrance"], [8, 15, "ليلة النصف من شعبان", "Mid-Sha'ban"], [9, 1, "أول رمضان", "First of Ramadan"], [10, 1, "عيد الفطر", "Eid al-Fitr"], [12, 9, "يوم عرفة", "Day of Arafah"], [12, 10, "عيد الأضحى", "Eid al-Adha"]];
  const found = []; for (let i = 0; i < 400; i++) { const d = new Date(now.getTime() + i * 86400000), x = hijri(d); OCC.forEach(o => { if (x.month === o[0] && x.day === o[1]) found.push({d, i, t: V.lang === "en" ? o[3] : o[2]}); }); }
  found.sort((a, b) => a.i - b.i);
  const mname = m => V.lang === "en" ? HME[m - 1] : HM[m - 1];
  let first = new Date(now); for (let i = 0; i < 31; i++) { if (hijri(first).day === 1) break; first = new Date(first.getTime() - 86400000); }
  const cells = []; for (let i = 0; i < 30; i++) { const d = new Date(first.getTime() + i * 86400000), x = hijri(d); if (x.month !== hijri(first).month) break; cells.push({d, x}); }
  const dn = new Intl.DateTimeFormat(V.lang === "en" ? "en-GB" : "ar-EG", {weekday: "long", day: "numeric", month: "long", year: "numeric"});
  page.innerHTML = V.head(L("التقويم", "CALENDAR"), `${V.num(h.day)} ${mname(h.month)} ${V.num(h.year)}`, dn.format(now)) +
    `<div class="box" style="margin-top:16px"><div class="kicker">${mname(hijri(first).month)} ${V.num(hijri(first).year)}</div><div style="display:grid;grid-template-columns:repeat(7,1fr);gap:0;margin-top:8px">${cells.map(c => `<div style="border:1px solid ${c.x.day === h.day ? "#fff" : "#2a2a2a"};padding:10px 0;text-align:center;${c.x.day === h.day ? "background:#fff;color:#000;font-weight:800" : ""}"><div style="font-size:16px">${V.num(c.x.day)}</div><div class="small mut" style="font-size:10px;${c.x.day === h.day ? "color:#333" : ""}">${c.d.getDate()}</div></div>`).join("")}</div></div>
    <h2 style="margin-top:22px">${L("المناسبات القادمة", "Upcoming occasions")}</h2><div class="list">${found.slice(0, 7).map((f, i) => V.tile(pad(i), f.t, `${new Intl.DateTimeFormat(V.lang === "en" ? "en-GB" : "ar-EG", {weekday: "long", day: "numeric", month: "long"}).format(f.d)} · ${f.i === 0 ? L("النهارده", "today") : L(`بعد ${V.num(f.i)} يوم`, `in ${f.i} days`)}`)).join("")}</div>
    <div class="note">${L("ليلة القدر تُطلب في الوتر من العشر الأواخر من رمضان. الأيام البيض ١٣ و١٤ و١٥ من كل شهر هجري، ويُستحب صيام الاثنين والخميس.", "Laylat al-Qadr is sought in the odd nights of Ramadan's last ten. The white days are the 13th–15th of each Hijri month; Monday and Thursday fasting is recommended.")}</div><p class="small mut">${L("التقويم المعتمد هنا أم القرى، وبداية الشهور في بلدك تُحدَّد برؤية الهلال وقد تختلف يومًا.", "This uses the Umm al-Qura calendar; month starts in your country follow moon sighting and may differ by a day.")}</p>`;
}

/* ---------- names of Allah ---------- */
const NAMES = "الله|الاسم الأعظم؛ المعبود بحق|الرحمن|واسع الرحمة بجميع خلقه|الرحيم|الرحيم بالمؤمنين|الملك|المتصرف في ملكه|القدوس|المنزّه عن كل نقص|السلام|السالم من كل عيب|المؤمن|مانح الأمن ومصدّق وعده|المهيمن|الرقيب الحافظ|العزيز|الغالب الذي لا يُغلب|الجبار|القاهر الذي يجبر الكسير|المتكبر|المتعالي عن صفات الخلق|الخالق|المقدّر للأشياء|البارئ|المنشئ المبدع|المصور|مصوّر المخلوقات كما شاء|الغفار|كثير المغفرة|القهار|الغالب لكل شيء|الوهاب|كثير العطاء بلا مقابل|الرزاق|المتكفل بأرزاق العباد|الفتاح|فاتح أبواب الرحمة والرزق|العليم|الذي أحاط علمه بكل شيء|القابض|يقبض ما يشاء بحكمته|الباسط|يبسط الرزق لمن يشاء|الخافض|يخفض من يشاء|الرافع|يرفع من يشاء|المعز|يُعز من يشاء|المذل|يُذل من يشاء|السميع|يسمع كل صوت|البصير|يرى كل شيء|الحكم|الفاصل بين الخلق بالعدل|العدل|المنزّه عن الظلم|اللطيف|الرفيق بعباده الخبير بدقائق الأمور|الخبير|العالم ببواطن الأمور|الحليم|لا يعجل بالعقوبة|العظيم|ذو العظمة والجلال|الغفور|كثير الغفران|الشكور|يجازي القليل بالكثير|العلي|المتعالي فوق خلقه|الكبير|العظيم الشأن|الحفيظ|الحافظ لكل شيء|المقيت|معطي الأقوات|الحسيب|الكافي والمحاسب|الجليل|ذو الجلال والعظمة|الكريم|كثير الخير والعطاء|الرقيب|المراقب لكل شيء|المجيب|يجيب دعوة الداعي|الواسع|واسع العلم والرحمة|الحكيم|يضع الأمور في مواضعها|الودود|المحب لعباده الصالحين|المجيد|ذو المجد والكرم|الباعث|يبعث الخلق يوم القيامة|الشهيد|المطّلع على كل شيء|الحق|الثابت الموجود حقًا|الوكيل|الكفيل بأمور عباده|القوي|صاحب القوة الكاملة|المتين|شديد القوة|الولي|الناصر المتولي لأمور عباده|الحميد|المستحق للحمد|المحصي|يحصي كل شيء|المبدئ|يبدأ الخلق|المعيد|يعيد الخلق|المحيي|يهب الحياة|المميت|يقدّر الموت|الحي|ذو الحياة الكاملة|القيوم|القائم بنفسه المقيم لغيره|الواجد|الذي لا يعوزه شيء|الماجد|ذو المجد|الواحد|الفرد في ذاته وصفاته|الأحد|الذي لا شبيه له|الصمد|الذي تُقصد إليه الحوائج|القادر|ذو القدرة|المقتدر|بالغ القدرة|المقدم|يقدّم من يشاء|المؤخر|يؤخر من يشاء|الأول|الذي ليس قبله شيء|الآخر|الذي ليس بعده شيء|الظاهر|الظاهر فوق كل شيء|الباطن|القريب المحتجب عن الأبصار|الوالي|المتصرف في الخلق|المتعالي|المنزّه عن صفات الخلق|البر|المحسن إلى عباده|التواب|يقبل توبة التائبين|المنتقم|ينتقم من الظالمين بعدله|العفو|يمحو الذنوب|الرؤوف|شديد الرحمة|مالك الملك|المتصرف في الملك كله|ذو الجلال والإكرام|صاحب العظمة والفضل|المقسط|العادل|الجامع|يجمع الخلق ليوم القيامة|الغني|المستغني عن كل شيء|المغني|يغني من يشاء|المانع|يمنع ما يشاء بحكمته|الضار|يقدّر الضر بحكمته|النافع|يقدّر النفع|النور|منوّر السماوات والأرض|الهادي|يهدي من يشاء|البديع|مبدع الخلق على غير مثال|الباقي|الدائم الذي لا يفنى|الوارث|الباقي بعد فناء الخلق|الرشيد|الهادي إلى الصواب|الصبور|الذي لا يعاجل بالعقوبة".split("|");
function names(page) {
  const list = []; for (let i = 0; i < NAMES.length; i += 2) list.push([NAMES[i], NAMES[i + 1]]);
  page.innerHTML = V.head(L("الأسماء الحسنى", "NAMES OF ALLAH"), L("الأسماء الحسنى", "The Beautiful Names"), L("قائمة مشهورة، وقد تختلف بعض الأسماء بين القوائم.", "A well-known list; a few names differ between lists.")) + `<div class="list">${list.map((n, i) => V.tile(String(i + 1).padStart(3, "0"), n[0], n[1])).join("")}</div>`;
}

/* ---------- learn prayer ---------- */
function learnPrayer(page) {
  const sec = (t, items) => `<div class="box" style="margin-top:16px"><div class="kicker">${t}</div><div class="prose"><ul>${items.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div></div>`;
  page.innerHTML = V.head(L("تعلّم", "LEARN"), L("الوضوء والصلاة", "Wudu & prayer"), L("ملخص مبسط، وللتفاصيل والخلافات الفقهية ارجع لأهل العلم.", "A simple summary; for details and differences consult scholars.")) +
    sec(L("خطوات الوضوء", "Steps of wudu"), ["النية والتسمية: بسم الله", "غسل الكفين ثلاثًا", "المضمضة والاستنشاق ثلاثًا", "غسل الوجه ثلاثًا", "غسل اليدين إلى المرفقين ثلاثًا (اليمنى ثم اليسرى)", "مسح الرأس مرة واحدة ثم الأذنين", "غسل الرجلين إلى الكعبين ثلاثًا (اليمنى ثم اليسرى)", "الدعاء بعد الوضوء: أشهد أن لا إله إلا الله وحده لا شريك له وأشهد أن محمدًا عبده ورسوله"]) +
    sec(L("خطوات الصلاة", "Steps of the prayer"), ["استقبال القبلة والنية", "تكبيرة الإحرام: الله أكبر", "دعاء الاستفتاح (سنة)", "الاستعاذة والبسملة ثم سورة الفاتحة", "قراءة ما تيسر من القرآن في الأوليين", "الركوع: سبحان ربي العظيم (ثلاثًا)", "الرفع: سمع الله لمن حمده، ربنا ولك الحمد", "السجود: سبحان ربي الأعلى (ثلاثًا)", "الجلوس بين السجدتين: رب اغفر لي", "السجدة الثانية ثم القيام للركعة التالية", "التشهد الأول بعد الركعتين في الثلاثية والرباعية", "التشهد الأخير والصلاة الإبراهيمية والدعاء", "التسليم يمينًا ويسارًا: السلام عليكم ورحمة الله"]) +
    sec(L("عدد الركعات", "Number of rak'ahs"), ["الفجر: ركعتان", "الظهر: أربع ركعات", "العصر: أربع ركعات", "المغرب: ثلاث ركعات", "العشاء: أربع ركعات", "الجمعة: ركعتان بعد خطبتين", "الوتر: ركعة فأكثر بعد العشاء"]) +
    sec(L("السنن الرواتب (١٢ ركعة)", "Rawatib sunnah (12)"), ["ركعتان قبل الفجر", "أربع ركعات قبل الظهر (ركعتان وركعتان)", "ركعتان بعد الظهر", "ركعتان بعد المغرب", "ركعتان بعد العشاء"]);
}

/* ---------- courses + ask ---------- */
function courses(page) {
  const topics = [["السيرة النبوية", "The Prophet's Seerah"], ["قصص الأنبياء", "Stories of the Prophets"], ["أركان الإسلام والإيمان", "Pillars of Islam & Iman"], ["العقيدة المبسّطة", "Simplified Creed"], ["الفقه الميسّر: العبادات", "Easy Fiqh: Worship"], ["التجويد للمبتدئين", "Tajweed for Beginners"], ["الأخلاق والآداب في الإسلام", "Islamic Manners & Ethics"], ["تاريخ الخلفاء الراشدين", "The Rightly-Guided Caliphs"], ["أسماء الله الحسنى ومعانيها", "Names of Allah & Meanings"], ["علوم القرآن مبدئيًا", "Intro to Quranic Sciences"]];
  page.innerHTML = V.head(L("كورسات", "COURSES"), L("كورسات إسلامية", "Islamic courses"), L("دروس منظمة واختبارات إتقان وشهادة تقدير.", "Structured lessons, mastery tests and a certificate.")) + `<div class="list">${topics.map((t, i) => V.tile(pad(i), V.lang === "en" ? t[1] : t[0], "", `data-i="${i}"`)).join("")}</div>`;
  $$(".tile", page).forEach(b => b.onclick = () => { const t = topics[+b.dataset.i]; V.course.open({track: "islamic", topic: V.lang === "en" ? t[1] : t[0], title: V.lang === "en" ? t[1] : t[0], lang: V.lang, kicker: L("كورس إسلامي", "ISLAMIC COURSE")}); });
}
function ask(page) { V.chatUI(page, {mode: "islamic", kicker: L("اسأل", "ASK"), title: L("مساعد الأسئلة الدينية", "Religious questions helper"), note: L("للأسئلة العامة فقط. في الفتاوى الخاصة ارجع لعالم أو دار الإفتاء.", "General questions only. For personal rulings consult a scholar or a fatwa authority.")}); }
})();
