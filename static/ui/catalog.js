/* VOLTAGE EDU AI 5.0 — static catalog */
const YEAR_LABEL = "2026-2027";
const STAGES = [
  {id:"primary", name:"المرحلة الابتدائية", sub:"من الأول للسادس", art:"stage_primary"},
  {id:"prep",    name:"المرحلة الإعدادية", sub:"من الأول للتالت", art:"stage_prep"},
  {id:"secondary", name:"المرحلة الثانوية", sub:"من الأول للتالت", art:"stage_secondary"}
];
const GRADES = {
  primary: [["p1","الأول الابتدائي"],["p2","الثاني الابتدائي"],["p3","الثالث الابتدائي"],["p4","الرابع الابتدائي"],["p5","الخامس الابتدائي"],["p6","السادس الابتدائي"]],
  prep: [["m1","الأول الإعدادي"],["m2","الثاني الإعدادي"],["m3","الثالث الإعدادي"]],
  secondary: [["s1","الأول الثانوي"],["s2","الثاني الثانوي"],["s3","الثالث الثانوي"]]
};
const MODES = [
  {id:"explain", name:"الشرح", sub:"المستر يشرحلك الدرس", art:"mode_explain"},
  {id:"exam", name:"امتحان", sub:"٢٠ سؤال وتايمر", art:"mode_exam"},
  {id:"practice", name:"تدريب", sub:"حل واتعلم من غلطك", art:"mode_practice"},
  {id:"pdf", name:"فهم أسئلة", sub:"محتاج كتاب PDF والبرنامج يفهمه", art:"mode_pdf"},
  {id:"dict", name:"قاموس اللغويات", sub:"معاني وجمع ومضاد وأمثلة", art:"mode_dict"}
];
const SUBJECTS_BY_GRADE = {
  p1:["arabic","english","math","discover","religion"], p2:["arabic","english","math","discover","religion"],
  p3:["arabic","english","math","science","social","religion"],
  p4:["arabic","english","math","science","social","ict","religion"], p5:["arabic","english","math","science","social","ict","religion"], p6:["arabic","english","math","science","social","ict","religion"],
  m1:["arabic","english","math","science","social","ict","religion"], m2:["arabic","english","math","science","social","ict","religion"], m3:["arabic","english","math","science","social","ict","religion"],
  s1:["arabic","english","math","physics","chemistry","biology","history","geography","philosophy","religion"],
  s2:["arabic","english","pure_math","applied_math","physics","chemistry","biology","history","geography","psychology","religion"],
  s3:["arabic","english","pure_math","applied_math","physics","chemistry","biology","geology","history","geography","religion"]
};
const SUBJECT_NAMES = {arabic:"اللغة العربية",english:"اللغة الإنجليزية",math:"الرياضيات",discover:"اكتشف",science:"العلوم",social:"الدراسات الاجتماعية",ict:"تكنولوجيا المعلومات",religion:"التربية الدينية",physics:"الفيزياء",chemistry:"الكيمياء",biology:"الأحياء",history:"التاريخ",geography:"الجغرافيا",philosophy:"الفلسفة والمنطق",pure_math:"الرياضيات البحتة",applied_math:"الرياضيات التطبيقية",psychology:"علم النفس والاجتماع",geology:"الجيولوجيا"};

/* Suggested units/lessons shown when no official book PDF is loaded.
   They are labelled "مقترح" in the UI: the official index comes from the uploaded book. */
