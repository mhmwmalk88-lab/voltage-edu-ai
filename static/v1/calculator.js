/* VOLTAGE EDU AI 2.0 — VOLTAGE HYBRID Calculator Module + Live Teacher Integration */
(() => {
const {$, $$, L, esc} = V;

/* Smart detector: does a lesson segment or text need the VOLTAGE HYBRID calculator? */

/* Scientific subject detector: calculator appears automatically ONLY in scientific/math subjects */
V.isSciSubject = subj => {
  const s = String(subj || "");
  return /(?:math|رياضيات|رياضة|حساب|جبر|هندسة|تفاضل|تكامل|ميكانيكا|إحصاء|احصاء|فيزياء|physics|كيمياء|chemistry|علوم|science|فلك|جيولوجيا|محاسبة|accounting|اقتصاد|econom|برمجة|حاسب|تكنولوجيا|ict|code|cs|stat|calc|chem|phys|algebra|geom|trig|applied|pure)/i.test(s);
};

V.needsCalc = text => {
  const s = String(text || "");
  return /(?:sin|cos|tan|log|ln|sqrt|√|∛|∫|d\/dx|nCr|nPr|!|×10\^|π|°|\^2|\^3|\d+\s*[÷×\/\*]\s*\d+|احسب|حاسبة|آلة حاسبة|الآلة|معادلة|جذر|تكامل|مشتقة|لوغاريتم|أس|كسر|calculator|equation|integral|derivative|solve for)/i.test(s);
};

/* Listen for results coming back from VOLTAGE HYBRID iframe */
let activeResultCb = null;
window.addEventListener("message", ev => {
  const d = ev.data;
  if (!d || typeof d !== "object" || d.type !== "voltage-calc-result") return;
  if (activeResultCb) activeResultCb(d);
});

/* Dedicated Hub Section: الآلة الحاسبة */
V.mods.calc = {
  open(opts = {}) {
    V.render(page => {
      V.setTitle(L("الآلة الحاسبة", "Calculator"));
      page.classList.add("calc-page");
      page.innerHTML = `
        <div class="calc-head">
          <div>
            <div class="kicker">VOLTAGE HYBRID · V3</div>
            <h1 style="margin-bottom:4px;font-size:clamp(24px,6vw,34px)">${L("الآلة الحاسبة", "Scientific Calculator")}</h1>
          </div>
          <div class="row" style="gap:8px">
            <button class="btn line sm" id="calcReplay">${V.ico("refresh")} ${L("إعادة الفتح", "Unboxing")}</button>
          </div>
        </div>
        ${opts.hint ? `<div class="note neon-note" style="margin:8px 0 12px">${V.ico("sparkle")} ${esc(opts.hint)}</div>` : ""}
        <div class="calc-frame-wrap">
          <iframe id="calcFrame" src="/static/v1/calculator.html?instant=1" title="VOLTAGE HYBRID" allow="clipboard-read; clipboard-write"></iframe>
        </div>
        <div id="calcLast" class="note" style="display:none;margin-top:12px"></div>
      `;
      const frame = $("#calcFrame", page);
      $("#calcReplay", page).onclick = () => { frame.src = "/static/v1/calculator.html?t=" + Date.now(); };
      if (opts.prefill) {
        frame.addEventListener("load", () => {
          setTimeout(() => { try { frame.contentWindow.postMessage({type: "voltage-calc-prefill", expr: opts.prefill}, "*"); } catch (e) {} }, 250);
        });
      }
      activeResultCb = d => {
        const box = $("#calcLast", page);
        if (!box) return;
        box.style.display = "block";
        box.innerHTML = `<b>${L("آخر نتيجة", "Last result")}:</b> <span dir="ltr" class="calc-res-pill">${esc(d.expr)} = ${esc(d.result)}</span>`;
      };
      V.onBack = () => { activeResultCb = null; V.onBack = null; return false; };
    });
  }
};

/* Floating Glass Neon Calculator Overlay — keeps teacher voice & lesson alive! */
V.openCalcOverlay = (opts = {}) => {
  const existing = $("#calcOverlay");
  if (existing) existing.remove();

  const teacher = opts.teacher || V.TEACHERS[0];
  const ov = document.createElement("div");
  ov.id = "calcOverlay";
  ov.className = "calc-ov";
  ov.innerHTML = `
    <div class="calc-ov-card">
      <div class="calc-ov-top">
        <div class="calc-ov-title">
          <span class="neon-dot"></span>
          <span>${L("آلة VOLTAGE مع المستر", "VOLTAGE Calculator with Teacher")}</span>
        </div>
        <button class="calc-ov-close" id="coClose" aria-label="close">${V.ico("x")}</button>
      </div>
      ${opts.hint ? `<div class="calc-ov-hint" id="coHint">${V.ico("volume")} <span>${esc(opts.hint)}</span></div>` : `<div class="calc-ov-hint" id="coHint">${V.ico("volume")} <span>${L("اكتب المسألة واضغط = والمستر هيتفاعل معاك!", "Type the expression, press = and the teacher reacts!")}</span></div>`}
      <div class="calc-ov-body">
        <iframe id="coFrame" src="/static/v1/calculator.html?embed=1" title="VOLTAGE HYBRID"></iframe>
      </div>
      <div class="calc-ov-res" id="coRes" style="display:none"></div>
    </div>
  `;
  document.body.appendChild(ov);

  const frame = $("#coFrame", ov);
  if (opts.prefill) {
    frame.addEventListener("load", () => {
      setTimeout(() => { try { frame.contentWindow.postMessage({type: "voltage-calc-prefill", expr: opts.prefill}, "*"); } catch (e) {} }, 220);
    });
  }

  let spokeOpen = false;
  if (opts.greet !== false) {
    spokeOpen = true;
    const msg = opts.hint
      ? L(`دي آلة VOLTAGE جاهزة قدامك. ${opts.hint}`, `VOLTAGE calculator is ready. ${opts.hint}`)
      : L("دي آلة VOLTAGE جاهزة قدامك يا بطل. اكتب المسألة ودوس يساوي وأنا معاك خطوة بخطوة!", "VOLTAGE calculator is ready! Type your expression and press equals, I'm right here with you!");
    try { V.voice.speak(msg, teacher); } catch (e) {}
  }

  const prevCb = activeResultCb;
  activeResultCb = d => {
    const rBox = $("#coRes", ov);
    if (rBox) {
      rBox.style.display = "flex";
      rBox.innerHTML = `<span dir="ltr"><b>${esc(d.expr)}</b> = <span class="neon-txt">${esc(d.result)}</span></span><button class="btn sm" id="coSend">${L("تمام كمّل الشرح", "Continue lesson")}</button>`;
      const sendBtn = $("#coSend", rBox);
      if (sendBtn) sendBtn.onclick = () => { close(); };
    }
    if (opts.onResult) opts.onResult(d);
    const speakRes = L(`ممتاز! طلع معاك الناتج ${d.result}. كمل معايا لما تخلص!`, `Awesome! You got ${d.result}. Ready to continue whenever you are!`);
    try { V.voice.speak(speakRes, teacher); } catch (e) {}
  };

  const close = () => {
    activeResultCb = prevCb;
    ov.remove();
    opts.onClose && opts.onClose();
  };
  $("#coClose", ov).onclick = close;
  return {close, el: ov};
};
})();
