/* VOLTAGE EDU AI 4.0 — Interactive 3D Rotating Planet Earth (World Curricula + Cultural Tourism Picker) */
(() => {
const {$, $$, L, esc} = V;

/* Rich world catalog with coordinates, flags, speech locales, and landmarks */
V.WORLD = [
  {id: "EG", flag: "🇪🇬", ar: "مصر", en: "Egypt", lat: 26.8, lng: 30.8, lang: "ar-EG", landmark: "الأهرامات وأبو الهول", lmEn: "Great Pyramids & Sphinx", col: "#ffd166"},
  {id: "SA", flag: "🇸🇦", ar: "السعودية", en: "Saudi Arabia", lat: 24.0, lng: 45.0, lang: "ar-SA", landmark: "العُلا وبرج المملكة", lmEn: "AlUla & Kingdom Tower", col: "#22f5a0"},
  {id: "AE", flag: "🇦🇪", ar: "الإمارات", en: "UAE", lat: 24.3, lng: 54.4, lang: "ar-AE", landmark: "برج خليفة ومتحف المستقبل", lmEn: "Burj Khalifa & Museum", col: "#00f0ff"},
  {id: "KW", flag: "🇰🇼", ar: "الكويت", en: "Kuwait", lat: 29.3, lng: 47.5, lang: "ar-KW", landmark: "أبراج الكويت", lmEn: "Kuwait Towers", col: "#38bdf8"},
  {id: "QA", flag: "🇶🇦", ar: "قطر", en: "Qatar", lat: 25.3, lng: 51.2, lang: "ar-QA", landmark: "متحف الفن الإسلامي", lmEn: "Museum of Islamic Art", col: "#ff2e97"},
  {id: "BH", flag: "🇧🇭", ar: "البحرين", en: "Bahrain", lat: 26.0, lng: 50.5, lang: "ar-BH", landmark: "قلعة البحرين", lmEn: "Bahrain Fort", col: "#fb7185"},
  {id: "OM", flag: "🇴🇲", ar: "عُمان", en: "Oman", lat: 21.5, lng: 55.9, lang: "ar-OM", landmark: "جامع السلطان قابوس", lmEn: "Sultan Qaboos Mosque", col: "#4ade80"},
  {id: "JO", flag: "🇯🇴", ar: "الأردن", en: "Jordan", lat: 31.2, lng: 36.5, lang: "ar-JO", landmark: "البتراء الوردية", lmEn: "Petra", col: "#f97316"},
  {id: "PS", flag: "🇵🇸", ar: "فلسطين", en: "Palestine", lat: 31.9, lng: 35.2, lang: "ar-PS", landmark: "قبة الصخرة والمسجد الأقصى", lmEn: "Dome of the Rock", col: "#22f5a0"},
  {id: "IQ", flag: "🇮🇶", ar: "العراق", en: "Iraq", lat: 33.2, lng: 43.7, lang: "ar-IQ", landmark: "بوابة عشتار وملوية سامراء", lmEn: "Ishtar Gate & Samarra", col: "#fbbf24"},
  {id: "LB", flag: "🇱🇧", ar: "لبنان", en: "Lebanon", lat: 33.9, lng: 35.8, lang: "ar-LB", landmark: "قلعة بعلبك وصخرة الروشة", lmEn: "Baalbek & Raouche", col: "#f43f5e"},
  {id: "SY", flag: "🇸🇾", ar: "سوريا", en: "Syria", lat: 34.8, lng: 38.9, lang: "ar-SY", landmark: "الجامع الأموي وقلعة حلب", lmEn: "Umayyad Mosque", col: "#34d399"},
  {id: "MA", flag: "🇲🇦", ar: "المغرب", en: "Morocco", lat: 31.8, lng: -7.1, lang: "ar-MA", landmark: "مسجد الحسن الثاني ومراكش", lmEn: "Hassan II Mosque", col: "#ef4444"},
  {id: "DZ", flag: "🇩🇿", ar: "الجزائر", en: "Algeria", lat: 28.0, lng: 1.7, lang: "ar-DZ", landmark: "مقام الشهيد والقصبة", lmEn: "Martyrs Memorial", col: "#22c55e"},
  {id: "TN", flag: "🇹🇳", ar: "تونس", en: "Tunisia", lat: 33.9, lng: 9.5, lang: "ar-TN", landmark: "آثار قرطاج وسيدي بوسعيد", lmEn: "Carthage & Sidi Bou Said", col: "#f87171"},
  {id: "LY", flag: "🇱🇾", ar: "ليبيا", en: "Libya", lat: 26.3, lng: 17.2, lang: "ar-LY", landmark: "لبدة الكبرى", lmEn: "Leptis Magna", col: "#38bdf8"},
  {id: "SD", flag: "🇸🇩", ar: "السودان", en: "Sudan", lat: 15.5, lng: 30.2, lang: "ar-SD", landmark: "أهرامات البجراوية", lmEn: "Meroe Pyramids", col: "#fbbf24"},
  {id: "YE", flag: "🇾🇪", ar: "اليمن", en: "Yemen", lat: 15.6, lng: 48.5, lang: "ar-YE", landmark: "صنعاء القديمة وشبام", lmEn: "Old Sanaa", col: "#f97316"},
  {id: "UK", flag: "🇬🇧", ar: "المملكة المتحدة", en: "United Kingdom", lat: 54.0, lng: -2.0, lang: "en-GB", landmark: "ساعة بيغ بن وجسر البرج", lmEn: "Big Ben & Tower Bridge", col: "#60a5fa"},
  {id: "US", flag: "🇺🇸", ar: "الولايات المتحدة", en: "United States", lat: 38.0, lng: -97.0, lang: "en-US", landmark: "تمثال الحرية", lmEn: "Statue of Liberty", col: "#38bdf8"},
  {id: "FR", flag: "🇫🇷", ar: "فرنسا", en: "France", lat: 46.2, lng: 2.2, lang: "fr-FR", landmark: "برج إيفل وقوس النصر", lmEn: "Eiffel Tower", col: "#818cf8"},
  {id: "DE", flag: "🇩🇪", ar: "ألمانيا", en: "Germany", lat: 51.2, lng: 10.4, lang: "de-DE", landmark: "بوابة براندنبورغ", lmEn: "Brandenburg Gate", col: "#fbbf24"},
  {id: "ES", flag: "🇪🇸", ar: "إسبانيا", en: "Spain", lat: 40.4, lng: -3.7, lang: "es-ES", landmark: "ساغرادا فاميليا والحمراء", lmEn: "Sagrada Familia", col: "#f43f5e"},
  {id: "IT", flag: "🇮🇹", ar: "إيطاليا", en: "Italy", lat: 42.5, lng: 12.6, lang: "it-IT", landmark: "الكولوسيوم وبرج بيزا", lmEn: "Colosseum & Pisa", col: "#34d399"},
  {id: "TR", flag: "🇹🇷", ar: "تركيا", en: "Turkey", lat: 39.0, lng: 35.2, lang: "tr-TR", landmark: "آيا صوفيا وكابادوكيا", lmEn: "Hagia Sophia", col: "#ef4444"},
  {id: "GR", flag: "🇬🇷", ar: "اليونان", en: "Greece", lat: 39.1, lng: 21.8, lang: "el-GR", landmark: "الأكروبوليس والبارثينون", lmEn: "Acropolis & Parthenon", col: "#38bdf8"},
  {id: "RU", flag: "🇷🇺", ar: "روسيا", en: "Russia", lat: 60.0, lng: 90.0, lang: "ru-RU", landmark: "كاتدرائية سانت باسيل والكرملين", lmEn: "St. Basil Cathedral", col: "#fb7185"},
  {id: "JP", flag: "🇯🇵", ar: "اليابان", en: "Japan", lat: 36.2, lng: 138.3, lang: "ja-JP", landmark: "جبل فوجي وبوابة توري", lmEn: "Mt. Fuji & Torii Gate", col: "#ff66c4"},
  {id: "CN", flag: "🇨🇳", ar: "الصين", en: "China", lat: 35.9, lng: 104.2, lang: "zh-CN", landmark: "سور الصين العظيم", lmEn: "Great Wall of China", col: "#f43f5e"},
  {id: "KR", flag: "🇰🇷", ar: "كوريا الجنوبية", en: "South Korea", lat: 36.5, lng: 127.8, lang: "ko-KR", landmark: "قصر غيونغبوك وبرج سيول", lmEn: "Gyeongbokgung Palace", col: "#60a5fa"},
  {id: "IN", flag: "🇮🇳", ar: "الهند", en: "India", lat: 20.6, lng: 78.9, lang: "hi-IN", landmark: "تاج محل", lmEn: "Taj Mahal", col: "#fb923c"},
  {id: "PK", flag: "🇵🇰", ar: "باكستان", en: "Pakistan", lat: 30.4, lng: 69.3, lang: "ur-PK", landmark: "مسجد بادشاهي", lmEn: "Badshahi Mosque", col: "#22c55e"},
  {id: "ID", flag: "🇮🇩", ar: "إندونيسيا", en: "Indonesia", lat: -2.5, lng: 118.0, lang: "id-ID", landmark: "معبد بوروبودور وبالي", lmEn: "Borobudur & Bali", col: "#ef4444"},
  {id: "MY", flag: "🇲🇾", ar: "ماليزيا", en: "Malaysia", lat: 4.2, lng: 101.9, lang: "ms-MY", landmark: "برجا بتروناس التوأم", lmEn: "Petronas Towers", col: "#38bdf8"},
  {id: "AU", flag: "🇦🇺", ar: "أستراليا", en: "Australia", lat: -25.3, lng: 133.8, lang: "en-AU", landmark: "دار أوبرا سيدني", lmEn: "Sydney Opera House", col: "#00f0ff"},
  {id: "BR", flag: "🇧🇷", ar: "البرازيل", en: "Brazil", lat: -14.2, lng: -51.9, lang: "pt-BR", landmark: "ريو دي جانيرو والغابات", lmEn: "Rio & Amazon", col: "#22f5a0"},
  {id: "CA", flag: "🇨🇦", ar: "كندا", en: "Canada", lat: 56.1, lng: -106.3, lang: "en-CA", landmark: "شلالات نياجرا وبرج CN", lmEn: "Niagara Falls & CN Tower", col: "#f87171"},
  {id: "MX", flag: "🇲🇽", ar: "المكسيك", en: "Mexico", lat: 23.6, lng: -102.5, lang: "es-MX", landmark: "أهرامات تشيتشن إيتزا", lmEn: "Chichen Itza", col: "#4ade80"},
  {id: "AR", flag: "🇦🇷", ar: "الأرجنتين", en: "Argentina", lat: -38.4, lng: -63.6, lang: "es-AR", landmark: "شلالات إجوازو وبوينس آيرس", lmEn: "Iguazu Falls", col: "#60a5fa"},
  {id: "ZA", flag: "🇿🇦", ar: "جنوب أفريقيا", en: "South Africa", lat: -30.6, lng: 22.9, lang: "en-ZA", landmark: "جبل الطاولة وكيب تاون", lmEn: "Table Mountain", col: "#fbbf24"},
  {id: "NG", flag: "🇳🇬", ar: "نيجيريا", en: "Nigeria", lat: 9.1, lng: 8.7, lang: "en-NG", landmark: "صخرة زوما وأبوجا", lmEn: "Zuma Rock", col: "#22c55e"},
  {id: "NL", flag: "🇳🇱", ar: "هولندا", en: "Netherlands", lat: 52.1, lng: 5.3, lang: "nl-NL", landmark: "طواحين الهواء وأمستردام", lmEn: "Amsterdam Windmills", col: "#fb923c"},
  {id: "SE", flag: "🇸🇪", ar: "السويد", en: "Sweden", lat: 60.1, lng: 18.6, lang: "sv-SE", landmark: "ستوكهولم والشفق القطبي", lmEn: "Stockholm & Aurora", col: "#38bdf8"},
  {id: "CH", flag: "🇨🇭", ar: "سويسرا", en: "Switzerland", lat: 46.8, lng: 8.2, lang: "de-CH", landmark: "جبال الألب وماترهورن", lmEn: "Matterhorn Alps", col: "#f43f5e"},
  {id: "PL", flag: "🇵🇱", ar: "بولندا", en: "Poland", lat: 51.9, lng: 19.1, lang: "pl-PL", landmark: "كراكوف وقلعة فافل", lmEn: "Wawel Castle", col: "#f87171"}
];

/* Auto-register any world country into D.countries so school.js works for the ENTIRE globe! */
const ST = (id, ar, en, grades) => ({id, ar, en, grades});
const GEN_GRADES = (a, b, preAr, preEn, p) => Array.from({length: b - a + 1}, (_, i) => {
  const n = a + i;
  return {id: `${p}${n}`, ar: `${preAr} ${n}`, en: `${preEn} ${n}`};
});
function ensureCountry(w) {
  if (!window.D) return null;
  let c = D.countries.find(x => x.id === w.id);
  if (!c) {
    c = {
      id: w.id,
      ar: w.ar,
      en: w.en,
      cur: [`منهج ${w.ar} التعليمي`, `${w.en} Curriculum`],
      stages: [
        ST("p", "المرحلة الابتدائية", "Primary", GEN_GRADES(1, 6, "الصف", "Grade", "p")),
        ST("m", "المرحلة الإعدادية / المتوسطة", "Middle School", GEN_GRADES(7, 9, "الصف", "Grade", "m")),
        ST("s", "المرحلة الثانوية", "Secondary / High School", GEN_GRADES(10, 12, "الصف", "Grade", "s"))
      ]
    };
    D.countries.push(c);
  }
  return c;
}
V.WORLD.forEach(ensureCountry);

/* Simplified continent polygons (lat, lng pairs) for authentic stylized Planet Earth */
const CONTINENTS = [
  // North America
  [[70,-165],[70,-125],[60,-95],[50,-60],[42,-70],[25,-80],[15,-85],[10,-80],[18,-105],[30,-115],[48,-125],[60,-150]],
  // South America
  [[10,-75],[5,-55],[-5,-35],[-15,-38],[-35,-58],[-52,-70],[-40,-74],[-18,-72],[0,-80]],
  // Africa
  [[35,-5],[36,10],[31,32],[12,44],[10,50],[-5,40],[-25,35],[-34,20],[-18,12],[5,10],[5,-10],[20,-17]],
  // Europe
  [[37,-9],[43,-2],[48,2],[55,8],[62,5],[70,28],[60,32],[50,35],[42,28],[38,22],[40,14],[44,8]],
  // Asia
  [[42,28],[55,40],[68,60],[72,110],[66,155],[52,140],[40,122],[22,118],[12,108],[2,102],[12,98],[22,88],[8,77],[25,60],[30,45],[36,36]],
  // Australia
  [[-12,130],[-14,142],[-25,152],[-37,148],[-35,118],[-22,114]],
  // Greenland
  [[62,-48],[74,-52],[82,-32],[74,-18],[65,-38]]
];


/* ── Big Full-Screen 3D Waving Flag Splash when tapping a country ── */
const FLAG_PAL = {
  EG: ["#ce1126", "#ffffff", "#000000"], SA: ["#006c35", "#006c35", "#006c35"],
  AE: ["#00732f", "#ffffff", "#000000"], KW: ["#007a3d", "#ffffff", "#ce1126"],
  QA: ["#8a1538", "#8a1538", "#8a1538"], BH: ["#ce1126", "#ce1126", "#ce1126"],
  OM: ["#db161b", "#ffffff", "#008000"], JO: ["#000000", "#ffffff", "#007a3d"],
  PS: ["#000000", "#ffffff", "#007a3d"], IQ: ["#ce1126", "#ffffff", "#000000"],
  LB: ["#ee161f", "#ffffff", "#ee161f"], SY: ["#ce1126", "#ffffff", "#000000"],
  MA: ["#c1272d", "#006233", "#c1272d"], DZ: ["#006233", "#ffffff", "#006233"],
  TN: ["#e70013", "#e70013", "#e70013"], LY: ["#e70013", "#000000", "#239e46"],
  SD: ["#d21034", "#ffffff", "#000000"], YE: ["#ce1126", "#ffffff", "#000000"],
  FR: ["#0055a4", "#ffffff", "#ef4135"], DE: ["#000000", "#dd0000", "#ffce00"],
  IT: ["#009246", "#ffffff", "#ce2b37"], ES: ["#aa151b", "#f1bf00", "#aa151b"],
  JP: ["#ffffff", "#bc002d", "#ffffff"], CN: ["#de2910", "#ffde00", "#de2910"],
  KR: ["#ffffff", "#cd2e3a", "#0047a0"], IN: ["#ff9933", "#ffffff", "#138808"],
  TR: ["#e30a17", "#e30a17", "#e30a17"], US: ["#b22234", "#ffffff", "#3c3b6e"],
  UK: ["#012169", "#c8102e", "#ffffff"], CA: ["#ff0000", "#ffffff", "#ff0000"],
  BR: ["#009c3b", "#ffdf00", "#002776"], AR: ["#74acdf", "#ffffff", "#74acdf"],
  MX: ["#006847", "#ffffff", "#ce1126"], AU: ["#00008b", "#ff0000", "#00008b"],
  RU: ["#ffffff", "#0039a6", "#d52b1e"], GR: ["#0d5eaf", "#ffffff", "#0d5eaf"],
  NL: ["#ae1c28", "#ffffff", "#21468b"], SE: ["#006aa7", "#fecc00", "#006aa7"],
  CH: ["#ff0000", "#ff0000", "#ffffff"], PL: ["#ffffff", "#dc143c", "#dc143c"],
  ZA: ["#007a4d", "#ffb612", "#de3831"], NG: ["#008751", "#ffffff", "#008751"],
  PK: ["#01411c", "#ffffff", "#01411c"], ID: ["#ff0000", "#ff0000", "#ffffff"],
  MY: ["#cc0001", "#ffffff", "#010066"]
};

function showWavingFlag(w, onSchool, onTour) {
  const old = document.getElementById("waveFlagOv");
  if (old) old.remove();
  const pal = FLAG_PAL[w.id] || ["#0055a4", "#ffffff", "#ef4135"];
  const isVert = ["FR", "IT", "NG"].includes(w.id);

  const ov = document.createElement("div");
  ov.id = "waveFlagOv";
  ov.style.cssText = "position:fixed;inset:0;z-index:200;background:radial-gradient(circle at 50% 42%,rgba(16,32,74,0.96),rgba(3,7,18,0.98));display:flex;flex-direction:column;align-items:center;justify-content:center;padding:18px;gap:14px;";
  ov.innerHTML = `
    <div style="font-size:13px;letter-spacing:2px;color:#7ef9ff;font-weight:800">🌍 ${esc(V.lang === "en" ? w.en : w.ar)}</div>
    <canvas id="wfCv" style="width:min(94vw,520px);height:min(46vh,300px);border-radius:18px;box-shadow:0 20px 50px rgba(0,0,0,0.6)"></canvas>
    <div style="text-align:center;color:#e2e8f0">
      <div style="font-size:26px;font-weight:900">${w.flag} ${esc(V.lang === "en" ? w.en : w.ar)}</div>
      <div style="font-size:14px;color:#94a3b8;margin-top:4px">🏛️ ${esc(V.lang === "en" ? w.lmEn : w.landmark)}</div>
    </div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:4px">
      <button class="btn" id="wfSchool">🎓 ${L("منهج الدولة", "Curriculum")}</button>
      <button class="btn gc-tour" id="wfTour">🕶️ ${L("جولة سياحية 3D", "3D Tour")}</button>
      <button class="btn line" id="wfClose">✖ ${L("إغلاق", "Close")}</button>
    </div>
  `;
  document.body.appendChild(ov);

  const cv = ov.querySelector("#wfCv");
  const g = cv.getContext("2d");
  const W = cv.width = 520, H = cv.height = 300;
  let running = true;
  const start = performance.now();

  const draw = now => {
    if (!running || !document.body.contains(cv)) return;
    const t = (now - start) * 0.004;
    g.clearRect(0, 0, W, H);

    // Flagpole
    const px = 44, fw = 420, fh = 220, fy = 36;
    g.fillStyle = "#94a3b8";
    g.fillRect(px - 8, 16, 10, H - 16);
    g.fillStyle = "#ffd166";
    g.beginPath(); g.arc(px - 3, 14, 9, 0, 6.283); g.fill();

    // Cloth slices waving in 3D wind!
    const slices = 70;
    const sw = fw / slices;
    for (let i = 0; i < slices; i++) {
      const u = i / slices;
      const amp = (12 + u * 12) * Math.sin(t + u * 5.2);
      const shade = Math.sin(t + u * 5.2 + 0.6) * 0.22;
      const sx = px + i * sw;
      const sy = fy + amp * 0.55;

      if (isVert) {
        g.fillStyle = u < 0.333 ? pal[0] : (u < 0.666 ? pal[1] : pal[2]);
        g.fillRect(sx, sy, sw + 1, fh);
      } else {
        const sh = fh / 3;
        g.fillStyle = pal[0]; g.fillRect(sx, sy, sw + 1, sh + 1);
        g.fillStyle = pal[1]; g.fillRect(sx, sy + sh, sw + 1, sh + 1);
        g.fillStyle = pal[2]; g.fillRect(sx, sy + sh * 2, sw + 1, sh + 1);
      }
      // Realistic fabric lighting & folds
      g.fillStyle = shade > 0 ? `rgba(255,255,255,${shade})` : `rgba(0,0,0,${-shade})`;
      g.fillRect(sx, sy, sw + 1, fh);
    }
    // Crisp big emoji emblem floating gently on flag center
    const midAmp = 18 * Math.sin(t + 2.6);
    g.save();
    g.font = "86px sans-serif";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.shadowColor = "rgba(0,0,0,0.45)"; g.shadowBlur = 12;
    g.fillText(w.flag, px + fw * 0.5, fy + fh * 0.5 + midAmp * 0.5);
    g.restore();

    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);

  const kill = () => { running = false; ov.remove(); };
  ov.querySelector("#wfClose").onclick = kill;
  ov.querySelector("#wfSchool").onclick = () => { kill(); onSchool && onSchool(); };
  ov.querySelector("#wfTour").onclick = () => { kill(); onTour && onTour(); };
}

V.openGlobe = (opts = {}) => {
  const mode = opts.mode || "school"; // "school" | "culture"
  V.render(page => {
    V.setTitle(mode === "culture" ? L("التعليم الثقافي", "Cultural Tourism") : L("مناهج العالم", "World Curricula"));

    let rotLng = -30; // Start facing Egypt/Arab World/Europe
    let rotLat = -22;
    let zoom = 1.0;
    let dragging = false, lastX = 0, lastY = 0, velLng = 0.08, velLat = 0;
    let targetLng = null, targetLat = null;
    let selected = V.WORLD.find(w => w.id === V.store.get("v_country", "EG")) || V.WORLD[0];
    let alive = true;
    let pinHits = [];

    page.classList.add("globe-page");
    page.innerHTML = `
      <div class="globe-hud-top">
        <div>
          <div class="kicker">${mode === "culture" ? L("جولة حول العالم 3D", "3D WORLD TOURISM") : L("كوكب المناهج العالمية", "GLOBAL CURRICULUM GLOBE")}</div>
          <h1 class="globe-title">${mode === "culture" ? L("التعليم الثقافي", "Cultural Education") : L("لف الكوكب واختار دولتك", "Spin the Earth & Pick")}</h1>
        </div>
        <div class="globe-search-wrap">
          <input id="glSearch" placeholder="${L("🔍 ابحث عن أي دولة أو معلم...", "🔍 Search any country or landmark...")}" autocomplete="off">
          <div id="glSug" class="globe-sug" style="display:none"></div>
        </div>
      </div>

      <div class="globe-wrap">
        <canvas id="glCv"></canvas>
        <div class="globe-zoom">
          <button id="glIn">+</button>
          <button id="glOut">−</button>
          <button id="glSpin" title="Auto Spin">⟳</button>
        </div>
        <div class="globe-card" id="glCard"></div>
      </div>

      <div class="globe-flags" id="glFlags">
        ${V.WORLD.slice(0, 18).map(w => `<button class="flag-chip ${w.id === selected.id ? "on" : ""}" data-fid="${w.id}">${w.flag} ${esc(V.lang === "en" ? w.en : w.ar)}</button>`).join("")}
      </div>
    `;

    const cv = $("#glCv", page);
    const g = cv.getContext("2d");
    const card = $("#glCard", page);
    let autoSpin = true;

    const resize = () => {
<<<<<<< HEAD
      const r = cv.getBoundingClientRect();
      const pr = cv.parentElement ? cv.parentElement.getBoundingClientRect() : r;
      const w = Math.max(300, Math.round(r.width || pr.width || window.innerWidth));
      const h = Math.max(320, Math.round(r.height || Math.min(window.innerHeight * 0.58, 520)));
      if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
      }
=======
      const r = cv.parentElement.getBoundingClientRect();
      const d = 1;
      cv.width = Math.max(300, Math.round(r.width * d));
      cv.height = Math.max(300, Math.round(r.height * d));
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
    };
    resize();
    const onResize = () => resize();
    window.addEventListener("resize", onResize);

    const focusCountry = w => {
      selected = w;
      targetLng = -w.lng;
      targetLat = -w.lat * 0.85;
      autoSpin = false;
      V.store.set("v_country", w.id);
      if (V.ctx) {
<<<<<<< HEAD
        V.ctx = V.ctx || {}; V.ctx.countryId = w.id;
=======
        V.ctx.countryId = w.id;
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
        V.ctx.speechLang = w.lang;
      }
      $$("[data-fid]", page).forEach(b => b.classList.toggle("on", b.dataset.fid === w.id));
      renderCard();
    };

    const renderCard = () => {
      const w = selected;
<<<<<<< HEAD
      const _cl = (V.COUNTRY_LANG && V.COUNTRY_LANG[w.id]); const langInfo = _cl || {name: w.lang, code: w.lang};
=======
      const langInfo = V.COUNTRY_LANG[w.id] || {name: w.lang, code: w.lang};
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
      card.innerHTML = `
        <div class="gc-head">
          <span class="gc-flag">${w.flag}</span>
          <div style="flex:1;min-width:0">
            <b>${esc(V.lang === "en" ? w.en : w.ar)}</b>
            <small>🗣️ ${esc(langInfo.name)} · 🏛️ ${esc(V.lang === "en" ? w.lmEn : w.landmark)}</small>
          </div>
        </div>
        <div class="gc-actions">
          <button class="btn sm" id="glGoSchool">🎓 ${L("منهج الدولة", "Curriculum")}</button>
          <button class="btn sm gc-tour" id="glGoTour">🕶️ ${L("جولة سياحية 3D", "3D Tour")}</button>
        </div>
      `;
      $("#glGoSchool", card).onclick = () => {
        const c = ensureCountry(w);
        V.store.set("v_country", w.id);
<<<<<<< HEAD
        V.ctx = V.ctx || {}; V.ctx.countryId = w.id;
=======
        V.ctx.countryId = w.id;
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
        V.ctx.speechLang = w.lang;
        V.voice.unlock();
        if (opts.onPickSchool) opts.onPickSchool(c, w);
        else if (V.mods.school && V.mods.school.openCountry) V.mods.school.openCountry(c);
      };
      $("#glGoTour", card).onclick = () => {
        V.store.set("v_country", w.id);
<<<<<<< HEAD
        V.ctx = V.ctx || {}; V.ctx.countryId = w.id;
=======
        V.ctx.countryId = w.id;
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
        V.ctx.speechLang = w.lang;
        V.voice.unlock();
        if (V.mods.culture && V.mods.culture.open) V.mods.culture.open(w);
      };
    };
    renderCard();

    /* Search autocomplete */
    const sInp = $("#glSearch", page);
    const sBox = $("#glSug", page);
    sInp.oninput = () => {
      const q = sInp.value.trim().toLowerCase();
      if (!q) { sBox.style.display = "none"; return; }
      const hits = V.WORLD.filter(w =>
        w.ar.toLowerCase().includes(q) ||
        w.en.toLowerCase().includes(q) ||
        w.landmark.toLowerCase().includes(q) ||
        w.lmEn.toLowerCase().includes(q) ||
        w.id.toLowerCase() === q
      ).slice(0, 7);
      if (!hits.length) { sBox.style.display = "none"; return; }
      sBox.style.display = "block";
      sBox.innerHTML = hits.map(w => `<button class="sug-row" data-sid="${w.id}"><span>${w.flag} <b>${esc(V.lang === "en" ? w.en : w.ar)}</b></span><small>${esc(V.lang === "en" ? w.lmEn : w.landmark)}</small></button>`).join("");
      $$("[data-sid]", sBox).forEach(b => b.onclick = () => {
        const w = V.WORLD.find(x => x.id === b.dataset.sid);
        if (w) focusCountry(w);
        sBox.style.display = "none";
        sInp.value = "";
      });
    };

    $$("[data-fid]", page).forEach(b => b.onclick = () => {
      const w = V.WORLD.find(x => x.id === b.dataset.fid);
      if (w) focusCountry(w);
    });

    $("#glIn", page).onclick = () => { zoom = Math.min(2.6, zoom + 0.28); };
    $("#glOut", page).onclick = () => { zoom = Math.max(0.85, zoom - 0.25); };
    $("#glSpin", page).onclick = () => { autoSpin = !autoSpin; targetLng = null; };

    /* Projection helper: lat/lng -> orthographic 2D */
    const project = (lat, lng, cx, cy, R) => {
      const phi = (lat * Math.PI) / 180;
      const lam = ((lng + rotLng) * Math.PI) / 180;
      const lat0 = (-rotLat * Math.PI) / 180;
      const x = R * Math.cos(phi) * Math.sin(lam);
      const y = R * (Math.cos(lat0) * Math.sin(phi) - Math.sin(lat0) * Math.cos(phi) * Math.cos(lam));
      const z = Math.sin(lat0) * Math.sin(phi) + Math.cos(lat0) * Math.cos(phi) * Math.cos(lam);
      return {x: cx + x, y: cy - y, z};
    };

    /* Drag & tap handling */
    const getPt = e => {
      const t = e.touches ? e.touches[0] : e;
      const r = cv.getBoundingClientRect();
      const sx = cv.width / r.width, sy = cv.height / r.height;
      return {x: (t.clientX - r.left) * sx, y: (t.clientY - r.top) * sy};
    };
    let downX = 0, downY = 0, moved = false;
    cv.addEventListener("pointerdown", e => {
      dragging = true; autoSpin = false; targetLng = null; moved = false;
      const p = getPt(e); downX = lastX = p.x; downY = lastY = p.y;
    });
    window.addEventListener("pointermove", e => {
      if (!dragging || !alive) return;
      const p = getPt(e);
      const dx = p.x - lastX, dy = p.y - lastY;
      if (Math.hypot(p.x - downX, p.y - downY) > 10) moved = true;
      rotLng += dx * 0.28 / zoom;
      rotLat = Math.max(-68, Math.min(68, rotLat - dy * 0.25 / zoom));
      velLng = dx * 0.14;
      velLat = -dy * 0.1;
      lastX = p.x; lastY = p.y;
    });
    window.addEventListener("pointerup", e => {
      if (!dragging || !alive) return;
      dragging = false;
      if (!moved) {
        const p = getPt(e);
        let best = null, bestD = 42;
        for (const h of pinHits) {
          const d = Math.hypot(p.x - h.x, p.y - h.y);
          if (d < bestD) { bestD = d; best = h.w; }
        }
        if (best) {
          focusCountry(best);
          showWavingFlag(
            best,
<<<<<<< HEAD
            () => { const c = ensureCountry(best); V.store.set("v_country", best.id); V.ctx = V.ctx || {}; V.ctx.countryId = best.id; V.ctx.speechLang = best.lang; V.voice.unlock(); if (opts.onPickSchool) opts.onPickSchool(c, best); else if (V.mods.school && V.mods.school.openCountry) V.mods.school.openCountry(c); },
            () => { V.store.set("v_country", best.id); V.ctx = V.ctx || {}; V.ctx.countryId = best.id; V.ctx.speechLang = best.lang; V.voice.unlock(); if (V.mods.culture && V.mods.culture.open) V.mods.culture.open(best); }
=======
            () => { const c = ensureCountry(best); V.store.set("v_country", best.id); V.ctx.countryId = best.id; V.ctx.speechLang = best.lang; V.voice.unlock(); if (opts.onPickSchool) opts.onPickSchool(c, best); else if (V.mods.school && V.mods.school.openCountry) V.mods.school.openCountry(c); },
            () => { V.store.set("v_country", best.id); V.ctx.countryId = best.id; V.ctx.speechLang = best.lang; V.voice.unlock(); if (V.mods.culture && V.mods.culture.open) V.mods.culture.open(best); }
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
          );
        }
      }
    });

    /* Stars */
    const stars = Array.from({length: 90}, () => ({x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 1.8, p: Math.random() * 6.28}));

    const frame = t => {
      if (!alive || !document.body.contains(cv)) { alive = false; window.removeEventListener("resize", onResize); return; }
<<<<<<< HEAD
      resize();
      const W = cv.width, H = cv.height;
      const cx = W / 2, cy = H / 2;
=======
      const W = cv.width, H = cv.height;
      const cx = W / 2, cy = H / 2 - 22;
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
      const R = Math.min(W, H) * 0.44 * zoom;

      if (targetLng !== null) {
        const dLng = targetLng - rotLng;
        const dLat = targetLat - rotLat;
        rotLng += dLng * 0.12;
        rotLat += dLat * 0.12;
        if (Math.abs(dLng) < 0.15 && Math.abs(dLat) < 0.15) targetLng = null;
      } else if (!dragging) {
        if (autoSpin) rotLng += 0.14;
        else { rotLng += velLng; rotLat = Math.max(-68, Math.min(68, rotLat + velLat)); velLng *= 0.94; velLat *= 0.94; }
      }

      g.clearRect(0, 0, W, H);

      // Twinkling starfield
      for (const s of stars) {
        const a = 0.25 + 0.65 * Math.abs(Math.sin(t * 0.0015 + s.p));
        g.fillStyle = `rgba(210,238,255,${a})`;
        g.beginPath(); g.arc(s.x * W, s.y * H, s.r, 0, 7); g.fill();
      }

      // Orbital satellite ring behind globe
      g.save();
      g.strokeStyle = "rgba(0,240,255,.2)";
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(cx, cy, R * 1.32, R * 0.34, -0.22, Math.PI, Math.PI * 2);
      g.stroke();
      g.restore();

      // Atmospheric halo glow
      const halo = g.createRadialGradient(cx, cy, R * 0.85, cx, cy, R * 1.28);
      halo.addColorStop(0, "rgba(0,240,255,.42)");
      halo.addColorStop(0.55, "rgba(56,189,248,.18)");
      halo.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = halo;
      g.beginPath(); g.arc(cx, cy, R * 1.28, 0, 7); g.fill();

      // Ocean sphere
      const ocean = g.createRadialGradient(cx - R * 0.32, cy - R * 0.35, R * 0.1, cx, cy, R);
      ocean.addColorStop(0, "#1d6fa5");
      ocean.addColorStop(0.5, "#0b3968");
      ocean.addColorStop(1, "#041226");
      g.fillStyle = ocean;
      g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();

      g.save();
      g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();

      // Graticule grid lines
      g.strokeStyle = "rgba(120,220,255,.12)";
      g.lineWidth = 1;
      for (let lat = -75; lat <= 75; lat += 15) {
        g.beginPath();
        let started = false;
        for (let lng = -180; lng <= 180; lng += 10) {
          const p = project(lat, lng, cx, cy, R);
          if (p.z > 0) { if (!started) { g.moveTo(p.x, p.y); started = true; } else g.lineTo(p.x, p.y); }
          else started = false;
        }
        g.stroke();
      }
      for (let lng = -180; lng < 180; lng += 15) {
        g.beginPath();
        let started = false;
        for (let lat = -80; lat <= 80; lat += 10) {
          const p = project(lat, lng, cx, cy, R);
          if (p.z > 0) { if (!started) { g.moveTo(p.x, p.y); started = true; } else g.lineTo(p.x, p.y); }
          else started = false;
        }
        g.stroke();
      }

      // Stylized Continents
      g.fillStyle = "rgba(34,245,160,.36)";
      g.strokeStyle = "rgba(0,255,213,.7)";
      g.lineWidth = 1.6;
      for (const poly of CONTINENTS) {
        let anyVis = false;
        g.beginPath();
        for (let i = 0; i < poly.length; i++) {
          const p = project(poly[i][0], poly[i][1], cx, cy, R);
          if (p.z > -0.1) anyVis = true;
          if (i === 0) g.moveTo(p.x, p.y);
          else g.lineTo(p.x, p.y);
        }
        g.closePath();
        if (anyVis) { g.fill(); g.stroke(); }
      }

      // Drifting clouds
      g.fillStyle = "rgba(255,255,255,.10)";
      for (let i = 0; i < 6; i++) {
        const cl = project((i * 23 - 40), (i * 67 + t * 0.015) % 360 - 180, cx, cy, R);
        if (cl.z > 0.1) {
          g.beginPath();
          g.ellipse(cl.x, cl.y, R * 0.18, R * 0.055, 0.2, 0, 7);
          g.fill();
        }
      }
      g.restore();

      // Front orbital ring + orbiting satellite
      g.save();
      g.strokeStyle = "rgba(0,240,255,.45)";
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(cx, cy, R * 1.32, R * 0.34, -0.22, 0, Math.PI);
      g.stroke();
      const sa = t * 0.0011;
      const sx = cx + Math.cos(sa) * R * 1.32 * Math.cos(-0.22) - Math.sin(sa) * R * 0.34 * Math.sin(-0.22);
      const sy = cy + Math.cos(sa) * R * 1.32 * Math.sin(-0.22) + Math.sin(sa) * R * 0.34 * Math.cos(-0.22);
      g.fillStyle = "#fff"; g.shadowColor = "#00f0ff"; g.shadowBlur = 14;
      g.beginPath(); g.arc(sx, sy, 5, 0, 7); g.fill();
      g.restore();

      // Country glowing pins with Flags!
      pinHits = [];
      for (const w of V.WORLD) {
        const p = project(w.lat, w.lng, cx, cy, R);
        if (p.z < 0.1) continue;
        if (w.id !== selected.id && pinHits.some(h => Math.hypot(h.x - p.x, h.y - p.y) < (zoom > 1.5 ? 24 : 36))) continue;
        const isSel = w.id === selected.id;
        pinHits.push({w, x: p.x, y: p.y});

        const pulse = isSel ? 1 + Math.sin(t * 0.006) * 0.3 : 1;
        g.save();
        g.fillStyle = isSel ? "#ff2e97" : w.col;
        g.shadowColor = isSel ? "#ff2e97" : w.col;
        g.shadowBlur = isSel ? 22 : 10;
        g.beginPath();
        g.arc(p.x, p.y, (isSel ? 8.5 : 5) * pulse, 0, 7);
        g.fill();
        g.restore();

        if (isSel || p.z > 0.55) {
          g.font = `${isSel ? "bold 20px" : "15px"} system-ui, sans-serif`;
          g.textAlign = "center";
          g.fillText(w.flag, p.x, p.y - (isSel ? 14 : 10));
        }
        if (isSel) {
          g.font = "bold 14px 'Cairo', system-ui, sans-serif";
          g.fillStyle = "#ffffff";
          g.shadowColor = "#000"; g.shadowBlur = 6;
          g.fillText(V.lang === "en" ? w.en : w.ar, p.x, p.y + 24);
          g.shadowBlur = 0;
        }
      }

      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);

    V.onBack = () => { alive = false; window.removeEventListener("resize", onResize); V.onBack = null; return false; };
  });
};
})();