const SAMPLE_UNITS = {
  "p6:social": [
    {name:"الوحدة الأولى: مصر في العصر الحديث", difficulty:1, lessons:[
      "محمد علي — الدرس الأول","محمد علي وبناء الدولة الحديثة — الدرس الثاني","الخديوي إسماعيل ومشروعات التحديث","قناة السويس وأثرها"]},
    {name:"الوحدة الثانية: الوطن العربي", difficulty:0, lessons:[
      "موقع الوطن العربي ومساحته","السكان في الوطن العربي","الموارد الطبيعية العربية"]}
  ],
  "p6:math": [
    {name:"الوحدة الأولى: الأعداد والعمليات", difficulty:1, lessons:["الأعداد الكسرية","جمع الكسور وطرحها","ضرب الكسور","قسمة الكسور"]},
    {name:"الوحدة الثانية: الهندسة والقياس", difficulty:2, lessons:["المساحة والمحيط","الحجم","الزوايا"]}
  ],
  "p6:science": [
    {name:"الوحدة الأولى: جسم الإنسان", difficulty:1, lessons:["الجهاز الهضمي","الجهاز الدوري","الجهاز التنفسي"]}
  ],
  "p6:arabic": [
    {name:"الوحدة الأولى: القراءة والنصوص", difficulty:0, lessons:["نص القراءة الأول","القواعد: الفعل والفاعل","التعبير الكتابي"]}
  ]
};

/* Teachers: each one has its own look (see LOOKS in teacher.js) and its own voice persona.
   pitch/rate are applied on top of whatever Arabic voice the device offers. */
const TEACHERS = [
  {id:"m1", name:"الأستاذ سيد", desc:"هادي وواثق، بنضارة وكرافتة", gender:"m", pitch:.82, rate:.95},
  {id:"m2", name:"أبو حميد", desc:"تقيل وبيهزر كتير، بدقن", gender:"m", pitch:.62, rate:.9},
  {id:"m3", name:"المستر شاكوش", desc:"شاب نشيط وسريع", gender:"m", pitch:1.0, rate:1.12},
  {id:"m4", name:"الحاج عزت", desc:"كبير ورزين وبيحكيلك بالراحة", gender:"m", pitch:.7, rate:.82},
  {id:"f1", name:"مس نجلاء", desc:"دافية ومشجعة، بحجاب بنفسجي", gender:"f", pitch:1.25, rate:1.0},
  {id:"f2", name:"مس فيفي", desc:"رفيعة وخفيفة الدم", gender:"f", pitch:1.5, rate:1.05},
  {id:"f3", name:"طنط سوسو", desc:"حنونة وبتشرح براحة", gender:"f", pitch:1.1, rate:.88},
  {id:"f4", name:"مس دودو", desc:"نشيطة ومتحمسة", gender:"f", pitch:1.38, rate:1.14}
];
const VOICES = TEACHERS;
const ERROR_BUSY = "المستر عنده شغل كتير دلوقتي، بنحاول نرن عليه تاني ☎️";
const ERROR_TIRED = "المستر تعبان دلوقتي 🤒 بلّغنا المطوّر وهنبلغك أول ما يخف.";
const MOTIVATION = [
  "كل يوم بتذاكر فيه بيقرّبك من حلمك ✨","إنت أقوى من أي امتحان 💪","الشاطر مش اللي ما بيغلطش، الشاطر اللي بيحاول تاني 🚀",
  "خطوة صغيرة النهارده = نجاح كبير بكرة 🌟","ركّز شوية وهتشوف الفرق ⚡","العلم نور، وإنت منور 💡","ابتسم، المذاكرة مع المستر أحلى 😄",
  "مفيش مستحيل مع الإصرار 🔥","اللي بيبدأ بدري بيوصل بدري 🏁","إنت بطل وبطلة الحكاية 🏆"
];
const FUNNY_ERRORS = [
  "المستر عنده شغل كتير النهارده ☕ جرّب كمان شوية","المستر راح يجيب شاي وهيرجع حالًا 🍵","المستر عالق في طابور الكانتين 🥪 ثواني ويرجع",
  "المستر بيدوّر على الطباشير... بس إحنا عندنا ماركر 😅","المستر دخل الفصل الغلط وبيرجع دلوقتي 🚪"
];
const FUNNY_PREP = [
  "المستر بيرتّب الكوباية على الترابيزة ☕","المستر بيدوّر على المقلمة 🖊️","المستر بيظبط النضارة 👓","المستر بيسخّن صوته: لا لا لا 🎤","المستر بيمسح السبورة ✨"
];
