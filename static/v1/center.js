/* VOLTAGE EDU AI v3 — real-time 3D center (WebGL), see gl3d.js + world.js */
(function () {
  const V = window.V;
  const L = (a, b) => (V && V.lang === "en" ? b : a);
  const esc = s => String(s || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const { ROOM, DESKS, SOLIDS } = window.VWorld;

  // Subject explanation scripts so the teacher actually EXPLAINS the lesson!
  const EXPLAIN_MAP = {
    "عربي": [
      "النهاردة هنشرح الجملة الاسمية والفعلية ببساطة خالص.",
      "الجملة الاسمية بتبدأ باسم، وركنيها الأساسيين هما المبتدأ والخبر.",
      "المبتدأ والخبر دايماً مرفوعين؛ بالضمة للمفرد، وبالألف للمثنى، وبالواو لجمع المذكر.",
      "أما الجملة الفعلية فبتبدأ بفعل: ماضي أو مضارع أو أمر، وبيجي وراها فاعل.",
      "أي سؤال في النحو اسألني بالمايك أو اكتبلي وأنا هرد عليك فوراً!",
    ],
    "إنجليزي": [
      "Today we are mastering the Present Simple tense effortlessly.",
      "Use base verb for I, You, We, They — and add S or ES for He, She, It.",
      "For negatives and questions, use do or does plus the base verb.",
      "Signal words include always, usually, often, sometimes, and every day.",
      "Try making a sentence and say it out loud — I am listening!",
    ],
    "رياضيات": [
      "النهاردة هنراجع المعادلات الخطية بطريقة سريعة وسهلة.",
      "القاعدة الذهبية: اللي تعدّي بيه علامة يساوي، اعكس إشارته فوراً!",
      "لو عندك اتنين سين زائد أربعة يساوي عشرة، ودّي الأربعة الناحية التانية بالسالب.",
      "هيتبقى اتنين سين يساوي ستة، نقسم على اتنين تطلع سين بتساوي تلاتة.",
      "افتح الآلة المصغّرة لو حبيت تتأكد من أي حساب معايا!",
    ],
    "علوم": [
      "النهاردة هنتكلم عن الطاقة وتحوّلاتها حوالينا في الطبيعة.",
      "قانون بقاء الطاقة بيقول إن الطاقة لا تُفنى ولا تُستحدث من عدم، لكن تتحول من صورة لأخرى.",
      "في المروحة بتتحول الطاقة الكهربائية إلى طاقة حركية، وفي المصباح إلى ضوئية وحرارية.",
      "وفي الخلية الشمسية بنحوّل ضوء الشمس مباشرة لكهرباء نضيفة.",
      "اسألني أي سؤال في العلوم وهجاوبك فوراً!",
    ],
    "دراسات": [
      "النهاردة هنستكشف موقع مصر العبقري وأهميته للعالم.",
      "مصر بتقع في الركن الشمالي الشرقي من قارة أفريقيا وبتطل على البحرين الأحمر والمتوسط.",
      "قناة السويس هي أهم ممر ملاحي عالمي بيربط بين الشرق والغرب.",
      "ونهر النيل هو شريان الحياة اللي عملت عليه أعظم حضارة في التاريخ.",
      "لو عايز تسأل عن أي محافظة أو معلومة قولّي!",
    ],
    "تكنولوجيا": [
      "النهاردة هنتعرف على أساسيات التفكير البرمجي والذكاء الاصطناعي.",
      "الكمبيوتر بيفهم خطوات واضحة ومرتبة اسمها الخوارزمية أو Algorithm.",
      "الذكاء الاصطناعي بيتعلم من البيانات عشان يقدر يجاوب ويتوقع ويساعدنا.",
      "دايماً راجع أي معلومة وجرّب الكود بنفسك عشان تتعلم بسرعة.",
      "اسألني لو في أي مفهوم تقني عايز أبسطهولك!",
    ],
  };

<<<<<<< HEAD
  // Distinct ElevenLabs Flash v2.5 voice profile for EVERY real teacher (m1..m4, f1..f4)
  const TEACHER_VOICES = {
    m1: { teacher_id: "m1", eleven_voice_id: "pNInz6obpgDQGcFmaJgB", gv: "Orus",       gender: "m", speed: 1.06 }, // الأستاذ سيد
    m2: { teacher_id: "m2", eleven_voice_id: "VR6AewLTigWG4xSOukaG", gv: "Algenib",    gender: "m", speed: 1.02 }, // أبو حميد
    m3: { teacher_id: "m3", eleven_voice_id: "TxGEqnHWrfWFTfGW9XjX", gv: "Puck",       gender: "m", speed: 1.15 }, // المستر شاكوش
    m4: { teacher_id: "m4", eleven_voice_id: "N2lVS1w4EtoT3dr4eOWO", gv: "Rasalgethi", gender: "m", speed: 0.96 }, // الحاج عزت
    f1: { teacher_id: "f1", eleven_voice_id: "EXAVITQu4vr4xnSDxMaL", gv: "Sulafat",    gender: "f", speed: 1.06 }, // مس نجلاء
    f2: { teacher_id: "f2", eleven_voice_id: "21m00Tcm4TlvDq8ikWAM", gv: "Leda",       gender: "f", speed: 1.12 }, // مس فيفي
    f3: { teacher_id: "f3", eleven_voice_id: "MF3mGyEYCl7XYWbV9V6O", gv: "Gacrux",     gender: "f", speed: 0.98 }, // طنط سوسو
    f4: { teacher_id: "f4", eleven_voice_id: "AZnzlk1XvdvUeBnXmlld", gv: "Laomedeia",  gender: "f", speed: 1.14 }, // مس دودو
  };
  // Distinct ElevenLabs student voice pool
  const STUDENT_VOICES = [
    { eleven_voice_id: "TxGEqnHWrfWFTfGW9XjX", gv: "Puck",    gender: "m", speed: 1.10 },
    { eleven_voice_id: "ErXwobaYiN019PkySvjV", gv: "Charon",  gender: "m", speed: 1.08 },
    { eleven_voice_id: "YoZ06aMxZJJ28mfd3POQ", gv: "Fenrir",  gender: "m", speed: 1.12 },
    { eleven_voice_id: "pNInz6obpgDQGcFmaJgB", gv: "Orus",    gender: "m", speed: 1.06 },
    { eleven_voice_id: "21m00Tcm4TlvDq8ikWAM", gv: "Leda",    gender: "f", speed: 1.10 },
    { eleven_voice_id: "EXAVITQu4vr4xnSDxMaL", gv: "Sulafat", gender: "f", speed: 1.08 },
    { eleven_voice_id: "MF3mGyEYCl7XYWbV9V6O", gv: "Gacrux",  gender: "f", speed: 1.05 },
    { eleven_voice_id: "AZnzlk1XvdvUeBnXmlld", gv: "Aoede",   gender: "f", speed: 1.11 },
=======
  // Distinct voice profile for EVERY real teacher (m1..m4, f1..f4)
  const TEACHER_VOICES = {
    m1: { edge_voice: "ar-EG-ShakirNeural", pitch: "-4Hz", rate: "+4%", gender: "m" },   // الأستاذ سيد (هادئ وواثق)
    m2: { edge_voice: "ar-SA-HamedNeural",  pitch: "-18Hz", rate: "-2%", gender: "m" },  // أبو حميد (تقيل ودمه خفيف)
    m3: { edge_voice: "ar-EG-ShakirNeural", pitch: "+16Hz", rate: "+16%", gender: "m" }, // المستر شاكوش (شاب نشيط وسريع)
    m4: { edge_voice: "ar-JO-TaimNeural",   pitch: "-24Hz", rate: "-10%", gender: "m" }, // الحاج عزت (كبير ورزين)
    f1: { edge_voice: "ar-EG-SalmaNeural",  pitch: "-2Hz", rate: "+3%", gender: "f" },   // مس نجلاء (دافية ومشجعة)
    f2: { edge_voice: "ar-EG-SalmaNeural",  pitch: "+18Hz", rate: "+12%", gender: "f" }, // مس فيفي (خفيفة الدم)
    f3: { edge_voice: "ar-SA-ZariyahNeural",pitch: "-14Hz", rate: "-6%", gender: "f" },  // طنط سوسو (حنونة وهادية)
    f4: { edge_voice: "ar-AE-FatimaNeural", pitch: "+12Hz", rate: "+15%", gender: "f" }, // مس دودو (نشيطة ومتحمسة)
  };
  // Distinct student voice pool so YOU, your friend, and EVERY classmate sound completely different!
  const STUDENT_VOICES = [
    { edge_voice: "ar-AE-HamdanNeural", pitch: "+10Hz", rate: "+12%", gender: "m" },
    { edge_voice: "ar-LB-RamiNeural",   pitch: "+14Hz", rate: "+10%", gender: "m" },
    { edge_voice: "ar-JO-TaimNeural",   pitch: "+18Hz", rate: "+14%", gender: "m" },
    { edge_voice: "ar-SA-HamedNeural",  pitch: "+8Hz",  rate: "+13%", gender: "m" },
    { edge_voice: "ar-JO-SanaNeural",   pitch: "+6Hz",  rate: "+10%", gender: "f" },
    { edge_voice: "ar-LB-LaylaNeural",  pitch: "+8Hz",  rate: "+11%", gender: "f" },
    { edge_voice: "ar-AE-FatimaNeural", pitch: "-6Hz",  rate: "+8%",  gender: "f" },
    { edge_voice: "ar-EG-ShakirNeural", pitch: "+24Hz", rate: "+18%", gender: "m" },
    { edge_voice: "ar-EG-SalmaNeural",  pitch: "-12Hz", rate: "+6%",  gender: "f" },
    { edge_voice: "ar-SA-ZariyahNeural",pitch: "+14Hz", rate: "+10%", gender: "f" },
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
  ];
  function getTeacherVoice(tch) {
    if (tch && TEACHER_VOICES[tch.id]) return TEACHER_VOICES[tch.id];
    return (tch && tch.gender === "f") ? TEACHER_VOICES.f1 : TEACHER_VOICES.m1;
  }
  function getStudentVoice(userObj) {
    const seed = String((userObj && (userObj.user_id || userObj.id || userObj.username)) || "me");
    let h = 0;
    for (let i = 0; i < seed.length; i++) h = ((h * 31) + seed.charCodeAt(i)) >>> 0;
    return STUDENT_VOICES[h % STUDENT_VOICES.length];
  }

  // Ultra-fast in-memory audio cache
  const audioCache = new Map();
  let _centerAudio = null;

  async function fetchTtsUrl(text, voiceProfile = null) {
<<<<<<< HEAD
    const clean = String(text || "").trim().slice(0, 240);
    if (!clean) return null;
    const vp = voiceProfile || TEACHER_VOICES.m1;
    const lang = V.lang === "en" ? "en" : "ar";
    const key = `el|${vp.teacher_id || ""}|${vp.eleven_voice_id || ""}|${vp.speed || 1.08}|${lang}|${clean}`;
    if (audioCache.has(key)) return audioCache.get(key);
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 9000);
=======
    const clean = String(text || "").trim().slice(0, 220);
    if (!clean) return null;
    const vp = voiceProfile || TEACHER_VOICES.m1;
    const lang = V.lang === "en" ? "en" : "ar";
    const key = `${vp.edge_voice}|${vp.rate}|${vp.pitch}|${lang}|${clean}`;
    if (audioCache.has(key)) return audioCache.get(key);
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 5000);
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
      const res = await fetch(V.net("/api/tts"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ctrl.signal,
        body: JSON.stringify({
          text: clean,
          lang,
<<<<<<< HEAD
          teacher_id: vp.teacher_id || "",
          voice_id: vp.eleven_voice_id || undefined,
          voice: vp.gv || "Orus",
          gender: vp.gender || "m",
          speed: vp.speed || 1.08,
=======
          gender: vp.gender || "m",
          edge_voice: vp.edge_voice,
          rate: vp.rate,
          pitch: vp.pitch,
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
        }),
      });
      clearTimeout(timer);
      if (!res.ok) return null;
      const blob = await res.blob();
<<<<<<< HEAD
      if (!blob || blob.size < 256) return null;
      const url = URL.createObjectURL(blob);
      if (audioCache.size > 120) {
        const fk = audioCache.keys().next().value;
        try { URL.revokeObjectURL(audioCache.get(fk)); } catch (e) {}
        audioCache.delete(fk);
      }
=======
      const url = URL.createObjectURL(blob);
      if (audioCache.size > 100) audioCache.delete(audioCache.keys().next().value);
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
      audioCache.set(key, url);
      return url;
    } catch (e) { return null; }
  }

  let _teacherAudio = null;
  function unlockAudio() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) { const ac = new AC(); ac.resume && ac.resume(); }
    } catch (e) {}
  }
  async function speakCenter(text, voiceProfile = null, onState = null, isTeacherCh = false) {
    const clean = String(text || "").trim().slice(0, 240);
    if (!clean) { if (onState) onState(false); return; }
    const url = await fetchTtsUrl(clean, voiceProfile);
    if (url) {
      if (isTeacherCh) {
        if (_teacherAudio) { try { _teacherAudio.pause(); } catch (e) {} }
      } else {
        if (_centerAudio) { try { _centerAudio.pause(); } catch (e) {} }
<<<<<<< HEAD
        if (_teacherAudio) { try { _teacherAudio.pause(); } catch (e) {} }
=======
      if (_teacherAudio) { try { _teacherAudio.pause(); } catch (e) {} }
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
      }
      const a = new Audio(url);
      a.volume = 1.0;
      if (isTeacherCh) _teacherAudio = a; else _centerAudio = a;
      if (onState) onState(true);
      const done = () => {
        if (onState) onState(false);
        if (isTeacherCh && _teacherAudio === a) _teacherAudio = null;
        if (!isTeacherCh && _centerAudio === a) _centerAudio = null;
      };
      a.onended = done;
<<<<<<< HEAD
      a.onerror = done;
      a.play().catch(done);
      return;
    }
    if (onState) onState(false);
=======
      a.onerror = () => { done(); fallbackWebSpeech(clean, voiceProfile); };
      a.play().catch(() => { done(); fallbackWebSpeech(clean, voiceProfile); });
      return;
    }
    fallbackWebSpeech(clean, voiceProfile, onState);
  }
  function fallbackWebSpeech(text, voiceProfile = null, onState = null) {
    try {
      if (!("speechSynthesis" in window)) { if (onState) onState(false); return; }
      const u = new SpeechSynthesisUtterance(text);
      u.lang = V.lang === "en" ? "en-US" : "ar-EG";
      u.rate = 1.0;
      u.onend = () => { if (onState) onState(false); };
      u.onerror = () => { if (onState) onState(false); };
      if (onState) onState(true);
      window.speechSynthesis.speak(u);
    } catch (e) { if (onState) onState(false); }
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
  }

  V.openCenter = function (opts = {}) {
    const server = opts.server || {
      id: 0, name: "سنتر VOLTAGE الرئيسي", teacher_name: "أستاذ كريم",
      subject: "عربي", max_students: 25, code: "LIVE",
    };
    const realTeachers = (window.V && V.TEACHERS && V.TEACHERS.length) ? V.TEACHERS : [{ id: "karim", ar: server.teacher_name || "أستاذ كريم" }];
    const matchedTeacher = realTeachers.find(t => t.id === server.teacher_id || t.ar === server.teacher_name || t.en === server.teacher_name) || realTeachers[0];
    const me = opts.user || {
      id: 0, username: (V.name && V.name()) || "طالب", role: "student",
      device: /android|iphone|ipad|mobile/i.test(navigator.userAgent) ? "phone" : "pc",
      avatar: { gender: "m", skin: "#e8b892", outfitColor: "#0ea5e9" },
    };
    const isOnline = !!(opts.server && opts.server.id && V.onlineToken);
    const canTeach = me.role === "teacher" || me.role === "admin" || (opts.server && opts.server.owner_id === me.id);
    const script = EXPLAIN_MAP[server.subject] || EXPLAIN_MAP["عربي"];
    const teacherVoice = getTeacherVoice(matchedTeacher);
    const myVoice = getStudentVoice(me);
    const aiHist = [];


    const wrap = document.createElement("div");
    wrap.id = "vCenterOverlay";
    const ic = (id, icon, label) => `<button id="${id}" type="button" class="vc-act"><i>${icon}</i><span>${label}</span></button>`;
    const keyRows = ["C", "(", ")", "⌫", "7", "8", "9", "/", "4", "5", "6", "*", "1", "2", "3", "-", "0", ".", "=", "+", "√", "%"];
    wrap.innerHTML = `
      <style>
        #vCenterOverlay{position:fixed;inset:0;z-index:990;background:#14171c;display:flex;flex-direction:column;overflow:hidden;font-family:Cairo,system-ui,sans-serif;direction:rtl;color:#fff;user-select:none;-webkit-user-select:none}
        #vCenterOverlay button{font-family:inherit;cursor:pointer;border:0;color:#fff;-webkit-tap-highlight-color:transparent;transition:transform .18s cubic-bezier(.3,1.6,.5,1),background .2s,box-shadow .2s}
        #vCenterOverlay button:active{transform:scale(.9)}
        #vCenterOverlay button:focus-visible{outline:3px solid #ffd166;outline-offset:2px}
        .vc-head{display:flex;align-items:center;gap:8px;padding:calc(8px + env(safe-area-inset-top,0px)) 12px 8px;background:#1b222c}
        .vc-title{flex:1;min-width:0;line-height:1.35}.vc-title b,.vc-title small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.vc-title small{color:#aab6c4;font-size:11.5px}
        .vc-chip{background:#2b3542;border-radius:99px;padding:5px 11px;font-size:12px;font-weight:800;white-space:nowrap}
        .vc-pill{border-radius:99px;padding:9px 15px;font-weight:800;font-size:13px;background:#2b3542;white-space:nowrap}
        .vc-pill.red{background:#d64545}.vc-pill.go{background:#159a6c}.vc-pill.blue{background:#1c7ed6}.vc-pill.on{background:#f08c00}
        .vc-stage{position:relative;flex:1;overflow:hidden;direction:ltr}
        .vc-stage canvas{width:100%;height:100%;display:block;touch-action:none}
        #vcLabels{position:absolute;inset:0;overflow:hidden;pointer-events:none}
        .vc-tag{position:absolute;left:0;top:0;text-align:center;direction:rtl;width:max-content;max-width:230px}
        .vc-tag b{display:inline-block;background:rgba(20,26,34,.82);border-radius:99px;padding:2px 11px;font-size:11.5px}
        .vc-tag.teacher b{background:#1c7ed6}.vc-tag.angry b{background:#d64545}
        .vc-tag p{margin:0 0 4px;background:#fff;color:#17202b;border-radius:14px;padding:6px 11px;font-size:12px;font-weight:700;box-shadow:0 6px 18px rgba(0,0,0,.25)}
        #vcJoy{position:absolute;left:14px;bottom:calc(18px + env(safe-area-inset-bottom,0px));width:112px;height:112px;border-radius:50%;background:rgba(20,26,34,.45);border:2px solid rgba(255,255,255,.55);display:flex;align-items:center;justify-content:center;touch-action:none;z-index:7}
        #vcKnob{width:48px;height:48px;border-radius:50%;background:#fff;box-shadow:0 5px 16px rgba(0,0,0,.4);pointer-events:none}
        .vc-dock{position:absolute;right:10px;bottom:calc(14px + env(safe-area-inset-bottom,0px));display:grid;grid-template-columns:repeat(2,62px);gap:9px;z-index:7;direction:rtl}
        #vCenterOverlay .vc-act{width:62px;height:62px;border-radius:50%;background:rgba(27,34,44,.86);box-shadow:0 6px 18px rgba(0,0,0,.35);display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.1}
        #vCenterOverlay .vc-act i{font-style:normal;font-size:22px}.vc-act span{font-size:10px;font-weight:800}
        #vCenterOverlay .vc-act.on{background:#f08c00}
        .vc-sheet{position:absolute;top:10px;left:50%;transform:translate(-50%,-10px);width:min(360px,calc(100% - 20px));background:rgba(27,34,44,.96);border-radius:22px;padding:12px;z-index:11;direction:rtl;opacity:0;visibility:hidden;transition:.22s}
        .vc-sheet.on{opacity:1;visibility:visible;transform:translate(-50%,0)}
        .vc-row{display:flex;gap:7px;align-items:center;margin-top:8px}.vc-row strong{flex:1}
        .vc-row input{flex:1;min-width:0;background:#11161d;border:1px solid #3b4757;border-radius:99px;padding:10px 14px;color:#fff;font-family:inherit;font-size:13px;user-select:text;-webkit-user-select:text}
        #vcTchMsgs{max-height:150px;overflow-y:auto;display:grid;gap:6px;font-size:12.5px;user-select:text}
        #vcDisp{direction:ltr;text-align:left;background:#11161d;border-radius:14px;padding:10px 14px;font-size:21px;font-weight:800;overflow-x:auto;white-space:nowrap;margin:8px 0}
        .vc-keys{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;direction:ltr}
        #vCenterOverlay .vc-keys button{background:#2b3542;border-radius:99px;padding:9px 0;font-size:16px;font-weight:800}
        #vCenterOverlay .vc-keys button[data-k="="]{background:#159a6c}
        @media (max-width:480px){.vc-dock{grid-template-columns:repeat(2,52px)!important;gap:7px!important}#vCenterOverlay .vc-act{width:52px;height:52px}#vCenterOverlay .vc-act i{font-size:18px}.vc-act span{font-size:9px}#vcJoy{transform:scale(.88);transform-origin:left bottom}}
<<<<<<< HEAD
        .vc-zoom{position:absolute;left:12px;top:12px;display:flex;align-items:center;gap:6px;background:rgba(20,26,34,.82);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.16);border-radius:99px;padding:4px 6px;z-index:8;direction:ltr}
        #vCenterOverlay .vc-zoom button{width:32px;height:32px;border-radius:50%;background:rgba(255,255,255,.12);color:#fff;font-size:17px;font-weight:900;display:flex;align-items:center;justify-content:center;padding:0;line-height:1}
        #vCenterOverlay .vc-zoom button:hover{background:#1c7ed6}
        #vCenterOverlay .vc-zoom .vc-zval{min-width:46px;width:auto;padding:0 8px;border-radius:99px;font-size:12px;font-weight:800;background:rgba(34,193,232,.2);color:#7ef9ff}
=======
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
        #vcToast{position:absolute;top:12px;left:50%;transform:translateX(-50%);width:max-content;max-width:min(92%,420px);background:rgba(20,26,34,.92);border-radius:99px;padding:9px 18px;font-size:13px;font-weight:800;text-align:center;direction:rtl;z-index:8;pointer-events:none;opacity:0;transition:opacity .25s}
        #vcToast.on{opacity:1}
        #vcLoader{position:absolute;inset:0;z-index:20;background:linear-gradient(rgba(16,22,30,.72),rgba(16,22,30,.95)),url(/static/art/voltage_center_hero.jpg) center/cover;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:10px;padding:28px 20px calc(36px + env(safe-area-inset-bottom,0px));text-align:center;direction:rtl}
        #vcLoader h2{margin:0;font-size:24px}
        .vc-bar{width:min(100%,300px);height:8px;border-radius:99px;background:rgba(255,255,255,.18);overflow:hidden}.vc-bar i{display:block;height:100%;width:15%;background:#22c1e8;transition:width .25s}
        #vcLoader .vc-pill{display:none;font-size:15px;padding:13px 28px;justify-content:center;min-width:240px}
      </style>
      <div class="vc-head">
        <button id="vcExit" type="button" class="vc-pill red">${L("خروج", "Exit")}</button>
        <div class="vc-title"><b>${esc(server.name)}</b><small>${esc(matchedTeacher.ar || server.teacher_name)}، ${esc(server.subject)}، كود ${esc(server.code)}</small></div>
        <span id="vcStrikes" class="vc-chip" style="display:none"></span>
        <span class="vc-chip">👥 <span id="vcCount">1/${Number(server.max_students) || 25}</span></span>
        <button id="vcFull" type="button" class="vc-pill" aria-label="${L("ملء الشاشة", "Fullscreen")}">⛶</button>
      </div>
      <div class="vc-stage">
        <canvas id="vcCanvas"></canvas>
        <div id="vcLabels"></div>
<<<<<<< HEAD
        <div class="vc-zoom" aria-label="تكبير">
          <button id="vcZoomOut" type="button" title="${L("تصغير", "Zoom out")}">−</button>
          <button id="vcZoomVal" type="button" class="vc-zval" title="${L("إرجاع أو تكبير السبورة", "Reset / Board zoom")}">1.0×</button>
          <button id="vcZoomIn" type="button" title="${L("تكبير", "Zoom in")}">+</button>
        </div>
=======
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
        <div id="vcJoy"><div id="vcKnob"></div></div>
        <div class="vc-dock">
          ${ic("vcHand", "✋", L("ارفع إيدك", "Raise"))}${ic("vcSit", "🪑", L("اقعد", "Sit"))}
          ${ic("vcChatBtn", "💬", L("كلام", "Chat"))}${ic("vcJump", "⬆️", L("نط", "Jump"))}
          ${ic("vcDoor", "🚪", L("الباب", "Door"))}${ic("vcView", "🎥", L("الكاميرا", "Camera"))}
          ${ic("vcRepeat", "🔁", L("عيد", "Repeat"))}${ic("vcCalcBtn", "🧮", L("الآلة", "Calc"))}
        </div>
        <div id="vcToast" role="status"></div>
        <div id="vcCalc" class="vc-sheet">
          <div class="vc-row" style="margin:0"><strong>${L("الآلة الحاسبة", "Calculator")}</strong><button id="vcCalcClose" type="button" class="vc-pill">✕</button></div>
          <div id="vcDisp">0</div>
          <div class="vc-keys">${keyRows.map(k => `<button type="button" data-k="${k}">${k === "*" ? "×" : k === "/" ? "÷" : k}</button>`).join("")}</div>
        </div>
        <div id="vcTeacher" class="vc-sheet">
          <div class="vc-row" style="margin:0 0 8px"><strong>اسأل ${esc(matchedTeacher.ar || server.teacher_name)}</strong><button id="vcTchClose" type="button" class="vc-pill">✕</button></div>
          <div id="vcTchMsgs"></div>
          <div class="vc-row"><button id="vcTchMic" type="button" class="vc-pill go">🎙️</button><input id="vcTchIn" placeholder="${L("اكتب سؤالك…", "Type your question…")}"><button id="vcTchSend" type="button" class="vc-pill blue">${L("ابعت", "Send")}</button></div>
        </div>
        <div id="vcTalk" class="vc-sheet">
          <div class="vc-row" style="margin:0"><strong id="vcTalkTarget"></strong><button id="vcKick" type="button" class="vc-pill red" style="display:none">طرد</button><button id="vcTalkClose" type="button" class="vc-pill">✕</button></div>
          <div class="vc-row"><button id="vcMic" type="button" class="vc-pill go">🎙️</button><input id="vcChatIn" placeholder="${L("اكتب رسالتك…", "Type a message…")}"><button id="vcChatSend" type="button" class="vc-pill blue">${L("ابعت", "Send")}</button></div>
        </div>
        <div id="vcLoader">
          <h2>${L("سنتر VOLTAGE", "VOLTAGE Center")}</h2>
          <div>${L("بنجهز القاعة والمستر…", "Preparing the room and teacher…")}</div>
          <div class="vc-bar"><i id="vcLoadBar"></i></div><b id="vcLoadPct">15%</b>
          <button id="vcStartLessonBtn" type="button" class="vc-pill go">${L("ادخل الحصة على طول", "Go straight to class")}</button>
          <button id="vcWalkBtn" type="button" class="vc-pill">${L("اتمشى من الاستقبال", "Start at reception")}</button>
        </div>
      </div>`;
    document.body.appendChild(wrap);

    const $ = s => wrap.querySelector(s);
    const cv = $("#vcCanvas"), stage = $(".vc-stage"), labels = $("#vcLabels"), toastEl = $("#vcToast"), walkBtn = $("#vcWalkBtn");
    let R = null;
    try { R = VGL.create(cv); } catch (e) { console.error(e); }
    if (!R) { wrap.remove(); alert(L("الجهاز أو المتصفح ده مش بيدعم 3D (WebGL).", "This device doesn't support WebGL.")); return; }
    const tex = VWorld.build(R);
    let destroyed = false, raf = 0, syncTimer = 0, toastTimer = 0, syncing = false;

    const player = { x: 0, z: 7.3, yaw: Math.PI, pitch: -.06, y: 0, vy: 0, jumping: false, sitting: false, walking: false, entered: false, strikes: 0, handUntil: 0, lastScoldTs: 0, lastMoveCommentTs: 0, movingWhileExplainMs: 0 };
    let lessonIdx = 0, boardText = server.board_text || `${server.name}\n• ${script[0]}`;
    let shownBoard = null, boardStart = 0, boardPaint = 0, boardDone = false;
<<<<<<< HEAD
    let doorOpen = 0, doorTarget = 0, view = 0, zoom = 1.0, zoomTarget = 1.0, remoteMembers = [], clickable = [], lastSpokenSay = "", activeFriend = null;
=======
    let doorOpen = 0, doorTarget = 0, view = 0, remoteMembers = [], clickable = [], lastSpokenSay = "", activeFriend = null;
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
    const spokenSeen = {}, smooth = {}, sayUntil = {};
    const lookOf = a => { a = a || {}; return { skin: a.skin, hair: a.hairColor, style: a.hair === "hijab" ? "hijab" : "short", hijab: a.outfitColor, female: a.hair === "hijab", shirt: a.outfitColor, pants: a.pantsColor, glasses: a.glasses ? "#222222" : 0, build: .92 }; };
    // background classmates only in the solo demo, so they are never mistaken for real players
    const npcs = isOnline ? [] : [[-3.7, -1.33, "#7b4ea3", "hijab"], [-.4, -1.33, "#2e7d4f"], [3.7, -1.33, "#c0662b"], [-2.9, .62, "#1f5f8b"], [3.0, .62, "#8f3b32", "hijab"], [.4, 2.57, "#555f6d"]]
      .map(([x, z, c, s], i) => ({ x, z, seed: i * 1.7, look: { skin: i % 2 ? "#d8a97f" : "#efc7a1", style: s || "short", hijab: c, shirt: c, female: !!s, build: .86 } }));

    const lessonTopic = (server.name && !/رئيسي|main/i.test(server.name)) ? `${server.subject} — درس: ${server.name}` : server.subject;
    const tState = { x: -.3, z: -3.9, yaw: 0, talking: false, talkDeadline: 0, turning: false, scolding: false, scoldUntil: 0, bubbleText: "", bubbleUntil: 0, writeUntil: 0, nextExplainTs: Date.now() + 3000, explainingBusy: false, focusedOnUser: false };

    function teacherSay(msg, addStrike = false, force = false) {
      const now = Date.now();
      if (destroyed || (!force && now - player.lastScoldTs < 2800)) return;
      player.lastScoldTs = now;
      tState.turning = false;
      tState.bubbleText = msg.length > 90 ? msg.slice(0, 88) + "…" : msg;
      tState.bubbleUntil = now + 6000;
      tState.scolding = addStrike;
      tState.scoldUntil = addStrike ? now + 2600 : 0;
      tState.talking = true; tState.talkDeadline = now + 4000 + msg.length * 110;
      speakCenter(msg, teacherVoice, on => { tState.talking = on; }, true);
      if (addStrike) {
        player.strikes++;
        const st = $("#vcStrikes"); st.style.display = ""; st.textContent = `⚠️ ${player.strikes}/3`;
        if (player.strikes >= 3) setTimeout(() => {
          if (destroyed) return;
          alert(L("المستر طلعك برا الحصة بسبب الشغب المتكرر!", "The teacher removed you for repeated disruption!"));
          cleanup();
        }, 1800);
      }
    }

    function liveStudentStateText() {
      if (player.handUntil > Date.now()) return "الطالب رافع إيده";
      if (player.sitting) return "الطالب قاعد في مكانه ومركز";
      if (!player.entered) return "الطالب لسه في الاستقبال";
      return "الطالب واقف في الفصل";
    }

    async function explainNextPoint() {
      if (tState.explainingBusy || tState.focusedOnUser || destroyed) return;
      tState.explainingBusy = true;
      const sl = lessonSlides[lessonIdx % lessonSlides.length];
      lessonIdx++;
      tState.turning = true;
      tState.writeUntil = Date.now() + 2200;
      boardText = [sl.heading, ...sl.bullets].join("\n");
      const next = lessonSlides[lessonIdx % lessonSlides.length];
      if (next) fetchTtsUrl(next.speak, teacherVoice).catch(() => {});
      tState.nextExplainTs = Date.now() + 11500;
      setTimeout(() => {
        tState.explainingBusy = false;
        if (tState.focusedOnUser || destroyed) return;
        teacherSay(sl.speak, false, true);
      }, 2300);
    }

    // Teacher hears what student said and replies intelligently!
    async function teacherRespondToStudent(text) {
      const clean = String(text || "").trim();
      if (!clean) return;
      // Quick instant local reaction for common phrases
      if (/السلام|سلام|ازيك|اهلا|أهلاً|صباح|مساء/i.test(clean)) {
        teacherSay(`أهلاً يا ${me.username}! نورت الحصة، ركّز معايا.`, false, true);
        return;
      }
      if (/عيد|مش فاهم|مفهمتش|تاني|اشرح/i.test(clean)) {
        const cur = script[Math.max(0, (lessonIdx - 1) % script.length)];
        teacherSay(`حاضر يا بطل هبسطهالك: ${cur}`, false, true);
        return;
      }
      if (/حمام|اطلع|أطلع|خارج|استأذن/i.test(clean)) {
        teacherSay("اتفضل دقيقة واحدة وارجع بسرعة عشان متفوتكش النقطة الجاية.", false, true);
        return;
      }
      if (/شكرا|شكراً|تمام|فهمت|عاش/i.test(clean)) {
        teacherSay(`شاطر يا ${me.username}! كمل بنفس التركيز ده.`, false, true);
        return;
      }
      // Ask Groq backend (/api/chat) for a REAL teacher reply that sees what the student is doing!
      const tchMsgs = wrap.querySelector("#vcTchMsgs");
      const appendTchLine = (who, txt, isT) => {
        if (!tchMsgs) return;
        const div = document.createElement("div");
        div.style.cssText = `padding:6px 10px;border-radius:10px;background:${isT ? "rgba(0,240,255,.15)" : "rgba(16,185,129,.2)"};color:#e0f2fe;border:1px solid ${isT ? "rgba(0,240,255,.35)" : "rgba(16,185,129,.4)"}`;
        div.innerHTML = `<b>${esc(who)}:</b> ${esc(txt)}`;
        tchMsgs.appendChild(div);
        tchMsgs.scrollTop = tchMsgs.scrollHeight;
      };
      appendTchLine(me.username, clean, false);
      aiHist.push({ role: "user", text: `أنت ${matchedTeacher.ar || server.teacher_name} (${matchedTeacher.dAr || "مدرس مصري ودود"}) بتشرح ${server.subject} في سنتر تعليمي. حالة الطالب ${me.username} الآن: ${liveStudentStateText()}. الطالب قالك: "${clean}". رد عليه بالعامية المصرية في جملة أو جملتين قصار من غير نجوم أو ماركداون.` });
      try {
        const r = await fetch(V.net("/api/chat"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: "edu", messages: aiHist.slice(-8) }),
        });
        if (r.ok) {
          const d = await r.json();
          const ans = String(d.reply || "").replace(/[*#_`]/g, "").trim().slice(0, 210);
          if (ans) {
            aiHist.push({ role: "model", text: ans });
            appendTchLine(matchedTeacher.ar || "المستر", ans, true);
            teacherSay(ans, false, true);
            return;
          }
        }
      } catch (e) {}
      const fallback = `سمعتك يا ${me.username}! نقطة حلوة، ركّز معايا في الشرح.`;
      appendTchLine(matchedTeacher.ar || "المستر", fallback, true);
      teacherSay(fallback, false, true);
    }

    // Build REAL Basic-School structured lesson slides via /api/explain (same engine as Basic School!)
    const SUBJ_ID_MAP = { "عربي": "arabic", "إنجليزي": "english", "رياضيات": "math", "علوم": "science", "دراسات": "social", "تكنولوجيا": "ict", "فيزياء": "physics", "كيمياء": "chemistry" };
    let lessonSlides = script.map((ln, i) => ({
      heading: `${server.subject} — نقطة ${i + 1}`,
      bullets: [ln.slice(0, 56)],
      speak: ln,
    }));

    (async () => {
      const bar = wrap.querySelector("#vcLoadBar"), pct = wrap.querySelector("#vcLoadPct");
      const startBtn = wrap.querySelector("#vcStartLessonBtn");
      if (bar) bar.style.width = "35%";
      if (pct) pct.textContent = "35%";

      try {
        const expPromise = fetch(V.net("/api/explain"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subject: SUBJ_ID_MAP[server.subject] || "arabic", lesson: lessonTopic }),
        }).then(r => r.ok ? r.json() : null).catch(() => null);

        const expData = await Promise.race([expPromise, new Promise(res => setTimeout(() => res(null), 9000))]);
        if (expData && Array.isArray(expData.sections) && expData.sections.length) {
          const built = [];
          if (expData.hook) {
            built.push({
              heading: expData.title || lessonTopic,
              bullets: [String(expData.hook).slice(0, 58)],
              speak: String(expData.hook).slice(0, 210),
            });
          }
          expData.sections.forEach(sec => {
            const bl = Array.isArray(sec.bullets) && sec.bullets.length
              ? sec.bullets.slice(0, 4).map(b => "• " + String(b).slice(0, 54))
              : [String(sec.text || "").slice(0, 58)];
            const spk = [sec.heading, String(sec.text || "").slice(0, 150), sec.example ? "مثال: " + String(sec.example).slice(0, 75) : ""].filter(Boolean).join(". ").slice(0, 220);
            built.push({ heading: String(sec.heading || lessonTopic).slice(0, 48), bullets: bl, speak: spk });
          });
          if (built.length) lessonSlides = built;
        }
      } catch (e) {}

      if (bar) bar.style.width = "75%";
      if (pct) pct.textContent = "75%";
      await Promise.race([
        fetchTtsUrl(lessonSlides[0].speak, teacherVoice),
        new Promise(res => setTimeout(res, 2600)),
      ]);
      if (bar) bar.style.width = "100%";
      if (pct) pct.textContent = "100%";
      if (startBtn && !destroyed) {
        startBtn.style.display = "inline-flex";
        walkBtn.style.display = "inline-flex";
        startBtn.onclick = () => enter(true);
        walkBtn.onclick = () => enter(false);
      }
    })();


    function resize() {
      const r = stage.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 1.6);
      cv.width = Math.max(2, Math.round(r.width * d)); cv.height = Math.max(2, Math.round(r.height * d));
    }
    resize();
    window.addEventListener("resize", resize);

    function enter(inside) {
      unlockAudio();
      $("#vcLoader").style.display = "none";
      lessonIdx = 0;
      if (inside) {
        player.x = 1.65; player.z = 3.2; player.yaw = Math.PI + .22; player.entered = true;
        explainNextPoint();
      } else {
        player.x = .8; player.z = 7.5; player.yaw = Math.PI + .5;
        toast(L("اتمشى في الاستقبال، وافتح الباب لما تحب تدخل الحصة.", "Look around, then open the door to join the class."));
      }
    }
    function toast(msg, ms = 4200) {
      toastEl.textContent = msg; toastEl.classList.add("on");
      clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove("on"), ms);
    }

    const keys = {};
    const joy = { x: 0, y: 0, active: false };
    let drag = null;
    const typing = e => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
    const onKeyDown = e => {
      if (typing(e)) return;
      keys[e.code] = true;   // e.code works with the Arabic keyboard layout too
      if (e.code === "Space") { e.preventDefault(); if (!e.repeat) doJump(); }
      if (e.code === "KeyF") doSitToggle();
      if (e.code === "KeyC") toggleCalc();
      if (e.code === "KeyV") cycleView();
<<<<<<< HEAD
      if (e.code === "Equal" || e.code === "NumpadAdd") setZoom(zoomTarget + 0.35);
      if (e.code === "Minus" || e.code === "NumpadSubtract") setZoom(zoomTarget - 0.35);
      if (e.code === "Digit0" || e.code === "Numpad0") setZoom(1.0);
      if (e.code === "KeyZ") setZoom(zoomTarget > 1.4 ? 1.0 : 2.2);
=======
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
    };
    const onKeyUp = e => { keys[e.code] = false; };
    const onMove = e => {
      if (!drag || e.pointerId !== drag.id) return;
<<<<<<< HEAD
      const _sens = 1 / Math.sqrt(Math.max(1, zoom));
      player.yaw -= (e.clientX - drag.x) * .0058 * _sens;
      player.pitch = Math.max(-.7, Math.min(.6, player.pitch - (e.clientY - drag.y) * .004 * _sens));
=======
      player.yaw -= (e.clientX - drag.x) * .0058;
      player.pitch = Math.max(-.7, Math.min(.6, player.pitch - (e.clientY - drag.y) * .004));
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
      drag.moved += Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y);
      drag.x = e.clientX; drag.y = e.clientY;
    };
    const onUp = e => {
      if (!drag || e.pointerId !== drag.id) return;
      if (drag.moved < 10) {
        const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
        const hit = clickable.find(h => Math.hypot(px - h.x, py - h.y) <= h.r);
        if (hit) hit.fn();
      }
      drag = null;
    };
    cv.addEventListener("pointerdown", e => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 }; });
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    const jWrap = $("#vcJoy"), jKnob = $("#vcKnob");
    const setJoy = e => {
      const r = jWrap.getBoundingClientRect();
      let dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
      const d = Math.hypot(dx, dy), max = 38;
      if (d > max) { dx *= max / d; dy *= max / d; }
      joy.x = dx / max; joy.y = dy / max; jKnob.style.transform = `translate(${dx}px,${dy}px)`;
    };
    jWrap.addEventListener("pointerdown", e => { joy.active = true; jWrap.setPointerCapture(e.pointerId); setJoy(e); });
    jWrap.addEventListener("pointermove", e => { if (joy.active) setJoy(e); });
    const endJoy = () => { joy.active = false; joy.x = joy.y = 0; jKnob.style.transform = ""; };
    jWrap.addEventListener("pointerup", endJoy); jWrap.addEventListener("pointercancel", endJoy);

    const mark = (id, on) => $(id).classList.toggle("on", !!on);
    function standUp() { if (player.sitting) { player.sitting = false; player.z += .42; mark("#vcSit", false); } }
    function doJump() {
      standUp();
      if (player.y <= .01) {
        player.vy = 3.6; player.jumping = true;
        if (player.entered && player.z < ROOM.doorZ) teacherSay(L("متنطش يا حبيبي انت في درس مش في ملاهي!", "Stop jumping! You're in class!"), true, true);
      }
    }
    function doSitToggle() {
      if (player.sitting) { standUp(); if (player.entered) teacherSay(`قمت ليه يا ${me.username}؟ خليك قاعد وركّز.`, false); return; }
      const taken = x => remoteMembers.some(m => m.user_id !== me.id && m.sitting && Math.hypot(m.x - x.x, m.z - x.z) < .35)
        || npcs.some(n => Math.hypot(n.x - x.x, n.z - x.z) < .35);
      let best = null, dist = 2.2;
      DESKS.forEach(d => [-.4, .4].forEach(sx => {
        const s = { x: d.x + sx, z: d.seatZ }, q = Math.hypot(player.x - s.x, player.z - s.z);
        if (q < dist && !taken(s)) { dist = q; best = s; }
      }));
      if (!best) { toast(L("قرّب من كرسي فاضي علشان تقعد.", "Move closer to a free chair.")); return; }
      player.x = best.x; player.z = best.z; player.yaw = Math.PI; player.pitch = -.05; player.sitting = true; mark("#vcSit", true);
      teacherSay(`كده ممتاز يا ${me.username}، ركّز معايا في الشرح.`, false);
    }
    function toggleCalc() { const c = $("#vcCalc"), open = !c.classList.contains("on"); c.classList.toggle("on", open); mark("#vcCalcBtn", open); }
    function cycleView() {
      view = (view + 1) % 3; mark("#vcView", view);
      toast([L("الكاميرا: بعينك", "Camera: first person"), L("الكاميرا: من ورا", "Camera: third person"), L("الكاميرا: على السبورة", "Camera: board")][view], 1600);
    }
