/* VOLTAGE EDU AI 1.0 — static data (curricula are SUGGESTED structures; official indexes come from the student's books) */
(() => {
const D = window.D = {};
const OA = ["الأول","الثاني","الثالث","الرابع","الخامس","السادس","السابع","الثامن","التاسع","العاشر","الحادي عشر","الثاني عشر"];
const G = (from, to, sufAr, enPrefix, idp) => Array.from({length: to - from + 1}, (_, i) => { const n = from + i; return {id: `${idp}${n}`, ar: sufAr === null ? `الصف ${OA[n - 1]}` : `${OA[i]} ${sufAr}`, en: `${enPrefix} ${n}`}; });
const ST = (id, ar, en, grades) => ({id, ar, en, grades});

/* ---------- Egypt: ids kept compatible with the original app (art + sample units) ---------- */
D.EG = {
  stages: [
    ST("primary", "المرحلة الابتدائية", "Primary", [["p1","الأول الابتدائي","Grade 1"],["p2","الثاني الابتدائي","Grade 2"],["p3","الثالث الابتدائي","Grade 3"],["p4","الرابع الابتدائي","Grade 4"],["p5","الخامس الابتدائي","Grade 5"],["p6","السادس الابتدائي","Grade 6"]].map(([id, ar, en]) => ({id, ar, en}))),
    ST("prep", "المرحلة الإعدادية", "Preparatory", [["m1","الأول الإعدادي","Prep 1"],["m2","الثاني الإعدادي","Prep 2"],["m3","الثالث الإعدادي","Prep 3"]].map(([id, ar, en]) => ({id, ar, en}))),
    ST("secondary", "المرحلة الثانوية", "Secondary", [["s1","الأول الثانوي","Secondary 1"],["s2","الثاني الثانوي","Secondary 2"],["s3","الثالث الثانوي","Secondary 3"]].map(([id, ar, en]) => ({id, ar, en})))
  ],
  subjects: {
    p1: ["arabic","english","math","discover","religion"], p2: ["arabic","english","math","discover","religion"], p3: ["arabic","english","math","science","social","religion"],
    p4: ["arabic","english","math","science","social","ict","religion"], p5: ["arabic","english","math","science","social","ict","religion"], p6: ["arabic","english","math","science","social","ict","religion"],
    m1: ["arabic","english","math","science","social","ict","religion"], m2: ["arabic","english","math","science","social","ict","religion"], m3: ["arabic","english","math","science","social","ict","religion"],
    s1: ["arabic","english","math","physics","chemistry","biology","history","geography","philosophy","religion"],
    s2: ["arabic","english","pure_math","applied_math","physics","chemistry","biology","history","geography","psychology","religion"],
    s3: ["arabic","english","pure_math","applied_math","physics","chemistry","biology","geology","history","geography","religion"]
  }
};
D.SUBJ = { // id -> [ar, en, art]
  arabic: ["اللغة العربية", "Arabic", "arabic"], english: ["اللغة الإنجليزية", "English", "english"], math: ["الرياضيات", "Mathematics", "math"], discover: ["اكتشف", "Discover", "discover"],
  science: ["العلوم", "Science", "science"], social: ["الدراسات الاجتماعية", "Social Studies", "social"], ict: ["تكنولوجيا المعلومات", "ICT", "ict"], religion: ["التربية الدينية", "Religious Studies", "religion"],
  physics: ["الفيزياء", "Physics", "physics"], chemistry: ["الكيمياء", "Chemistry", "chemistry"], biology: ["الأحياء", "Biology", "biology"], history: ["التاريخ", "History", "history"],
  geography: ["الجغرافيا", "Geography", "geography"], philosophy: ["الفلسفة والمنطق", "Philosophy & Logic", "philosophy"], pure_math: ["الرياضيات البحتة", "Pure Mathematics", "pure_math"],
  applied_math: ["الرياضيات التطبيقية", "Applied Mathematics", "applied_math"], psychology: ["علم النفس والاجتماع", "Psychology & Sociology", "psychology"], geology: ["الجيولوجيا", "Geology", "geology"],
  arts: ["التربية الفنية", "Arts", "default"], french: ["اللغة الفرنسية", "French", "english"]
};
D.SAMPLE_UNITS = {
  "p6:social": [{name: "الوحدة الأولى: مصر في العصر الحديث", difficulty: 1, lessons: ["محمد علي — الدرس الأول", "محمد علي وبناء الدولة الحديثة — الدرس الثاني", "الخديوي إسماعيل ومشروعات التحديث", "قناة السويس وأثرها"]}, {name: "الوحدة الثانية: الوطن العربي", difficulty: 0, lessons: ["موقع الوطن العربي ومساحته", "السكان في الوطن العربي", "الموارد الطبيعية العربية"]}],
  "p6:math": [{name: "الوحدة الأولى: الأعداد والعمليات", difficulty: 1, lessons: ["الأعداد الكسرية", "جمع الكسور وطرحها", "ضرب الكسور", "قسمة الكسور"]}, {name: "الوحدة الثانية: الهندسة والقياس", difficulty: 2, lessons: ["المساحة والمحيط", "الحجم", "الزوايا"]}],
  "p6:science": [{name: "الوحدة الأولى: جسم الإنسان", difficulty: 1, lessons: ["الجهاز الهضمي", "الجهاز الدوري", "الجهاز التنفسي"]}],
  "p6:arabic": [{name: "الوحدة الأولى: القراءة والنصوص", difficulty: 0, lessons: ["نص القراءة الأول", "القواعد: الفعل والفاعل", "التعبير الكتابي"]}]
};

/* ---------- Generic subject sets by stage type (suggested) ---------- */
const S = (...ids) => ids.map(id => D.SUBJ[id]);
D.SETS = {
  lower: ["religion", "arabic", "math", "english", "science", "social", "arts"],
  upper: ["religion", "arabic", "math", "english", "science", "social", "ict"],
  middle: ["religion", "arabic", "math", "english", "science", "social", "ict"],
  secondary: ["religion", "arabic", "math", "english", "physics", "chemistry", "biology", "history", "geography", "ict", "philosophy"]
};

/* ---------- Countries ---------- */
D.countries = [
  {id: "EG", ar: "مصر", en: "Egypt", cur: ["المنهج المصري", "Egyptian curriculum"], special: "EG"},
  {id: "SA", ar: "السعودية", en: "Saudi Arabia", cur: ["منهج المملكة العربية السعودية", "Saudi curriculum"], stages: [
    ST("p", "المرحلة الابتدائية", "Primary", G(1, 6, "الابتدائي", "Grade", "p")), ST("m", "المرحلة المتوسطة", "Intermediate", G(1, 3, "المتوسط", "Intermediate", "m")), ST("s", "المرحلة الثانوية", "Secondary", G(1, 3, "الثانوي", "Secondary", "s"))]},
  {id: "AE", ar: "الإمارات", en: "UAE", cur: ["منهج وزارة التربية الإماراتية", "UAE curriculum"], stages: [
    ST("c1", "الحلقة الأولى", "Cycle 1", G(1, 4, null, "Grade", "g")), ST("c2", "الحلقة الثانية", "Cycle 2", G(5, 8, null, "Grade", "g")), ST("c3", "الحلقة الثالثة", "Cycle 3", G(9, 12, null, "Grade", "g"))]},
  {id: "KW", ar: "الكويت", en: "Kuwait", cur: ["المنهج الكويتي", "Kuwaiti curriculum"], stages: [
    ST("p", "المرحلة الابتدائية", "Primary", G(1, 5, "الابتدائي", "Grade", "p")), ST("m", "المرحلة المتوسطة", "Intermediate", G(6, 9, null, "Grade", "g")), ST("s", "المرحلة الثانوية", "Secondary", G(10, 12, null, "Grade", "g"))]},
  {id: "QA", ar: "قطر", en: "Qatar", cur: ["المنهج القطري", "Qatari curriculum"], stages: [
    ST("p", "المرحلة الابتدائية", "Primary", G(1, 6, "الابتدائي", "Grade", "p")), ST("m", "المرحلة الإعدادية", "Preparatory", G(7, 9, null, "Grade", "g")), ST("s", "المرحلة الثانوية", "Secondary", G(10, 12, null, "Grade", "g"))]},
  {id: "BH", ar: "البحرين", en: "Bahrain", cur: ["المنهج البحريني", "Bahraini curriculum"], stages: [
    ST("p", "المرحلة الابتدائية", "Primary", G(1, 6, "الابتدائي", "Grade", "p")), ST("m", "المرحلة الإعدادية", "Preparatory", G(1, 3, "الإعدادي", "Prep", "m")), ST("s", "المرحلة الثانوية", "Secondary", G(1, 3, "الثانوي", "Secondary", "s"))]},
  {id: "OM", ar: "سلطنة عُمان", en: "Oman", cur: ["المنهج العُماني", "Omani curriculum"], stages: [
    ST("c1", "الحلقة الأولى", "Cycle 1", G(1, 4, null, "Grade", "g")), ST("c2", "الحلقة الثانية", "Cycle 2", G(5, 10, null, "Grade", "g")), ST("pb", "ما بعد الأساسي", "Post-basic", G(11, 12, null, "Grade", "g"))]},
  {id: "JO", ar: "الأردن", en: "Jordan", cur: ["المنهج الأردني", "Jordanian curriculum"], stages: [
    ST("b", "المرحلة الأساسية", "Basic", G(1, 10, null, "Grade", "g")), ST("s", "المرحلة الثانوية (التوجيهي)", "Secondary (Tawjihi)", G(11, 12, null, "Grade", "g"))]},
  {id: "PS", ar: "فلسطين", en: "Palestine", cur: ["المنهج الفلسطيني", "Palestinian curriculum"], stages: [
    ST("b", "المرحلة الأساسية", "Basic", G(1, 10, null, "Grade", "g")), ST("s", "المرحلة الثانوية (التوجيهي)", "Secondary (Tawjihi)", G(11, 12, null, "Grade", "g"))]},
  {id: "IQ", ar: "العراق", en: "Iraq", cur: ["المنهج العراقي", "Iraqi curriculum"], stages: [
    ST("p", "المرحلة الابتدائية", "Primary", G(1, 6, "الابتدائي", "Grade", "p")), ST("m", "المرحلة المتوسطة", "Intermediate", G(1, 3, "المتوسط", "Intermediate", "m")), ST("s", "المرحلة الإعدادية", "Preparatory", G(4, 6, "الإعدادي", "Grade", "s"))]},
  {id: "LB", ar: "لبنان", en: "Lebanon", cur: ["المنهج اللبناني", "Lebanese curriculum"], stages: [
    ST("b", "المرحلة الأساسية", "Basic", G(1, 9, null, "Grade", "g")), ST("s", "المرحلة الثانوية", "Secondary", G(10, 12, null, "Grade", "g"))]},
  {id: "SY", ar: "سوريا", en: "Syria", cur: ["المنهج السوري", "Syrian curriculum"], stages: [
    ST("p", "المرحلة الابتدائية", "Primary", G(1, 6, "الابتدائي", "Grade", "p")), ST("m", "المرحلة الإعدادية", "Preparatory", G(7, 9, null, "Grade", "g")), ST("s", "المرحلة الثانوية", "Secondary", G(10, 12, null, "Grade", "g"))]},
  {id: "MA", ar: "المغرب", en: "Morocco", cur: ["المنهج المغربي", "Moroccan curriculum"], stages: [
    ST("p", "السلك الابتدائي", "Primary", G(1, 6, "الابتدائي", "Grade", "p")), ST("m", "السلك الإعدادي", "Lower secondary", G(1, 3, "الإعدادي", "Prep", "m")), ST("s", "السلك الثانوي التأهيلي", "Upper secondary", [{id: "s0", ar: "الجذع المشترك", en: "Common core"}, {id: "s1", ar: "الأولى باكالوريا", en: "1st Baccalaureate"}, {id: "s2", ar: "الثانية باكالوريا", en: "2nd Baccalaureate"}])]},
  {id: "DZ", ar: "الجزائر", en: "Algeria", cur: ["المنهج الجزائري", "Algerian curriculum"], stages: [
    ST("p", "التعليم الابتدائي", "Primary", G(1, 5, "ابتدائي", "Grade", "p")), ST("m", "التعليم المتوسط", "Middle", G(1, 4, "متوسط", "Middle", "m")), ST("s", "التعليم الثانوي", "Secondary", G(1, 3, "ثانوي", "Secondary", "s"))]},
  {id: "TN", ar: "تونس", en: "Tunisia", cur: ["المنهج التونسي", "Tunisian curriculum"], stages: [
    ST("p", "المرحلة الابتدائية", "Primary", G(1, 6, "ابتدائي", "Grade", "p")), ST("m", "المرحلة الإعدادية", "Preparatory", G(7, 9, null, "Grade", "g")), ST("s", "المرحلة الثانوية", "Secondary", G(1, 4, "ثانوي", "Secondary", "s"))]},
  {id: "LY", ar: "ليبيا", en: "Libya", cur: ["المنهج الليبي", "Libyan curriculum"], stages: [
    ST("b", "التعليم الأساسي", "Basic", G(1, 9, null, "Grade", "g")), ST("s", "التعليم الثانوي", "Secondary", G(1, 3, "ثانوي", "Secondary", "s"))]},
  {id: "SD", ar: "السودان", en: "Sudan", cur: ["المنهج السوداني", "Sudanese curriculum"], stages: [
    ST("b", "مرحلة الأساس", "Basic", G(1, 8, null, "Grade", "g")), ST("s", "المرحلة الثانوية", "Secondary", G(1, 3, "ثانوي", "Secondary", "s"))]},
  {id: "YE", ar: "اليمن", en: "Yemen", cur: ["المنهج اليمني", "Yemeni curriculum"], stages: [
    ST("b", "التعليم الأساسي", "Basic", G(1, 9, null, "Grade", "g")), ST("s", "التعليم الثانوي", "Secondary", G(1, 3, "ثانوي", "Secondary", "s"))]},
  {id: "UK", ar: "المملكة المتحدة (إنجليزي)", en: "United Kingdom", cur: ["المنهج البريطاني", "UK National Curriculum"], stages: [
    ST("p", "Primary (Key Stage 1–2)", "Primary (Key Stage 1–2)", G(1, 6, "", "Year", "y")), ST("s", "Secondary (Key Stage 3–4)", "Secondary (Key Stage 3–4)", G(7, 11, "", "Year", "y")), ST("a", "Sixth Form (A-Level)", "Sixth Form (A-Level)", G(12, 13, "", "Year", "y"))]},
  {id: "US", ar: "الولايات المتحدة (أمريكي)", en: "United States", cur: ["المنهج الأمريكي", "US Common Core"], stages: [
    ST("e", "Elementary (K–5)", "Elementary (K–5)", G(1, 5, "", "Grade", "g")), ST("m", "Middle School (6–8)", "Middle School (6–8)", G(6, 8, "", "Grade", "g")), ST("h", "High School (9–12)", "High School (9–12)", G(9, 12, "", "Grade", "g"))]}
];
D.stageType = (country, stageIdx, gradeIdx) => {
  const total = country.stages.length;
  if (stageIdx === 0) return gradeIdx < 3 ? "lower" : "upper";
  if (stageIdx === total - 1) return "secondary";
  return "middle";
};
D.country = id => D.countries.find(c => c.id === id);

/* ---------- Azhar curriculum (suggested; official lists come from Al-Azhar books) ---------- */
D.AZHAR_SUBJ = {
  quran: ["القرآن الكريم", "The Holy Quran"], quran_t: ["القرآن الكريم والتجويد", "Quran & Tajweed"], tafsir: ["التفسير", "Tafsir"], hadith: ["الحديث الشريف", "Hadith"], tawheed: ["التوحيد", "Tawhid (Creed)"],
  fiqh: ["الفقه", "Fiqh"], seerah: ["السيرة النبوية", "Seerah"], nahw: ["النحو", "Arabic Grammar (Nahw)"], sarf: ["الصرف", "Morphology (Sarf)"], balagha: ["البلاغة", "Rhetoric (Balagha)"],
  adab: ["الأدب والنصوص", "Literature & Texts"], reading: ["المطالعة", "Reading"], imla: ["الإملاء والخط", "Dictation & Handwriting"], taabir: ["التعبير", "Composition"],
  islamic: ["التربية الإسلامية (عقيدة وفقه وسلوك)", "Islamic Education"], arabic: ["اللغة العربية", "Arabic"], math: ["الرياضيات", "Mathematics"], science: ["العلوم", "Science"], social: ["الدراسات الاجتماعية", "Social Studies"],
  english: ["اللغة الإنجليزية", "English"], ict: ["الحاسب الآلي", "Computer"], physics: ["الفيزياء", "Physics"], chemistry: ["الكيمياء", "Chemistry"], biology: ["الأحياء", "Biology"], history: ["التاريخ", "History"], geography: ["الجغرافيا", "Geography"],
  philosophy: ["الفلسفة والمنطق", "Philosophy & Logic"], usul: ["أصول الفقه", "Usul al-Fiqh"], mustalah: ["مصطلح الحديث", "Hadith Terminology"], aqeedah: ["العقيدة", "Aqeedah"], adab_naqd: ["الأدب والنقد", "Literature & Criticism"]
};
D.azhar = {
  id: "AZ", ar: "الأزهر الشريف", en: "Al-Azhar", cur: ["المنهج الأزهري", "Azhari curriculum"],
  stages: [
    ST("p", "المرحلة الابتدائية الأزهرية", "Azhari Primary", G(1, 6, "الابتدائي الأزهري", "Grade", "p")),
    ST("m", "المرحلة الإعدادية الأزهرية", "Azhari Preparatory", G(1, 3, "الإعدادي الأزهري", "Prep", "m")),
    ST("s", "المرحلة الثانوية الأزهرية", "Azhari Secondary", [].concat(G(1, 3, "الثانوي الأزهري — علمي", "Secondary", "sc").map(g => ({...g, en: g.en + " (Science)"})), G(2, 3, "الثانوي الأزهري — أدبي", "Secondary", "sl").map(g => ({...g, en: g.en + " (Literary)"}))))
  ],
  subjects: (stageIdx, gradeIdx, gid) => {
    if (stageIdx === 0) return gradeIdx < 3 ? ["quran", "islamic", "arabic", "math", "science", "social", "english"] : ["quran_t", "tawheed", "fiqh", "hadith", "seerah", "nahw", "reading", "imla", "taabir", "math", "science", "social", "english", "ict"];
    if (stageIdx === 1) return ["quran_t", "tafsir", "hadith", "tawheed", "fiqh", "seerah", "nahw", "sarf", "balagha", "adab", "reading", "math", "science", "social", "english", "ict"];
    return gid.startsWith("sc") ? ["quran_t", "tafsir", "hadith", "aqeedah", "fiqh", "usul", "nahw", "sarf", "balagha", "adab_naqd", "math", "physics", "chemistry", "biology", "english"]
      : ["quran_t", "tafsir", "hadith", "mustalah", "aqeedah", "fiqh", "usul", "nahw", "sarf", "balagha", "adab_naqd", "history", "geography", "philosophy", "english"];
  }
};

/* ---------- Programming ---------- */
D.coding = {
  paths: [
    {id: "web", ar: "مطوّر ويب", en: "Web Developer", tracks: ["web", "js", "ts", "git"]},
    {id: "mobile", ar: "مطوّر تطبيقات موبايل", en: "Mobile Developer", tracks: ["kt", "dart", "java", "git"]},
    {id: "data", ar: "بيانات وذكاء اصطناعي", en: "Data & AI", tracks: ["py", "sql", "ai", "dsa"]},
    {id: "game", ar: "تطوير ألعاب", en: "Game Development", tracks: ["cs", "cpp", "game"]},
    {id: "sec", ar: "الأمن السيبراني", en: "Cybersecurity", tracks: ["linux", "py", "sec", "net"]}
  ],
  tracks: {
    py: {ar: "بايثون", en: "Python", lang: "python", d: ["أسهل لغة للبداية: أساسيات، دوال، ملفات، مكتبات.", "The easiest first language: basics, functions, files, libraries."]},
    js: {ar: "جافاسكريبت", en: "JavaScript", lang: "javascript", d: ["لغة الويب: من الأساسيات للتفاعل مع الصفحات.", "The language of the web: from basics to interactivity."], run: true},
    web: {ar: "HTML و CSS", en: "HTML & CSS", lang: "html", d: ["بناء صفحات وتصميمها من الصفر.", "Build and style web pages from scratch."], run: true},
    ts: {ar: "تايب سكريبت", en: "TypeScript", lang: "typescript", d: ["جافاسكريبت بأنواع بيانات آمنة.", "JavaScript with safe types."]},
    java: {ar: "جافا", en: "Java", lang: "java", d: ["برمجة كائنية وتطبيقات أندرويد وخوادم.", "OOP, Android and servers."]},
    kt: {ar: "كوتلن (أندرويد)", en: "Kotlin (Android)", lang: "kotlin", d: ["لغة تطبيقات أندرويد الحديثة.", "Modern Android language."]},
    dart: {ar: "دارت و Flutter", en: "Dart & Flutter", lang: "dart", d: ["تطبيقات للموبايل بكود واحد.", "Cross-platform mobile apps."]},
    cpp: {ar: "سي++", en: "C++", lang: "cpp", d: ["أداء عالٍ: ألعاب وأنظمة ومسابقات.", "High performance: games, systems, contests."]},
    cs: {ar: "سي شارب", en: "C#", lang: "csharp", d: ["تطبيقات وألعاب Unity.", "Apps and Unity games."]},
    sql: {ar: "SQL وقواعد البيانات", en: "SQL & Databases", lang: "sql", d: ["تخزين البيانات واستعلامها.", "Store and query data."]},
    php: {ar: "PHP", en: "PHP", lang: "php", d: ["برمجة الخوادم والمواقع.", "Server-side websites."]},
    go: {ar: "Go", en: "Go", lang: "go", d: ["خوادم سريعة وبسيطة.", "Fast, simple servers."]},
    rust: {ar: "Rust", en: "Rust", lang: "rust", d: ["أمان الذاكرة وأداء عالٍ.", "Memory safety and speed."]},
    git: {ar: "Git و GitHub", en: "Git & GitHub", lang: "bash", d: ["إدارة الكود والعمل الجماعي.", "Version control and teamwork."]},
    linux: {ar: "لينكس و Bash", en: "Linux & Bash", lang: "bash", d: ["سطر الأوامر وإدارة الأنظمة.", "Command line and systems."]},
    dsa: {ar: "هياكل البيانات والخوارزميات", en: "Data Structures & Algorithms", lang: "python", d: ["التفكير الحلّي وحل المسائل.", "Problem solving."]},
    ai: {ar: "مقدمة في الذكاء الاصطناعي", en: "Intro to AI & ML", lang: "python", d: ["كيف تتعلم الآلة وكيف تبني نموذجًا.", "How machines learn."]},
    sec: {ar: "أساسيات الأمن السيبراني", en: "Cybersecurity Basics", lang: "text", d: ["حماية الحسابات والأجهزة والتعرف على الهجمات (بشكل دفاعي).", "Defensive security fundamentals."]},
    net: {ar: "أساسيات الشبكات", en: "Networking Basics", lang: "text", d: ["كيف يعمل الإنترنت.", "How the internet works."]},
    game: {ar: "مدخل تطوير الألعاب", en: "Game Dev Basics", lang: "csharp", d: ["الحلقة الرئيسية والفيزياء والتصميم.", "Game loop, physics, design."]}
  },
  levels: [["beginner", "مبتدئ", "Beginner"], ["intermediate", "متوسط", "Intermediate"], ["advanced", "متقدم", "Advanced"]]
};

/* ---------- Free education ---------- */
D.freeLangs = [["ar", "العربية", "Arabic"], ["en", "English", "English"], ["fr", "Français", "French"], ["de", "Deutsch", "German"], ["es", "Español", "Spanish"], ["it", "Italiano", "Italian"], ["tr", "Türkçe", "Turkish"]];
D.learnLangs = [["en", "الإنجليزية", "English"], ["fr", "الفرنسية", "French"], ["de", "الألمانية", "German"], ["es", "الإسبانية", "Spanish"], ["it", "الإيطالية", "Italian"], ["tr", "التركية", "Turkish"], ["ar", "العربية لغير الناطقين", "Arabic (for non-native)"], ["ja", "اليابانية", "Japanese"], ["ko", "الكورية", "Korean"], ["zh", "الصينية", "Chinese"]];
D.cefr = [["A1", "مبتدئ", "Beginner"], ["A2", "أساسي", "Elementary"], ["B1", "متوسط", "Intermediate"], ["B2", "فوق المتوسط", "Upper-intermediate"], ["C1", "متقدم", "Advanced"]];
D.freeCats = [
  {id: "math", ar: "الرياضيات", en: "Mathematics", courses: [["الجبر من الصفر", "Algebra from scratch"], ["الهندسة", "Geometry"], ["التفاضل والتكامل", "Calculus"], ["الإحصاء والاحتمالات", "Statistics & Probability"], ["الرياضيات المنطقية والتفكير", "Logic & Problem Solving"]]},
  {id: "sci", ar: "العلوم الطبيعية", en: "Natural Sciences", courses: [["الفيزياء العامة", "General Physics"], ["الكيمياء العامة", "General Chemistry"], ["الأحياء وعلم الخلية", "Biology & Cell Science"], ["علوم الأرض والبيئة", "Earth & Environmental Science"], ["الفلك والكون", "Astronomy"]]},
  {id: "tech", ar: "التكنولوجيا", en: "Technology", courses: [["أساسيات الحاسوب", "Computer Fundamentals"], ["الذكاء الاصطناعي للجميع", "AI for Everyone"], ["الأمن الرقمي وحماية الخصوصية", "Digital Safety & Privacy"], ["Excel وتحليل البيانات", "Excel & Data Analysis"], ["التصميم الجرافيكي", "Graphic Design"]]},
  {id: "hum", ar: "العلوم الإنسانية", en: "Humanities", courses: [["تاريخ العالم", "World History"], ["الجغرافيا", "Geography"], ["الفلسفة والتفكير النقدي", "Philosophy & Critical Thinking"], ["علم النفس", "Psychology"], ["علم الاجتماع", "Sociology"]]},
  {id: "biz", ar: "الأعمال والمال", en: "Business & Money", courses: [["الاقتصاد للمبتدئين", "Economics 101"], ["الإدارة المالية الشخصية", "Personal Finance"], ["ريادة الأعمال", "Entrepreneurship"], ["التسويق", "Marketing"], ["إدارة المشاريع", "Project Management"]]},
  {id: "skills", ar: "مهارات الحياة", en: "Life Skills", courses: [["مهارات الدراسة والتذكر", "Study & Memory Skills"], ["التحدث والإلقاء", "Public Speaking"], ["الكتابة الإبداعية", "Creative Writing"], ["إدارة الوقت", "Time Management"], ["الإسعافات الأولية", "First Aid"]]},
  {id: "arts", ar: "الفنون", en: "Arts", courses: [["الرسم والتلوين", "Drawing & Painting"], ["نظرية الموسيقى", "Music Theory"], ["التصوير الفوتوغرافي", "Photography"], ["صناعة الأفلام", "Filmmaking"], ["تاريخ الفن", "Art History"]]},
  {id: "health", ar: "الصحة", en: "Health", courses: [["التغذية السليمة", "Nutrition"], ["اللياقة البدنية", "Fitness"], ["الصحة النفسية", "Mental Wellbeing"], ["النوم والعادات الصحية", "Sleep & Healthy Habits"]]}
];

D.MOTIVATION = [
  ["كل يوم مذاكرة بيقرّبك خطوة من حلمك.", "Every study day moves you one step closer."], ["الشاطر مش اللي ما بيغلطش، الشاطر اللي بيحاول تاني.", "Success is not never failing — it's trying again."],
  ["خطوة صغيرة النهارده = فرق كبير بكرة.", "A small step today is a big difference tomorrow."], ["العلم نور.", "Knowledge is light."], ["ركّز شوية وهتشوف الفرق.", "Focus a little and you'll see the difference."]
];
})();