<<<<<<< HEAD
    function setZoom(val) {
      zoomTarget = Math.max(1.0, Math.min(3.2, Math.round(Number(val) * 20) / 20));
      const zb = $("#vcZoomVal");
      if (zb) zb.textContent = zoomTarget.toFixed(1) + "×";
    }
    $("#vcZoomIn").onclick = () => setZoom(zoomTarget + 0.4);
    $("#vcZoomOut").onclick = () => setZoom(zoomTarget - 0.4);
    $("#vcZoomVal").onclick = () => setZoom(zoomTarget > 1.4 ? 1.0 : 2.2);
    const onWheel = e => {
      if (typing(e)) return;
      e.preventDefault();
      setZoom(zoomTarget + (e.deltaY < 0 ? 0.25 : -0.25));
    };
    cv.addEventListener("wheel", onWheel, { passive: false });
    const pinchPts = new Map();
    let pinchDist0 = 0, pinchZoom0 = 1.0;
    cv.addEventListener("pointerdown", e => {
      pinchPts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinchPts.size === 2) {
        drag = null;
        const [a, b] = [...pinchPts.values()];
        pinchDist0 = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        pinchZoom0 = zoomTarget;
      }
    });
    const onPinchMove = e => {
      if (!pinchPts.has(e.pointerId)) return;
      pinchPts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinchPts.size === 2) {
        const [a, b] = [...pinchPts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchDist0 > 10) setZoom(pinchZoom0 * (d / pinchDist0));
      }
    };
    const onPinchEnd = e => { pinchPts.delete(e.pointerId); if (pinchPts.size < 2) pinchDist0 = 0; };
    window.addEventListener("pointermove", onPinchMove);
    window.addEventListener("pointerup", onPinchEnd);
    window.addEventListener("pointercancel", onPinchEnd);

=======
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
    function toggleDoor() {
      if (Math.hypot(player.x, player.z - ROOM.doorZ) > 2.4) { toast(L("قرّب من الباب الأول.", "Walk up to the door first.")); return; }
      if (doorTarget && Math.abs(player.z - ROOM.doorZ) < .5 && Math.abs(player.x) < 1.1) { toast(L("ابعد عن فتحة الباب علشان يتقفل.", "Step out of the doorway to close it.")); return; }
      doorTarget = doorTarget ? 0 : 1;
    }
    function raiseHand() {
      if (!player.entered) { toast(L("ادخل الحصة الأول.", "Join the class first.")); return; }
      if (player.handUntil > Date.now()) { player.handUntil = 0; mark("#vcHand", false); return; }
      player.handUntil = Date.now() + 6000; mark("#vcHand", true);
      lastSpokenSay = "🙋 رافع إيدي";
      openTeacher(`اتفضل يا ${me.username}، سؤالك إيه؟`);
    }
    function openTeacher(greet) {
      tState.focusedOnUser = true; tState.turning = false;
      closePanels();
      $("#vcTeacher").classList.add("on");
      teacherSay(greet || `أيوه يا ${me.username}، أنا معاك. اسأل اللي عايزه.`, false, true);
    }
    function closePanels() { ["#vcTeacher", "#vcTalk"].forEach(s => $(s).classList.remove("on")); mark("#vcChatBtn", false); }
    function openTalk(member) {
      closePanels();
      tState.focusedOnUser = false;
      activeFriend = member || null;
      $("#vcTalkTarget").textContent = member ? `${L("إلى", "To")}: ${member.username}` : L("كلام في الحصة", "Say it to the class");
      $("#vcKick").style.display = member && isOnline && canTeach ? "inline-block" : "none";
      $("#vcTalk").classList.add("on"); mark("#vcChatBtn", true);
      setTimeout(() => $("#vcChatIn").focus(), 60);
    }

    $("#vcJump").onclick = doJump;
    $("#vcSit").onclick = doSitToggle;
    $("#vcCalcBtn").onclick = toggleCalc;
    $("#vcDoor").onclick = toggleDoor;
    $("#vcView").onclick = cycleView;
    $("#vcHand").onclick = raiseHand;
    $("#vcChatBtn").onclick = () => $("#vcTalk").classList.contains("on") ? closePanels() : openTalk(null);
    $("#vcTalkClose").onclick = closePanels;
    $("#vcTchClose").onclick = () => { closePanels(); tState.focusedOnUser = false; tState.nextExplainTs = Date.now() + 2500; };
    $("#vcCalcClose").onclick = toggleCalc;
    $("#vcRepeat").onclick = () => { lessonIdx = Math.max(0, lessonIdx - 1); tState.focusedOnUser = false; closePanels(); tState.explainingBusy = false; explainNextPoint(); };

    let expr = "";
    const disp = $("#vcDisp");
    wrap.querySelectorAll("[data-k]").forEach(b => b.onclick = () => {
      const k = b.dataset.k;
      if (k === "C") expr = "";
      else if (k === "⌫") expr = expr.slice(0, -1);
      else if (k === "=" || k === "√" || k === "%") {
        try {
          if (!/^[0-9+\-*/().\s]+$/.test(expr)) return;
          let v = Function(`"use strict";return (${expr})`)();
          if (k === "√") v = Math.sqrt(v);
          if (k === "%") v /= 100;
          if (!Number.isFinite(v)) throw 0;
          expr = String(+v.toFixed(8));
        } catch (e) { expr = ""; disp.textContent = "خطأ"; return; }
      } else expr += k;
      disp.textContent = expr || "0";
    });

    function sendChat(input) {
      const val = (input.value || "").trim().slice(0, 180);
      if (!val) return;
      input.value = "";
      lastSpokenSay = activeFriend ? `@${activeFriend.username}: ${val}` : val;
      speakCenter(val, myVoice);
      const callsTeacher = /(مستر|يا\s*[أا]ستاذ|يا\s*مس|يا\s*حاج|يا\s*[أا]بو|teacher|mr\.|ms\.)/i.test(val);
      if (callsTeacher) { openTeacher("سامعك، ثانية واحدة."); teacherRespondToStudent(val); }
      else if (player.entered && tState.talking && !activeFriend) teacherSay(`هش! مفيش كلام في نص الحصة يا ${me.username}. لو عندك سؤال ارفع إيدك.`, true, true);
    }
    const sendToTeacher = () => { const i = $("#vcTchIn"), v = i.value.trim().slice(0, 180); if (!v) return; i.value = ""; teacherRespondToStudent(v); };
    $("#vcChatSend").onclick = () => sendChat($("#vcChatIn"));
    $("#vcChatIn").onkeydown = e => { if (e.key === "Enter") sendChat($("#vcChatIn")); };
    $("#vcTchSend").onclick = sendToTeacher;
    $("#vcTchIn").onkeydown = e => { if (e.key === "Enter") sendToTeacher(); };

    let rec = null;
    function listen(btn, input, send) {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) { input.focus(); toast(L("المايك مش متاح هنا، اكتب رسالتك.", "Mic isn't available here, type instead.")); return; }
      if (rec) { try { rec.stop(); } catch (e) {} return; }
      rec = new SR(); rec.lang = V.lang === "en" ? "en-US" : "ar-EG";
      btn.classList.add("on");
      const end = () => { btn.classList.remove("on"); rec = null; };
      rec.onresult = ev => { input.value = ev.results[0][0].transcript || ""; send(); };
      rec.onerror = () => { end(); toast(L("المايك محتاج إذن، أو الموقع لازم يكون HTTPS.", "Mic needs permission, or the site must use HTTPS.")); };
      rec.onend = end;
      try { rec.start(); } catch (e) { end(); }
    }
    $("#vcMic").onclick = () => listen($("#vcMic"), $("#vcChatIn"), () => sendChat($("#vcChatIn")));
    $("#vcTchMic").onclick = () => listen($("#vcTchMic"), $("#vcTchIn"), sendToTeacher);

    const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
    const onFs = () => { mark("#vcFull", fsEl()); setTimeout(resize, 150); };
    document.addEventListener("fullscreenchange", onFs);
    document.addEventListener("webkitfullscreenchange", onFs);
    $("#vcFull").onclick = async () => {
      try {
        if (!fsEl()) {
          const req = wrap.requestFullscreen || wrap.webkitRequestFullscreen;
          if (!req) { toast(L("ملء الشاشة مش متاح هنا، لف الموبايل بالعرض.", "Rotate your phone instead.")); return; }
          await req.call(wrap);
          screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape").catch(() => {});
        } else await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      } catch (e) { toast(L("ملء الشاشة مش متاح هنا، لف الموبايل بالعرض.", "Rotate your phone instead.")); }
    };

    $("#vcKick").onclick = () => {
      if (!activeFriend || !isOnline) return;
      fetch(V.net(`/api/online/servers/${server.id}/sync`), {
        method: "POST", headers: { "Content-Type": "application/json", "X-Auth-Token": V.onlineToken },
        body: JSON.stringify({ x: player.x, z: player.z, yaw: player.yaw, kick_user_id: activeFriend.user_id }),
      }).then(() => toast(L("تم الطرد.", "Removed."))).catch(() => toast(L("مقدرتش أوصل للسيرفر.", "Server unreachable.")));
      closePanels(); activeFriend = null;
    };

    function isBlocked(nx, nz) {
      if (nx < ROOM.minX || nx > ROOM.maxX || nz < -5.4 || nz > ROOM.maxZ) return true;
      if (Math.abs(nz - ROOM.doorZ) < .25 && (Math.abs(nx) > .8 || doorOpen < .6)) return true;
      if ((player.z - ROOM.doorZ) * (nz - ROOM.doorZ) < 0 && (Math.abs(nx) > .8 || doorOpen < .6)) return true;
      for (const d of DESKS) if (Math.abs(nx - d.x) < d.w / 2 + .18 && nz > d.z - d.d / 2 - .18 && nz < d.z + d.d / 2 + .12) return true;
      for (const [x, z, w, h] of SOLIDS) if (Math.abs(nx - x) < w + .2 && Math.abs(nz - z) < h + .2) return true;
      if (Math.hypot(nx - tState.x, nz - tState.z) < .6) return true;
      return false;
    }

    let online = true;
    async function doSync() {
      if (!isOnline || destroyed || syncing) return;
      syncing = true;
      const say = lastSpokenSay; lastSpokenSay = "";
      try {
        const res = await fetch(V.net(`/api/online/servers/${server.id}/sync`), {
          method: "POST", headers: { "Content-Type": "application/json", "X-Auth-Token": V.onlineToken },
          body: JSON.stringify({
            x: +player.x.toFixed(2), y: +player.y.toFixed(2), z: +player.z.toFixed(2), yaw: +player.yaw.toFixed(2),
            jumping: player.jumping, sitting: player.sitting, walking: player.walking, writing: player.handUntil > Date.now(),
            device: me.device || "phone", say, board_text: canTeach ? boardText : undefined,
          }),
        });
        const data = await res.json();
        if (data.kicked) { alert(L("تم طردك من الحصة!", "Kicked from class!")); cleanup(); return; }
        if (!data.ok) throw new Error(data.error || "sync");
        if (!online) { online = true; toast(L("رجع الاتصال.", "Reconnected.")); }
        remoteMembers = data.members || [];
        if (!canTeach && data.server && data.server.board_text) boardText = data.server.board_text;
        $("#vcCount").textContent = `${Math.max(1, remoteMembers.length)}/${server.max_students || 25}`;
        for (const m of remoteMembers) {
          if (m.user_id !== me.id && m.last_msg && m.last_msg_ts > (spokenSeen[m.user_id] || 0) && data.ts - m.last_msg_ts < 8) {
            spokenSeen[m.user_id] = m.last_msg_ts;
            m.sayUntil = Date.now() + 6000; sayUntil[m.user_id] = m.sayUntil;
            speakCenter(m.last_msg, m.role === "teacher" ? teacherVoice : getStudentVoice(m));
          }
        }
      } catch (e) {
        if (say) lastSpokenSay = say;
        if (online) { online = false; toast(L("الاتصال بالسيرفر اتقطع، بحاول تاني…", "Connection lost, retrying…"), 6000); }
      } finally { syncing = false; }
    }

    // name tags and speech bubbles are HTML so Arabic stays sharp
    const tags = new Map();
    function tag(id, pos, name, say, cls) {
      let el = tags.get(id);
      if (!el) { el = document.createElement("div"); el.innerHTML = "<p></p><b></b>"; labels.appendChild(el); tags.set(id, el); }
      el.className = "vc-tag " + (cls || "");
      el.seen = true;
      if (!pos) { el.style.display = "none"; return; }
      el.style.display = "";
      el.style.transform = `translate(${pos.x}px,${pos.y}px) translate(-50%,-100%)`;
      el.lastChild.textContent = name;
      el.firstChild.textContent = say || "";
      el.firstChild.style.display = say ? "" : "none";
    }

    let lastT = performance.now();
    function frame(now) {
      if (destroyed) return;
      const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
      const t = now / 1000, ms = Date.now();

      if (keys.KeyQ || keys.ArrowLeft) player.yaw += 2.1 * dt;
      if (keys.KeyE || keys.ArrowRight) player.yaw -= 2.1 * dt;
      let fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
      let side = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
      if (joy.active) { fwd -= joy.y; side += joy.x; }
      player.walking = false;
      if (Math.hypot(fwd, side) > .12) {
        standUp();
        const len = Math.max(1, Math.hypot(fwd, side)), sp = 3.0 * dt / len;
        const sy = Math.sin(player.yaw), cy = Math.cos(player.yaw);
        const mx = (sy * fwd - cy * side) * sp, mz = (cy * fwd + sy * side) * sp;
        if (!isBlocked(player.x + mx, player.z)) player.x += mx;
        if (!isBlocked(player.x, player.z + mz)) player.z += mz;
        player.walking = true;
        if (player.entered && tState.talking && player.z < ROOM.doorZ) {
          player.movingWhileExplainMs += dt * 1000;
          if (player.movingWhileExplainMs > 3500 && ms - player.lastMoveCommentTs > 12000) {
            player.lastMoveCommentTs = ms; player.movingWhileExplainMs = 0;
            teacherSay(`يا ${me.username} بتلف ليه وأنا بشرح؟ اقعد وركّز.`, false);
          }
        }
      }
      if (!player.entered && player.z < ROOM.doorZ - .3) {
        player.entered = true;
        teacherSay(`أهلاً يا ${me.username}! نورت الحصة، اقعد وهبدأ الشرح.`, false, true); tState.nextExplainTs = ms + 4500;
      }
      if (player.y > 0 || player.vy > 0) {
        player.y += player.vy * dt; player.vy -= 12 * dt;
        if (player.y <= 0) { player.y = 0; player.vy = 0; player.jumping = false; }
      }
      doorOpen += (doorTarget - doorOpen) * Math.min(1, dt * 6);
      if (player.handUntil && ms > player.handUntil) { player.handUntil = 0; mark("#vcHand", false); }
      if (tState.turning && ms > tState.writeUntil) tState.turning = false;
      if (tState.talking && ms > tState.talkDeadline) tState.talking = false;   // never stall if audio gives no end event
      if (tState.bubbleUntil && ms > tState.bubbleUntil) tState.bubbleText = "";
      if (tState.scoldUntil && ms > tState.scoldUntil) tState.scolding = false;
      if (player.entered && !tState.focusedOnUser && !tState.explainingBusy && ms > tState.nextExplainTs && !tState.talking && !tState.scolding) explainNextPoint();

      // board: animate the handwriting when the text changes
      if (boardText !== shownBoard) { shownBoard = boardText; boardStart = ms; boardDone = false; }
      if (!boardDone && ms - boardPaint > 90) {
        const k = Math.min(1, (ms - boardStart) / 1700);
        VWorld.writeBoard(tex, shownBoard, k); boardPaint = ms; boardDone = k >= 1;
      }
      // teacher walks to the board to write, back to the middle to explain
      const goal = tState.turning ? { x: 2.0, z: -5.0 } : { x: -.3, z: -3.9 };
      const gap = Math.hypot(goal.x - tState.x, goal.z - tState.z), step = Math.min(gap, 2.2 * dt);
      const moving = gap > .06;
      if (moving) { tState.x += (goal.x - tState.x) / gap * step; tState.z += (goal.z - tState.z) / gap * step; }
      const wantYaw = moving ? Math.atan2(goal.x - tState.x, goal.z - tState.z) : tState.turning ? Math.PI : Math.atan2(player.x - tState.x, player.z - tState.z) * (tState.focusedOnUser ? 1 : .35);
      tState.yaw += Math.atan2(Math.sin(wantYaw - tState.yaw), Math.cos(wantYaw - tState.yaw)) * Math.min(1, dt * 7);

      let eye = [player.x, (player.sitting ? 1.28 : 1.66) + player.y, player.z], yaw = player.yaw, pitch = player.pitch;
      if (view === 1) {
        let d = 2.3;
        const ex = () => player.x - Math.sin(yaw) * d, ez = () => player.z - Math.cos(yaw) * d;
        while (d > .3 && (ex() < -6.2 || ex() > 6.2 || ez() < -5.7 || ez() > 8.1 )) d -= .15;
        eye = [ex(), eye[1] + .55, ez()]; pitch = player.pitch - .22;
      } else if (view === 2) { eye = [0, 2.6, cv.width < cv.height ? 2.4 : -.6]; yaw = Math.PI; pitch = -.04; }
<<<<<<< HEAD
      zoom += (zoomTarget - zoom) * Math.min(1, dt * 10);
      R.begin(eye, yaw, pitch, zoom);
=======
      R.begin(eye, yaw, pitch);
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
      // third person looks over the partition like a dollhouse, so skip it when it would block the view
      VWorld.drawRoom(R, tex, { door: doorOpen, t, cut: view === 1 && (player.z - ROOM.doorZ) * (eye[2] - ROOM.doorZ) < 0 });
      VWorld.drawPerson(R, { x: tState.x, z: tState.z, yaw: tState.yaw, look: matchedTeacher.look, walk: moving, talk: tState.talking, write: tState.turning && !moving, angry: tState.scolding, t });
      npcs.forEach(n => VWorld.drawPerson(R, { ...n, yaw: Math.PI, sit: true, t }));
      if (view !== 0) VWorld.drawPerson(R, { x: player.x, y: player.y, z: player.z, yaw: player.yaw, look: lookOf(me.avatar), walk: player.walking, sit: player.sitting, hand: player.handUntil > ms, t });

      tags.forEach(el => el.seen = false);
      clickable = [];
      const throughWall = z => (z - ROOM.doorZ) * (eye[2] - ROOM.doorZ) < 0 && doorOpen < .5;
      const head = R.project(tState.x, 2.12, tState.z);
      const chest = R.project(tState.x, 1.3, tState.z);
      tag("teacher", throughWall(tState.z) ? null : head, matchedTeacher.ar || server.teacher_name, tState.bubbleText, tState.scolding ? "teacher angry" : "teacher");
      if (chest && !throughWall(tState.z)) clickable.push({ x: chest.x, y: chest.y, r: Math.max(30, 260 / chest.d), fn: () => openTeacher() });
      for (const m of remoteMembers) {
        if (m.user_id === me.id) continue;
        const s = smooth[m.user_id] || (smooth[m.user_id] = { x: +m.x || 0, y: +m.y || 0, z: +m.z || 0, yaw: +m.yaw || 0 });
        const k = Math.min(1, dt * 8);
        const walking = m.walking && !m.sitting;
        s.x += (m.x - s.x) * k; s.y += (m.y - s.y) * k; s.z += (m.z - s.z) * k;
        s.yaw += Math.atan2(Math.sin(m.yaw - s.yaw), Math.cos(m.yaw - s.yaw)) * k;
        VWorld.drawPerson(R, { x: s.x, y: s.y, z: s.z, yaw: s.yaw, look: lookOf(m.avatar), walk: walking, sit: !!m.sitting, hand: !!m.writing, t, seed: m.user_id });
        const top = R.project(s.x, (m.sitting ? 1.7 : 2.1) + s.y, s.z), mid = R.project(s.x, 1.1, s.z);
        tag("u" + m.user_id, throughWall(s.z) ? null : top, m.username || "طالب", sayUntil[m.user_id] > ms ? String(m.last_msg).slice(0, 60) : "");
        if (mid && !throughWall(s.z)) clickable.push({ x: mid.x, y: mid.y, r: Math.max(28, 220 / mid.d), fn: () => openTalk(m) });
      }
      const dp = R.project(0, 1.3, ROOM.doorZ);
      if (dp && Math.hypot(player.x, player.z - ROOM.doorZ) < 2.4) clickable.push({ x: dp.x, y: dp.y, r: 60, fn: toggleDoor });
      tags.forEach((el, id) => { if (!el.seen) { el.remove(); tags.delete(id); } });
      raf = requestAnimationFrame(frame);
    }

    function cleanup() {
      if (destroyed) return;
      destroyed = true;
      cancelAnimationFrame(raf); clearInterval(syncTimer); clearTimeout(toastTimer);
      [_centerAudio, _teacherAudio].forEach(a => { if (a) try { a.pause(); } catch (e) {} });
<<<<<<< HEAD
      if (rec) try { rec.stop(); } catch (e) {}
      cv.removeEventListener("wheel", onWheel);
      [["resize", resize], ["keydown", onKeyDown], ["keyup", onKeyUp], ["pointermove", onMove], ["pointermove", onPinchMove], ["pointerup", onUp], ["pointerup", onPinchEnd], ["pointercancel", onUp], ["pointercancel", onPinchEnd]].forEach(([n, f]) => window.removeEventListener(n, f));
=======
      try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {}
      if (rec) try { rec.stop(); } catch (e) {}
      [["resize", resize], ["keydown", onKeyDown], ["keyup", onKeyUp], ["pointermove", onMove], ["pointerup", onUp], ["pointercancel", onUp]].forEach(([n, f]) => window.removeEventListener(n, f));
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
      document.removeEventListener("fullscreenchange", onFs);
      document.removeEventListener("webkitfullscreenchange", onFs);
      if (fsEl()) try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) {}
      try { screen.orientation.unlock(); } catch (e) {}
      R.dispose(); wrap.remove();
    }
    $("#vcExit").onclick = cleanup;

    // fill the reception boards with real data
    tex.info.paint((g, w, h) => {
      g.fillStyle = "#fdfaf2"; g.fillRect(0, 0, w, h); g.fillStyle = "#22c1e8"; g.fillRect(0, 0, w, 14);
      g.fillStyle = "#1d2a3a"; g.textAlign = "center";
      [["حصة النهاردة", 46], [`المادة: ${server.subject}`, 32], [`المدرس: ${matchedTeacher.ar || server.teacher_name}`, 32], [`كود الحصة: ${server.code}`, 32]].forEach(([s, f], i) => { g.font = `800 ${f}px Cairo, sans-serif`; g.fillText(s, w / 2, 66 + i * 52, w - 30); });
    });
    fetch(V.net("/api/online/leaderboard")).then(r => r.json()).then(d => {
      const top = (d.leaders || []).slice(0, 3);
      if (destroyed || !top.length) return;
      tex.honor.paint((g, w, h) => {
        g.fillStyle = "#143a2a"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffe9a8"; g.textAlign = "center";
        g.font = "900 46px Cairo, sans-serif"; g.fillText("لوحة الأوائل", w / 2, 60);
        g.font = "700 34px Cairo, sans-serif"; top.forEach((u, i) => g.fillText(`${i + 1}. ${u.username} — ${u.xp} XP`, w / 2, 122 + i * 48, w - 30));
      });
    }).catch(() => {});

    if (isOnline) { doSync(); syncTimer = setInterval(doSync, 700); }
    raf = requestAnimationFrame(frame);
  };
})();
